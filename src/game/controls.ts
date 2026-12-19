import * as THREE from 'three';
import {
  CameraMode,
  InputState,
  TouchControlSettings,
  TouchLayoutPreset,
  TouchWidgetPos,
  WeaponKind
} from './types';

const TOUCH_LAYOUT_KEY = 'zam_kavgasi_touch_layout_v1';
const AIM_ASSIST_COS = Math.cos((9 * Math.PI) / 180); // ~9 degrees

export const TOUCH_WIDGET_IDS = [
  'joy-zone',
  'aim-joy-zone',
  't-throw',
  't-grab',
  't-kick',
  't-dash',
  't-jump',
  't-heal'
] as const;

export const LAYOUT_PRESETS: Record<TouchLayoutPreset, Record<string, TouchWidgetPos>> = {
  classic: {
    'joy-zone': { x: 11, y: 76 },
    'aim-joy-zone': { x: 87, y: 76 },
    't-throw': { x: 75, y: 77 },
    't-grab': { x: 75, y: 54 },
    't-kick': { x: 87, y: 50 },
    't-jump': { x: 94, y: 61 },
    't-dash': { x: 64, y: 68 },
    't-heal': { x: 64, y: 86 }
  },
  finger2: {
    'joy-zone': { x: 12, y: 75 },
    'aim-joy-zone': { x: 88, y: 75 },
    't-throw': { x: 76, y: 76 },
    't-grab': { x: 77, y: 56 },
    't-kick': { x: 88, y: 51 },
    't-jump': { x: 95, y: 58 },
    't-dash': { x: 66, y: 76 },
    't-heal': { x: 24, y: 84 }
  },
  finger3: {
    'joy-zone': { x: 12, y: 75 },
    'aim-joy-zone': { x: 86, y: 77 },
    't-throw': { x: 16, y: 31 },
    't-grab': { x: 75, y: 58 },
    't-kick': { x: 86, y: 49 },
    't-jump': { x: 93, y: 60 },
    't-dash': { x: 66, y: 72 },
    't-heal': { x: 66, y: 88 }
  },
  finger4: {
    'joy-zone': { x: 12, y: 76 },
    'aim-joy-zone': { x: 88, y: 76 },
    't-throw': { x: 16, y: 29 },
    't-grab': { x: 83, y: 28 },
    't-kick': { x: 73, y: 33 },
    't-jump': { x: 92, y: 39 },
    't-dash': { x: 24, y: 43 },
    't-heal': { x: 66, y: 84 }
  }
};

function defaultTouchSettings(): TouchControlSettings {
  return {
    preset: 'classic',
    scale: 1.0,
    sensitivity: 1.0,
    positions: JSON.parse(JSON.stringify(LAYOUT_PRESETS.classic)) as Record<string, TouchWidgetPos>
  };
}

export class ControlsManager {
  private keys = new Set<string>();
  public yaw = 0; // Camera/Look yaw in radians (0 = looking -Z)
  public pitch = -0.1;
  public arenaAimAngle = Math.PI / 2; // World-space aim angle in Arena mode (retained on release!)

  private isLookingDrag = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private activeCameraMode: CameraMode = 'arena';

  private leftHeld = false;
  private leftWasPressed = false;
  private grabQueued = false;
  private kickQueued = false;
  private dashQueued = false;
  private jumpQueued = false;
  private healQueued = false;
  private tauntQueued = false;
  private cameraCycleQueued = false;

  // Touch state
  public touchEnabled = false;
  public editLayoutMode = false;
  public touchSettings: TouchControlSettings = defaultTouchSettings();

  private joyId: number | null = null;
  private joyOx = 0;
  private joyOy = 0;
  private joyX = 0;
  private joyZ = 0;

  private aimJoyId: number | null = null;
  private aimJoyOx = 0;
  private aimJoyOy = 0;
  private aimJoyX = 0;
  private aimJoyY = 0;

  private lookTouchId: number | null = null;
  private lookLastX = 0;
  private lookLastY = 0;
  private touchThrowHeld = false;

