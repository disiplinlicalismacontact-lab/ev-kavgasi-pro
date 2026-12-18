import * as THREE from 'three';
import { CameraMode, InputState, WeaponKind } from './types';

export class ControlsManager {
  private keys = new Set<string>();
  public yaw = 0; // Camera/Look yaw in radians (0 = looking -Z)
  public pitch = -0.14;

  private isLookingDrag = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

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
  private joyId: number | null = null;
  private joyOx = 0;
  private joyOy = 0;
  private joyX = 0;
  private joyZ = 0;

  private lookTouchId: number | null = null;
  private lookLastX = 0;
  private lookLastY = 0;
  private touchThrowHeld = false;

  private touchLayer: HTMLElement | null = null;
  private joyZone: HTMLElement | null = null;
  private joyKnob: HTMLElement | null = null;
  private btnThrow: HTMLElement | null = null;
  private btnGrab: HTMLElement | null = null;
  private btnKick: HTMLElement | null = null;
  private btnDash: HTMLElement | null = null;
  private btnJump: HTMLElement | null = null;
  private btnHeal: HTMLElement | null = null;

  constructor(private canvas: HTMLCanvasElement, private readonly onGesture: () => void) {
    this.touchEnabled = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.bindDesktop();
  }

  public bindCanvas(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.bindCanvasEvents();
  }

  public attachTouchDom(els: {
    touchLayer: HTMLElement;
    joyZone: HTMLElement;
    joyKnob: HTMLElement;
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
    this.btnThrow = els.btnThrow;
    this.btnGrab = els.btnGrab;
    this.btnKick = els.btnKick;
    this.btnDash = els.btnDash;
    this.btnJump = els.btnJump;
    this.btnHeal = els.btnHeal;
    this.bindTouchDom();
    this.syncTouchVisibility(false);
  }

  public setTouchEnabled(enabled: boolean): void {
    this.touchEnabled = enabled;
  }

  public syncTouchVisibility(inMatch: boolean): void {
    if (!this.touchLayer) return;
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
      if (e.pointerType === 'touch') {
        if (e.clientX > window.innerWidth * 0.42 && this.lookTouchId === null) {
          this.lookTouchId = e.pointerId;
          this.lookLastX = e.clientX;
          this.lookLastY = e.clientY;
        }
        return;
      }
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (e.button === 0) {
        this.leftHeld = true;
        this.leftWasPressed = true;
      } else if (e.button === 2) {
        this.isLookingDrag = true;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') {
        if (e.pointerId === this.lookTouchId) {
          const dx = e.clientX - this.lookLastX;
          const dy = e.clientY - this.lookLastY;
          this.lookLastX = e.clientX;
          this.lookLastY = e.clientY;
          this.yaw -= dx * 0.0055;
          this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.004, -0.55, 0.35);
        }
        return;
      }
      const dx = document.pointerLockElement === this.canvas ? e.movementX : e.clientX - this.lastMouseX;
      const dy = document.pointerLockElement === this.canvas ? e.movementY : e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      if (document.pointerLockElement === this.canvas || this.isLookingDrag) {
        this.yaw -= dx * 0.0045;
        this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0035, -0.55, 0.35);
      }
    });

    const endTouchLook = (e: PointerEvent) => {
      if (e.pointerId === this.lookTouchId) this.lookTouchId = null;
    };
    this.canvas.addEventListener('pointerup', endTouchLook);
    this.canvas.addEventListener('pointercancel', endTouchLook);
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private bindTouchDom(): void {
    if (!this.joyZone || !this.btnThrow || !this.btnGrab || !this.btnKick || !this.btnDash || !this.btnJump || !this.btnHeal) return;
    const maxR = 44;

    this.joyZone.addEventListener('pointerdown', (e) => {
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

    this.btnThrow.addEventListener('pointerdown', (e) => {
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
      e.preventDefault();
      this.onGesture();
      this.grabQueued = true;
    });
    this.btnKick.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.onGesture();
      this.kickQueued = true;
    });
    this.btnDash.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.onGesture();
      this.dashQueued = true;
    });
    this.btnJump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.onGesture();
      this.jumpQueued = true;
    });
    this.btnHeal.addEventListener('pointerdown', (e) => {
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
    if (dist < 7) {
      this.joyX = 0;
      this.joyZ = 0;
    } else {
      const mag = cl / maxR;
      this.joyX = Math.cos(ang) * mag;
      this.joyZ = Math.sin(ang) * mag;
    }
  }

  public sampleInput(
    cameraMode: CameraMode,
    localPos: THREE.Vector3,
    opponentPos: THREE.Vector3,
    hasHeldProp: boolean,
    equippedWeapon: WeaponKind
  ): InputState {
    let rawX = 0;
    let rawZ = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) rawX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) rawX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) rawZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) rawZ += 1;

    if (Math.abs(this.joyX) > 0.01 || Math.abs(this.joyZ) > 0.01) {
      rawX = this.joyX;
      rawZ = this.joyZ;
    }

    // Rotate raw movement relative to camera yaw in FPS/Shoulder, or world axes in Side/Corner
    let moveX = rawX;
    let moveZ = rawZ;
    if (cameraMode === 'fps' || cameraMode === 'shoulder') {
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      // forward = (-sin, -cos), right = (cos, -sin)
      moveX = rawX * cos + rawZ * sin;
      moveZ = -rawX * sin + rawZ * cos;
    } else if (cameraMode === 'side') {
      // Side camera looks from +X toward -X: screen right = -Z, screen up = -X
      moveX = rawZ;
      moveZ = -rawX;
    }

    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }

    // Determine aim direction
    let aimDirX = opponentPos.x - localPos.x;
    let aimDirZ = opponentPos.z - localPos.z;
    if (cameraMode === 'fps' || cameraMode === 'shoulder') {
      // Look direction from yaw (unless touch auto-aim assists when tapping throw)
      if (!this.touchEnabled) {
        aimDirX = -Math.sin(this.yaw);
        aimDirZ = -Math.cos(this.yaw);
      }
    }
    const al = Math.hypot(aimDirX, aimDirZ) || 1;
    aimDirX /= al;
    aimDirZ /= al;

    const isGun = !hasHeldProp && (equippedWeapon === 'pistol' || equippedWeapon === 'gold_pistol');
    const firePressed = isGun && this.leftWasPressed;
    const chargeHeld = hasHeldProp && (this.leftHeld || this.touchThrowHeld);
    const grabPressed = this.grabQueued || (!hasHeldProp && !isGun && this.leftWasPressed);

    const inp: InputState = {
      moveX,
      moveZ,
      aimDirX,
      aimDirZ,
      aimPitch: this.pitch,
      chargeHeld,
      firePressed,
      grabPressed,
      kickPressed: this.kickQueued,
      dashPressed: this.dashQueued,
      jumpPressed: this.jumpQueued,
      healPressed: this.healQueued,
      tauntPressed: this.tauntQueued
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