  private touchLayer: HTMLElement | null = null;
  private joyZone: HTMLElement | null = null;
  private joyKnob: HTMLElement | null = null;
  private aimJoyZone: HTMLElement | null = null;
  private aimJoyKnob: HTMLElement | null = null;
  private btnThrow: HTMLElement | null = null;
  private btnGrab: HTMLElement | null = null;
  private btnKick: HTMLElement | null = null;
  private btnDash: HTMLElement | null = null;
  private btnJump: HTMLElement | null = null;
  private btnHeal: HTMLElement | null = null;
  private widgets: Record<string, HTMLElement> = {};

  private draggingWidgetId: string | null = null;
  private dragPointerId: number | null = null;

  constructor(private canvas: HTMLCanvasElement, private readonly onGesture: () => void) {
    this.touchEnabled = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.touchSettings = this.loadTouchSettings();
    this.bindDesktop();
  }

  private loadTouchSettings(): TouchControlSettings {
    try {
      const raw = localStorage.getItem(TOUCH_LAYOUT_KEY);
      if (!raw) return defaultTouchSettings();
      const parsed = JSON.parse(raw) as Partial<TouchControlSettings>;
      const preset = (parsed.preset && parsed.preset in LAYOUT_PRESETS ? parsed.preset : 'classic') as TouchLayoutPreset;
      return {
        preset,
        scale: THREE.MathUtils.clamp(Number(parsed.scale || 1), 0.7, 1.4),
        sensitivity: THREE.MathUtils.clamp(Number(parsed.sensitivity || 1), 0.4, 2.5),
        positions: {
          ...JSON.parse(JSON.stringify(LAYOUT_PRESETS[preset])),
          ...(parsed.positions || {})
        }
      };
    } catch {
      return defaultTouchSettings();
    }
  }

  public saveTouchSettings(): void {
    try {
      localStorage.setItem(TOUCH_LAYOUT_KEY, JSON.stringify(this.touchSettings));
    } catch {
      // ignore storage quota
    }
  }

  public applyPreset(preset: TouchLayoutPreset): void {
    this.touchSettings.preset = preset;
    this.touchSettings.positions = JSON.parse(JSON.stringify(LAYOUT_PRESETS[preset])) as Record<
      string,
      TouchWidgetPos
    >;
    this.applyTouchLayoutDom();
    this.saveTouchSettings();
  }

  public setButtonScale(scale: number): void {
    this.touchSettings.scale = THREE.MathUtils.clamp(scale, 0.7, 1.4);
    this.applyTouchLayoutDom();
    this.saveTouchSettings();
  }

  public setSensitivity(sensitivity: number): void {
    this.touchSettings.sensitivity = THREE.MathUtils.clamp(sensitivity, 0.4, 2.5);
    this.saveTouchSettings();
  }

  public resetTouchLayout(): void {
    this.touchSettings = defaultTouchSettings();
    this.applyTouchLayoutDom();
    this.saveTouchSettings();
  }

  public setEditLayoutMode(editing: boolean): void {
    this.editLayoutMode = editing;
    this.draggingWidgetId = null;
    this.dragPointerId = null;
    this.touchThrowHeld = false;
    this.joyId = null;
    this.joyX = 0;
    this.joyZ = 0;
    this.aimJoyId = null;
    this.aimJoyX = 0;
    this.aimJoyY = 0;
    if (this.touchLayer) {
      this.touchLayer.classList.toggle('edit-mode', editing);
      if (editing) this.touchLayer.classList.remove('hidden');
    }
  }

  public applyTouchLayoutDom(): void {
    const s = this.touchSettings.scale;
    for (const id of TOUCH_WIDGET_IDS) {
      const el = this.widgets[id];
      const pos = this.touchSettings.positions[id] || LAYOUT_PRESETS.classic[id];
      if (!el || !pos) continue;
      el.style.left = `${pos.x}%`;
      el.style.top = `${pos.y}%`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.transform = `translate(-50%, -50%) scale(${s})`;
    }
  }

  public bindCanvas(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.bindCanvasEvents();
  }

  public attachTouchDom(els: {
    touchLayer: HTMLElement;
    joyZone: HTMLElement;
    joyKnob: HTMLElement;
    aimJoyZone: HTMLElement;
    aimJoyKnob: HTMLElement;
    btnThrow: HTMLElement;
    btnGrab: HTMLElement;
    btnKick: HTMLElement;
    btnDash: HTMLElement;
    btnJump: HTMLElement;
    btnHeal: HTMLElement;
  }): void {
    this.touchLayer = els.touchLayer;
    this.joyZone = els.joyZone;
    this.joyKnob = els.joyKnob;
    this.aimJoyZone = els.aimJoyZone;
    this.aimJoyKnob = els.aimJoyKnob;
    this.btnThrow = els.btnThrow;
    this.btnGrab = els.btnGrab;
    this.btnKick = els.btnKick;
    this.btnDash = els.btnDash;
    this.btnJump = els.btnJump;
    this.btnHeal = els.btnHeal;
    this.widgets = {
      'joy-zone': els.joyZone,
      'aim-joy-zone': els.aimJoyZone,
      't-throw': els.btnThrow,
      't-grab': els.btnGrab,
      't-kick': els.btnKick,
      't-dash': els.btnDash,
      't-jump': els.btnJump,
      't-heal': els.btnHeal
    };
    this.bindTouchDom();
    this.applyTouchLayoutDom();
    this.syncTouchVisibility(false);
  }

  public setTouchEnabled(enabled: boolean): void {
    this.touchEnabled = enabled;
  }

  public setCameraMode(mode: CameraMode): void {
    this.activeCameraMode = mode;
    if (mode === 'arena' && document.pointerLockElement === this.canvas) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
  }

  public lookAtTarget(from: THREE.Vector3, to: THREE.Vector3): void {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    // yaw 0 = looking (0, -1), forward = (-sin(yaw), -cos(yaw))
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = -0.06;
    this.arenaAimAngle = Math.atan2(dx, dz);
  }

  public syncTouchVisibility(inMatch: boolean): void {
    if (!this.touchLayer) return;
    if (this.editLayoutMode) {
      this.touchLayer.classList.remove('hidden');
      return;
    }
    this.touchLayer.classList.toggle('hidden', !this.touchEnabled || !inMatch);
  }

  public consumeCameraCycle(): boolean {
    const v = this.cameraCycleQueued;
    this.cameraCycleQueued = false;
    return v;
  }

  private bindDesktop(): void {
    window.addEventListener('keydown', (e) => {
      this.onGesture();
      if (document.activeElement?.tagName === 'INPUT') return;
      this.keys.add(e.code);
      if (e.code === 'KeyE') this.grabQueued = true;
      if (e.code === 'KeyF') this.kickQueued = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.dashQueued = true;
      if (e.code === 'Space') {
        e.preventDefault();
        this.jumpQueued = true;
      }
      if (e.code === 'KeyH' || e.code === 'KeyQ') this.healQueued = true;
      if (e.code === 'KeyT') this.tauntQueued = true;
      if (e.code === 'KeyC') this.cameraCycleQueued = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch') {
        if (e.button === 0) this.leftHeld = false;
        if (e.button === 2) this.isLookingDrag = false;
      }
    });
  }

  private bindCanvasEvents(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.onGesture();
      if (this.editLayoutMode) return;
      if (e.pointerType === 'touch') {
        if (
          (this.activeCameraMode === 'first' || this.activeCameraMode === 'third') &&
          e.clientX > window.innerWidth * 0.35 &&
          this.lookTouchId === null
        ) {
          this.lookTouchId = e.pointerId;
          this.lookLastX = e.clientX;
          this.lookLastY = e.clientY;
        }
        return;
      }
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      // Request pointer lock in 1st/3rd person when clicking canvas (gracefully falls back to movementX)
      if (
        (this.activeCameraMode === 'first' || this.activeCameraMode === 'third') &&
        document.pointerLockElement !== this.canvas &&
        e.button === 0
      ) {
        try {
          const maybePromise = this.canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') maybePromise.catch(() => {});
        } catch {
          // Pointer lock unsupported/denied — movementX fallback handles look
        }
      }

      if (e.button === 0) {
        this.leftHeld = true;
        this.leftWasPressed = true;
      } else if (e.button === 2) {
        this.isLookingDrag = true;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.editLayoutMode) return;
      const sens = this.touchSettings.sensitivity;
      if (e.pointerType === 'touch') {
        if (
          e.pointerId === this.lookTouchId &&
          (this.activeCameraMode === 'first' || this.activeCameraMode === 'third')
        ) {
          const dx = e.clientX - this.lookLastX;
          const dy = e.clientY - this.lookLastY;
          this.lookLastX = e.clientX;
          this.lookLastY = e.clientY;
          this.yaw -= dx * 0.0055 * sens;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.004 * sens, -0.52, 0.34);
        }
        return;
      }

      // Desktop look (pointer lock preferred, fallback to movementX/delta while dragging)
      if (this.activeCameraMode !== 'first' && this.activeCameraMode !== 'third') return;
      const dx =
        document.pointerLockElement === this.canvas
          ? e.movementX
          : Math.abs(e.movementX) > 0
          ? e.movementX
          : e.clientX - this.lastMouseX;
      const dy =
        document.pointerLockElement === this.canvas
          ? e.movementY
          : Math.abs(e.movementY) > 0
          ? e.movementY
          : e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      if (document.pointerLockElement === this.canvas || this.isLookingDrag) {
        this.yaw -= dx * 0.0042 * sens;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0032 * sens, -0.52, 0.34);
      }
    });

    const endTouchLook = (e: PointerEvent) => {
      if (e.pointerId === this.lookTouchId) this.lookTouchId = null;
    };
    this.canvas.addEventListener('pointerup', endTouchLook);
    this.canvas.addEventListener('pointercancel', endTouchLook);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // Double-click MUST NOT change the camera!
    this.canvas.addEventListener('dblclick', (e) => e.preventDefault());
  }

  private bindTouchDom(): void {
    if (
      !this.joyZone ||
      !this.aimJoyZone ||
      !this.btnThrow ||
      !this.btnGrab ||
      !this.btnKick ||
      !this.btnDash ||
      !this.btnJump ||
      !this.btnHeal
    ) {
      return;
    }
    const maxR = 42;

    // Bind drag-to-reposition for every widget when editLayoutMode is ON
    for (const id of TOUCH_WIDGET_IDS) {
      const el = this.widgets[id];
      if (!el) continue;
      el.addEventListener('pointerdown', (e) => {
        if (!this.editLayoutMode) return;
        e.preventDefault();
        e.stopPropagation();
        this.draggingWidgetId = id;
        this.dragPointerId = e.pointerId;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (!this.editLayoutMode || this.draggingWidgetId !== id || this.dragPointerId !== e.pointerId) return;
        e.preventDefault();
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        const px = THREE.MathUtils.clamp((e.clientX / w) * 100, 4, 96);
        const py = THREE.MathUtils.clamp((e.clientY / h) * 100, 6, 94);
        this.touchSettings.positions[id] = { x: Number(px.toFixed(1)), y: Number(py.toFixed(1)) };
        this.applyTouchLayoutDom();
      });
      const endDrag = (e: PointerEvent) => {
        if (this.draggingWidgetId === id && this.dragPointerId === e.pointerId) {
          this.draggingWidgetId = null;
          this.dragPointerId = null;
          this.saveTouchSettings();
        }
      };
      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);
    }

    // Left movement joystick
    this.joyZone.addEventListener('pointerdown', (e) => {
      if (this.editLayoutMode) return;
      e.preventDefault();
      this.onGesture();
      if (this.joyId !== null) return;
      this.joyId = e.pointerId;
      this.joyZone!.setPointerCapture(e.pointerId);
      const r = this.joyZone!.getBoundingClientRect();
      this.joyOx = r.left + r.width / 2;
      this.joyOy = r.top + r.height / 2;
      this.updateJoy(e.clientX, e.clientY, maxR);
    });
    this.joyZone.addEventListener('pointermove', (e) => {
      if (this.editLayoutMode) return;
      if (e.pointerId === this.joyId) this.updateJoy(e.clientX, e.clientY, maxR);
    });
    const resetJoy = (e: PointerEvent) => {
      if (e.pointerId !== this.joyId) return;
      this.joyId = null;
      this.joyX = 0;
      this.joyZ = 0;
      if (this.joyKnob) this.joyKnob.style.transform = 'translate(0px,0px)';
    };
    this.joyZone.addEventListener('pointerup', resetJoy);
    this.joyZone.addEventListener('pointercancel', resetJoy);

    // Right yellow "NİŞAN / BAKIŞ" joystick
    this.aimJoyZone.addEventListener('pointerdown', (e) => {
      if (this.editLayoutMode) return;
      e.preventDefault();
      this.onGesture();
      if (this.aimJoyId !== null) return;
      this.aimJoyId = e.pointerId;
      this.aimJoyZone!.setPointerCapture(e.pointerId);
      const r = this.aimJoyZone!.getBoundingClientRect();
      this.aimJoyOx = r.left + r.width / 2;
      this.aimJoyOy = r.top + r.height / 2;
      this.updateAimJoy(e.clientX, e.clientY, maxR);
    });
    this.aimJoyZone.addEventListener('pointermove', (e) => {
      if (this.editLayoutMode) return;
      if (e.pointerId === this.aimJoyId) this.updateAimJoy(e.clientX, e.clientY, maxR);
    });
    const resetAimJoy = (e: PointerEvent) => {
      if (e.pointerId !== this.aimJoyId) return;
      this.aimJoyId = null;
      this.aimJoyX = 0;
      this.aimJoyY = 0;
      if (this.aimJoyKnob) this.aimJoyKnob.style.transform = 'translate(0px,0px)';
      // Note: arenaAimAngle intentionally RETAINS its angle on release!
    };
    this.aimJoyZone.addEventListener('pointerup', resetAimJoy);
    this.aimJoyZone.addEventListener('pointercancel', resetAimJoy);

    // Action buttons (all disabled when editLayoutMode is ON)
    this.btnThrow.addEventListener('pointerdown', (e) => {
      if (this.editLayoutMode) return;
      e.preventDefault();
      this.onGesture();
      this.touchThrowHeld = true;
      this.leftWasPressed = true;
    });
    const relThrow = () => {
      this.touchThrowHeld = false;
    };
    this.btnThrow.addEventListener('pointerup', relThrow);
    this.btnThrow.addEventListener('pointercancel', relThrow);

    this.btnGrab.addEventListener('pointerdown', (e) => {
      if (this.editLayoutMode) return;
      e.preventDefault();
      this.onGesture();
      this.grabQueued = true;
    });
    this.btnKick.addEventListener('pointerdown', (e) => {
      if (this.editLayoutMode) return;
      e.preventDefault();
      this.onGesture();
      this.kickQueued = true;
    });
    this.btnDash.addEventListener('pointerdown', (e) => {
      if (this.editLayoutMode) return;
      e.preventDefault();
      this.onGesture();
      this.dashQueued = true;
    });
    this.btnJump.addEventListener('pointerdown', (e) => {
      if (this.editLayoutMode) return;
      e.preventDefault();
      this.onGesture();
      this.jumpQueued = true;
    });
    this.btnHeal.addEventListener('pointerdown', (e) => {
      if (this.editLayoutMode) return;
      e.preventDefault();
      this.onGesture();
      this.healQueued = true;
    });
  }

  private updateJoy(cx: number, cy: number, maxR: number): void {
    const dx = cx - this.joyOx;
    const dy = cy - this.joyOy;
    const dist = Math.hypot(dx, dy);
    const cl = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    if (this.joyKnob) {
      this.joyKnob.style.transform = `translate(${Math.cos(ang) * cl}px, ${Math.sin(ang) * cl}px)`;
    }
    if (dist < 6) {
      this.joyX = 0;
      this.joyZ = 0;
    } else {
      const mag = cl / maxR;
      this.joyX = Math.cos(ang) * mag;
      this.joyZ = Math.sin(ang) * mag; // down = +1, up = -1
    }
  }

  private updateAimJoy(cx: number, cy: number, maxR: number): void {
    const dx = cx - this.aimJoyOx;
    const dy = cy - this.aimJoyOy;
    const dist = Math.hypot(dx, dy);
    const cl = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    if (this.aimJoyKnob) {
      this.aimJoyKnob.style.transform = `translate(${Math.cos(ang) * cl}px, ${Math.sin(ang) * cl}px)`;
    }
    if (dist < 6) {
      this.aimJoyX = 0;
      this.aimJoyY = 0;
    } else {
      const mag = cl / maxR;
      this.aimJoyX = Math.cos(ang) * mag;
      this.aimJoyY = Math.sin(ang) * mag;
    }
  }

  public sampleInput(
    dt: number,
    cameraMode: CameraMode,
    localPos: THREE.Vector3,
    opponentPos: THREE.Vector3,
    opponentAlive: boolean,
    hasHeldProp: boolean,
    equippedWeapon: WeaponKind,
    camFwdX: number,
    camFwdZ: number,
    camRightX: number,
    camRightZ: number
  ): InputState {
    this.activeCameraMode = cameraMode;

    // Apply continuous right aim/look joystick
    if (!this.editLayoutMode && (Math.abs(this.aimJoyX) > 0.04 || Math.abs(this.aimJoyY) > 0.04)) {
      if (cameraMode === 'arena') {
        // Rotate arena aim arrow relative to camera screen vectors and RETAIN angle when released
        const ax = camRightX * this.aimJoyX - camFwdX * this.aimJoyY;
        const az = camRightZ * this.aimJoyX - camFwdZ * this.aimJoyY;
        if (Math.hypot(ax, az) > 0.1) {
          this.arenaAimAngle = Math.atan2(ax, az);
        }
      } else {
        // Continuous free look rotation in 1st / 3rd person proportional to stick push * sensitivity
        const sens = this.touchSettings.sensitivity;
        this.yaw -= this.aimJoyX * 2.85 * sens * dt;
        this.pitch = THREE.MathUtils.clamp(this.pitch - this.aimJoyY * 1.45 * sens * dt, -0.52, 0.34);
      }
    }

    // Raw movement axes: screen right = +1, screen up (forward) = +1
    let screenRight = 0;
    let screenFwd = 0;
    if (!this.editLayoutMode) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) screenRight -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) screenRight += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) screenFwd += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) screenFwd -= 1;

      if (Math.abs(this.joyX) > 0.01 || Math.abs(this.joyZ) > 0.01) {
        screenRight = this.joyX;
        screenFwd = -this.joyZ; // joystick up (-Y) -> +forward
      }
    }

    // Transform screen input by camera flattened right/forward vectors
    let moveX = screenRight * camRightX + screenFwd * camFwdX;
    let moveZ = screenRight * camRightZ + screenFwd * camFwdZ;
    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    // Aim direction
    let aimDirX = Math.sin(this.arenaAimAngle);
    let aimDirZ = Math.cos(this.arenaAimAngle);

    if (cameraMode === 'first' || cameraMode === 'third') {
      // Exact free-look crosshair direction
      aimDirX = -Math.sin(this.yaw);
      aimDirZ = -Math.cos(this.yaw);

      // Gentle ~9° soft aim assist toward live opponent
      if (opponentAlive) {
        const odx = opponentPos.x - localPos.x;
        const odz = opponentPos.z - localPos.z;
        const ol = Math.hypot(odx, odz);
        if (ol > 0.2) {
          const onx = odx / ol;
          const onz = odz / ol;
          const dot = aimDirX * onx + aimDirZ * onz;
          if (dot >= AIM_ASSIST_COS) {
            aimDirX = THREE.MathUtils.lerp(aimDirX, onx, 0.72);
            aimDirZ = THREE.MathUtils.lerp(aimDirZ, onz, 0.72);
          }
        }
      }
    }

    const al = Math.hypot(aimDirX, aimDirZ) || 1;
    aimDirX /= al;
    aimDirZ /= al;

    const isGun = !hasHeldProp && (equippedWeapon === 'pistol' || equippedWeapon === 'gold_pistol');
    const firePressed = !this.editLayoutMode && isGun && this.leftWasPressed;
    const chargeHeld = !this.editLayoutMode && hasHeldProp && (this.leftHeld || this.touchThrowHeld);
    const grabPressed = !this.editLayoutMode && (this.grabQueued || (!hasHeldProp && !isGun && this.leftWasPressed));

    const inp: InputState = {
      moveX,
      moveZ,
      aimDirX,
      aimDirZ,
      aimPitch: this.pitch,
      chargeHeld,
      firePressed,
      grabPressed,
      kickPressed: !this.editLayoutMode && this.kickQueued,
      dashPressed: !this.editLayoutMode && this.dashQueued,
      jumpPressed: !this.editLayoutMode && this.jumpQueued,
      healPressed: !this.editLayoutMode && this.healQueued,
      tauntPressed: !this.editLayoutMode && this.tauntQueued
    };

    this.leftWasPressed = false;
    this.grabQueued = false;
    this.kickQueued = false;
    this.dashQueued = false;
    this.jumpQueued = false;
    this.healQueued = false;
    this.tauntQueued = false;
    return inp;
  }
}
