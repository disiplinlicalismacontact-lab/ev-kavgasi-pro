import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AdaptiveAI } from './adaptiveAI';
import { SoundFX } from './audio';
import { HumanCharacter } from './character';
import { ControlsManager } from './controls';
import { IntroDirector, IntroFrameState } from './introVideo';
import { ModelRegistry } from './modelLoader';
import { MultiplayerClient } from './network';
import { ParticleSystem } from './particles';
import { ROOM_TIERS, SaveManager } from './progression';
import { PropManager } from './props';
import { ApartmentRoom, buildApartmentRoom } from './rooms';
import { ApartmentTextures, createApartmentTextures } from './textures';
import {
  CameraMode,
  FloorThemeKey,
  FpsCap,
  GameMode,
  GraphicsSettings,
  HudState,
  InputState,
  MatchPhase,
  MatchScoreboard,
  NetCharState,
  NetGameEvent,
  NetPlayerInput,
  PopupEvent,
  QualityPreset,
  ShadowQuality,
  ShowcasePose,
  SpeechBubbleEvent
} from './types';

const CAMERA_CYCLE: CameraMode[] = ['arena', 'third', 'first'];
const GFX_STORAGE_KEY = 'zam_kavgasi_gfx_v1';

export const PRESET_GFX_DEFAULTS: Record<QualityPreset, GraphicsSettings> = {
  low: { preset: 'low', shadows: 'off', fpsCap: 30, resScale: 70 },
  medium: { preset: 'medium', shadows: 'low', fpsCap: 30, resScale: 90 },
  high: { preset: 'high', shadows: 'high', fpsCap: 45, resScale: 100 },
  ultra: { preset: 'ultra', shadows: 'high', fpsCap: 60, resScale: 125 }
};

export interface EngineCallbacks {
  onHud: (hud: HudState) => void;
  onPopup: (p: PopupEvent) => void;
  onBubble: (b: SpeechBubbleEvent) => void;
  onWhiteFlash: (alpha: number) => void;
  onIntroFrame?: (frame: IntroFrameState) => void;
}

export class GameEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private roomLight: THREE.PointLight;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;

  private textures: ApartmentTextures;
  private room: ApartmentRoom | null = null;
  private p1: HumanCharacter;
  private p2: HumanCharacter;
  private aimArrow: THREE.Group;
  private propMgr: PropManager;
  private particles = new ParticleSystem();
  private ai = new AdaptiveAI();
  private intro = new IntroDirector();
  private showcaseYaw = 0.28;

  public mode: GameMode = 'tower';
  public gfxSettings: GraphicsSettings;
  public cameraMode: CameraMode = 'arena';
  private phase: MatchPhase = 'splash';

  private currentRoomNum = 1;
  private p1Name = 'Çalışan';
  private p2Name = 'İspiyoncu Meslektaş';
  private aiBanner = '';
  private countdownTimer = 0;
  private bannerTimer = 0;
  private bannerTitle = '';
  private bannerSub = '';
  private winnerSlot: 1 | 2 | null = null;

  private doorUnlocked = false;
  private doorTeleporting = false;
  private doorAnimTimer = 0;
  private whiteAlpha = 0;

  private shakeTimer = 0;
  private shakeStrength = 0;
  private hitstopTimer = 0;
  private p1ComboCount = 0;
  private p1ComboTimer = 0;
  private popupSeq = 1;
  private scoreboard: MatchScoreboard = {
    p1Damage: 0,
    p2Damage: 0,
    p1Hits: 0,
    p2Hits: 0,
    propsBroken: 0,
    maxSingleHit: 0,
    kizilEarned: 0
  };

  // Thermal FPS cap (frame skip in rAF) + 2s Ultra Auto Benchmark
  private targetFrameMs = 1000 / 30;
  private lastRenderTime = performance.now();
  private lastUpdateTime = performance.now();
  private elapsed = 0;
  private rafId = 0;
  private benchmarking = false;
  private benchStartMs = 0;
  private benchFrames = 0;
  private benchCallback: ((fps: number, picked: GraphicsSettings) => void) | null = null;

  // Camera smoothing + scratch vectors for camera-relative movement
  private camPos = new THREE.Vector3(0, 2.5, 4.5);
  private camLook = new THREE.Vector3(0, 1.3, 0);
  private tmpFwd = new THREE.Vector3(0, 0, -1);
  private tmpRight = new THREE.Vector3(1, 0, 0);

  // Network sync
  private guestInput: NetPlayerInput = {
    moveX: 0,
    moveZ: 0,
    aimDirX: 0,
    aimDirZ: 1,
    chargeHeld: false,
    firePressed: false,
    grabPressed: false,
    kickPressed: false,
    dashPressed: false,
    jumpPressed: false
  };
  private gGrab = false;
  private gKick = false;
  private gDash = false;
  private gJump = false;
  private gFire = false;
  private netAccum = 0;
  private prevCharge: Record<1 | 2, boolean> = { 1: false, 2: false };

  constructor(
    private readonly container: HTMLElement,
    public readonly models: ModelRegistry,
    public readonly saveMgr: SaveManager,
    public readonly sfx: SoundFX,
    public readonly controls: ControlsManager,
    public readonly net: MultiplayerClient,
    private readonly cb: EngineCallbacks
  ) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.controls.bindCanvas(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.08, 90);
    this.scene.background = new THREE.Color('#14171f');

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const rEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(rEnv, 0.05);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.45;
    rEnv.dispose();

    this.hemiLight = new THREE.HemisphereLight('#f5efe6', '#2f2923', 0.55);
    this.scene.add(this.hemiLight);

    this.roomLight = new THREE.PointLight('#ffe7be', 2.2, 18, 1.3);
    this.roomLight.position.set(0, 3.0, 0);
    this.scene.add(this.roomLight);

    this.sunLight = new THREE.DirectionalLight('#fff0d4', 2.1);
    this.sunLight.position.set(-5.8, 4.2, 2.6);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.camera.left = -9;
    this.sunLight.shadow.camera.right = 9;
    this.sunLight.shadow.camera.top = 7.5;
    this.sunLight.shadow.camera.bottom = -7.5;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 24;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    this.textures = createApartmentTextures();
    this.p1 = new HumanCharacter(1, this.models);
    this.p2 = new HumanCharacter(2, this.models);
    this.scene.add(this.p1.root, this.p2.root);

    // Golden 3D ground aim arrow shown in Arena broadcast mode
    this.aimArrow = new THREE.Group();
    const arrowMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.9), arrowMat);
    shaft.rotation.x = -Math.PI / 2;
    shaft.position.set(0, 0.055, 0.98);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 3), arrowMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(0, 0.055, 1.56);
    this.aimArrow.add(shaft, tip);
    this.aimArrow.visible = false;
    this.scene.add(this.aimArrow);

    this.propMgr = new PropManager(this.models, this.textures);
    this.scene.add(this.propMgr.group, this.particles.group);

    // Load saved graphics settings (mobile-cool defaults on touch, high on desktop)
    const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.gfxSettings = this.loadGraphicsSettings(isMobile);
    this.applyGraphicsSettings(this.gfxSettings, false);

    this.loadRoomScene(1, 'normal');
    this.handleResize();
    window.addEventListener('resize', this.handleResize);

    // Wire online callbacks
    this.net.callbacks.onGuestInput = (inp) => {
      this.guestInput = inp;
      if (inp.grabPressed) this.gGrab = true;
      if (inp.kickPressed) this.gKick = true;
      if (inp.dashPressed) this.gDash = true;
      if (inp.jumpPressed) this.gJump = true;
      if (inp.firePressed) this.gFire = true;
    };
    this.net.callbacks.onWorldState = (st) => {
      if (this.mode === 'guest') this.applyGuestState(st);
    };
    this.net.callbacks.onGameEvent = (ev) => {
      if (this.mode === 'guest') this.applyGuestEvent(ev);
    };

    this.loop();
  }

  private loadGraphicsSettings(isMobile: boolean): GraphicsSettings {
    try {
      const raw = localStorage.getItem(GFX_STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<GraphicsSettings>;
        const preset: QualityPreset =
          p.preset && ['low', 'medium', 'high', 'ultra'].includes(p.preset) ? p.preset : isMobile ? 'medium' : 'high';
        const shadows: ShadowQuality =
          p.shadows && ['off', 'low', 'high'].includes(p.shadows) ? p.shadows : PRESET_GFX_DEFAULTS[preset].shadows;
        const fpsCap: FpsCap = p.fpsCap === 30 || p.fpsCap === 45 || p.fpsCap === 60 ? p.fpsCap : isMobile ? 30 : 60;
        const resScale = THREE.MathUtils.clamp(Number(p.resScale || PRESET_GFX_DEFAULTS[preset].resScale), 50, 200);
        return { preset, shadows, fpsCap, resScale };
      }
    } catch {
      // ignore
    }
    return isMobile
      ? { ...PRESET_GFX_DEFAULTS.medium }
      : { preset: 'high', shadows: 'high', fpsCap: 60, resScale: 100 };
  }

  public applyGraphicsSettings(settings: GraphicsSettings, persist = true): void {
    this.gfxSettings = {
      preset: settings.preset,
      shadows: settings.shadows,
      fpsCap: settings.fpsCap,
      resScale: THREE.MathUtils.clamp(Math.round(settings.resScale), 50, 200)
    };
    this.targetFrameMs = 1000 / this.gfxSettings.fpsCap;

    const shadowsOn = this.gfxSettings.shadows !== 'off';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.sunLight.castShadow = shadowsOn;
    if (shadowsOn) {
      this.setShadowSize(this.gfxSettings.shadows === 'high' ? 2048 : 1024);
    }

    const maxParticles: Record<QualityPreset, number> = {
      low: 40,
      medium: 75,
      high: 120,
      ultra: 160
    };
    this.particles.setMaxParticles(maxParticles[this.gfxSettings.preset]);

    const ratio = THREE.MathUtils.clamp(this.gfxSettings.resScale / 100, 0.5, 2.0);
    this.renderer.setPixelRatio(ratio);
    this.handleResize();

    if (persist) {
      try {
        localStorage.setItem(GFX_STORAGE_KEY, JSON.stringify(this.gfxSettings));
      } catch {
        // ignore
      }
    }
  }

  public runAutoBenchmark(onDone: (fps: number, picked: GraphicsSettings) => void): void {
    if (this.benchmarking) return;
    this.benchmarking = true;
    this.benchStartMs = performance.now();
    this.benchFrames = 0;
    this.benchCallback = onDone;
    this.applyGraphicsSettings({ preset: 'ultra', shadows: 'high', fpsCap: 60, resScale: 125 }, false);
  }

  private setShadowSize(sz: number): void {
    if (this.sunLight.shadow.mapSize.width !== sz) {
      this.sunLight.shadow.mapSize.set(sz, sz);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }
  }

  public cycleCamera(): CameraMode {
    const idx = CAMERA_CYCLE.indexOf(this.cameraMode);
    this.cameraMode = CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length];
    this.controls.setCameraMode(this.cameraMode);
    return this.cameraMode;
  }

  public handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private applyRoomTheme(themeKey: FloorThemeKey): void {
    if (!this.room) return;
    const light = this.room.applyTheme(themeKey);
    this.sunLight.color.set(light.sunColor);
    this.sunLight.intensity = light.sunIntensity;
    this.hemiLight.color.set(light.hemiSky);
    this.hemiLight.groundColor.set(light.hemiGround);
    this.hemiLight.intensity = light.hemiIntensity;
    this.roomLight.color.set(light.roomLightColor);
    this.roomLight.intensity = light.roomLightIntensity;
  }

  private loadRoomScene(roomNumber: number, themeKey: FloorThemeKey): void {
    if (this.room) {
      this.scene.remove(this.room.group);
      this.room.dispose();
    }
    this.room = buildApartmentRoom(roomNumber, this.textures, this.models);
    this.scene.add(this.room.group);
    this.applyRoomTheme(themeKey);
    this.propMgr.spawnRoomProps(this.room.spawns);
  }

  public enterSplash(): void {
    this.phase = 'splash';
    this.controls.syncTouchVisibility(false);
    this.aimArrow.visible = false;
    this.applyRoomTheme('normal');
    this.room?.setInteriorVisibility(true);
    this.p1.setVisibleForFirstPerson(false);
    this.p2.setVisibleForFirstPerson(false);
    this.p1.setAppearance(this.saveMgr.data.gender, 1);
    this.p1.applyCustomization(this.saveMgr.data.customization);
    this.p1.resetPosition(-2.2, 1.3, 0.35);
    this.p1.setShowcasePose('idle');
    this.p2.setAppearance(this.saveMgr.data.gender === 'male' ? 'female' : 'male', 7);
    this.p2.resetPosition(3.2, -2.0, -Math.PI * 0.72);
    this.emitHud();
  }

  public startQuickMatch(): void {
    this.mode = 'quick';
    this.saveMgr.pruneExpiredRentals();
    this.currentRoomNum = 1;
    this.p1Name = this.saveMgr.data.name || 'Çalışan';
    const quickPick = ROOM_TIERS[Math.random() < 0.5 ? 1 : 2];
    this.p2Name = quickPick.enemyName;
    this.scoreboard = {
      p1Damage: 0,
      p2Damage: 0,
      p1Hits: 0,
      p2Hits: 0,
      propsBroken: 0,
      maxSingleHit: 0,
      kizilEarned: 0
    };

    this.p1.maxHp = this.saveMgr.getPlayerBaseMaxHp();
    this.p1.hp = this.p1.maxHp;
    this.p1.maxArmor = this.saveMgr.getPlayerStartingMaxArmor();
    this.p1.armor = this.p1.maxArmor;
    this.p1.setAppearance(this.saveMgr.data.gender, 1);
    this.p1.applyCustomization(this.saveMgr.data.customization);
    this.p1.setEquippedWeapon(this.saveMgr.data.equippedWeapon);

    const oppGender = this.saveMgr.data.gender === 'male' ? 'female' : 'male';
    this.p2.setAppearance(oppGender, quickPick.roomNumber);
    this.p2.setEquippedWeapon('none');
    this.p2.maxHp = quickPick.enemyHp;
    this.p2.hp = quickPick.enemyHp;
    this.p2.maxArmor = quickPick.enemyArmor;
    this.p2.armor = quickPick.enemyArmor;

    this.loadRoomScene(quickPick.roomNumber, 'normal');
    this.p1.resetPosition(-4.2, 2.2, Math.PI / 2);
    this.p2.resetPosition(4.2, -2.0, -Math.PI / 2);
    this.controls.lookAtTarget(this.p1.position, this.p2.position);
    this.controls.setCameraMode(this.cameraMode);
    this.particles.clear();

    this.aiBanner = this.ai.configureFromMemory(quickPick, this.saveMgr.data.memory);
    this.doorUnlocked = false;
    this.doorTeleporting = false;
    this.phase = 'countdown';
    this.countdownTimer = 2.4;
    this.bannerTitle = 'DAVA AÇILDI';
    this.bannerSub = `Sen - ${quickPick.enemyName} (Hızlı Maç)`;
    this.controls.syncTouchVisibility(true);
  }

  public startTowerRun(startRoom = 1): void {
    this.mode = 'tower';
    this.saveMgr.pruneExpiredRentals();
    this.currentRoomNum = Math.min(7, Math.max(1, startRoom));
    this.p1Name = this.saveMgr.data.name || 'Çalışan';
    this.scoreboard = {
      p1Damage: 0,
      p2Damage: 0,
      p1Hits: 0,
      p2Hits: 0,
      propsBroken: 0,
      maxSingleHit: 0,
      kizilEarned: 0
    };

    // Initialize Player 1 stats (HP NEVER auto-regenerates across floors!)
    this.p1.maxHp = this.saveMgr.getPlayerBaseMaxHp();
    this.p1.hp = this.p1.maxHp;
    this.p1.maxArmor = this.saveMgr.getPlayerStartingMaxArmor();
    this.p1.armor = this.p1.maxArmor;
    this.p1.setAppearance(this.saveMgr.data.gender, 1);
    this.p1.applyCustomization(this.saveMgr.data.customization);
    this.p1.setEquippedWeapon(this.saveMgr.data.equippedWeapon);

    this.controls.syncTouchVisibility(true);
    this.enterRoom(this.currentRoomNum);
  }

  public startOnlineMatch(role: 'host' | 'guest', hostName: string, guestName: string): void {
    this.mode = role;
    this.currentRoomNum = 1;
    this.p1Name = hostName;
    this.p2Name = guestName;
    this.scoreboard = {
      p1Damage: 0,
      p2Damage: 0,
      p1Hits: 0,
      p2Hits: 0,
      propsBroken: 0,
      maxSingleHit: 0,
      kizilEarned: 0
    };

    // Online 1v1: strictly equal stats, NO shop/upgrade bonuses!
    this.p1.maxHp = 100;
    this.p1.hp = 100;
    this.p1.maxArmor = 50;
    this.p1.armor = 50;
    this.p1.setAppearance('male', 1);
    this.p1.setEquippedWeapon('none');

    this.p2.maxHp = 100;
    this.p2.hp = 100;
    this.p2.maxArmor = 50;
    this.p2.armor = 50;
    this.p2.setAppearance('female', 1);
    this.p2.setEquippedWeapon('none');

    this.loadRoomScene(1, 'normal');
    this.p1.resetPosition(-4.4, 2.2, Math.PI / 2);
    this.p2.resetPosition(4.4, -2.0, -Math.PI / 2);
    if (role === 'guest') {
      this.controls.lookAtTarget(this.p2.position, this.p1.position);
    } else {
      this.controls.lookAtTarget(this.p1.position, this.p2.position);
    }
    this.controls.setCameraMode(this.cameraMode);
    this.phase = 'countdown';
    this.countdownTimer = 2.6;
    this.bannerTitle = '1v1 ONLINE MAÇ';
    this.bannerSub = `${hostName} vs ${guestName} (Eşit Kurallar)`;
    this.doorUnlocked = false;
    this.controls.syncTouchVisibility(true);
  }

  private enterRoom(roomNum: number): void {
    this.currentRoomNum = roomNum;
    const tier = ROOM_TIERS[roomNum - 1];
    this.p2Name = tier.enemyName;

    this.loadRoomScene(roomNum, roomNum as FloorThemeKey);
    this.doorUnlocked = false;
    this.doorTeleporting = false;
    this.doorAnimTimer = 0;
    this.whiteAlpha = 0;
    this.cb.onWhiteFlash(0);

    // Alternate gender floor-by-floor (mostly opposite gender)
    const oppGender = this.saveMgr.data.gender === 'male' ? 'female' : 'male';
    const rivalGender = roomNum % 2 === 1 ? oppGender : this.saveMgr.data.gender;
    this.p2.setAppearance(rivalGender, roomNum);
    this.p2.setEquippedWeapon('none');
    this.p2.maxHp = tier.enemyHp;
    this.p2.hp = tier.enemyHp;
    this.p2.maxArmor = tier.enemyArmor;
    this.p2.armor = tier.enemyArmor;

    this.p1.resetPosition(-4.2, 2.2, Math.PI / 2);
    this.p2.resetPosition(4.2, -2.0, -Math.PI / 2);
    this.controls.lookAtTarget(this.p1.position, this.p2.position);
    this.controls.setCameraMode(this.cameraMode);
    this.particles.clear();

    this.aiBanner = this.ai.configureFromMemory(tier, this.saveMgr.data.memory);
    this.phase = 'countdown';
    this.countdownTimer = 2.5;
    if (roomNum === 7) {
      this.bannerTitle = 'DAVA AÇILDI: Sen - Büyük Patron';
      this.bannerSub = 'Son duruşma!';
      this.sfx.playBossLaugh();
    } else {
      this.bannerTitle = 'DAVA AÇILDI';
      this.bannerSub = `Sen - ${tier.enemyName}`;
    }
  }

  public startIntro(): void {
    this.phase = 'intro';
    this.controls.syncTouchVisibility(false);
    this.p1.setVisibleForFirstPerson(false);
    this.p2.setVisibleForFirstPerson(false);
    this.p1.setAppearance(this.saveMgr.data.gender, 1);
    this.p1.applyCustomization(this.saveMgr.data.customization);
    this.p1.resetPosition(-2.6, 1.5, 0.35);
    this.p1.setShowcasePose('wave');
    this.p2.setAppearance(this.saveMgr.data.gender === 'male' ? 'female' : 'male', 4);
    this.p2.resetPosition(2.6, -1.2, -2.5);
    this.intro.start(this.sfx);
    this.emitHud();
  }

  public skipIntro(): void {
    this.intro.stop();
    this.saveMgr.data.seenIntro = true;
    this.saveMgr.save();
    this.cb.onWhiteFlash(0);
    this.returnToMenu();
  }

  public setIntroPaused(p: boolean): void {
    this.intro.setPaused(p);
  }

  public isIntroPaused(): boolean {
    return this.intro.isPaused();
  }

  public setIntroVoice(enabled: boolean): void {
    this.intro.setVoiceEnabled(enabled);
  }

  public refreshShowcaseCharacter(): void {
    this.p1.setAppearance(this.saveMgr.data.gender, 1);
    this.p1.applyCustomization(this.saveMgr.data.customization);
    this.p1.setEquippedWeapon(this.saveMgr.data.equippedWeapon);
    if (this.phase === 'menu') {
      this.p1.resetPosition(-2.4, 1.4, this.showcaseYaw);
    }
  }

  public addShowcaseYaw(delta: number): void {
    this.showcaseYaw += delta;
    this.p1.facing = this.showcaseYaw;
  }

  public setShowcasePose(pose: ShowcasePose): void {
    this.p1.setShowcasePose(pose);
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.mode = 'tower';
    this.p1ComboCount = 0;
    this.p1ComboTimer = 0;
    this.doorUnlocked = false;
    this.doorTeleporting = false;
    this.aimArrow.visible = false;
    this.applyRoomTheme('normal');
    this.room?.setInteriorVisibility(true);
    this.cb.onWhiteFlash(0);
    this.controls.syncTouchVisibility(false);
    this.p1.setVisibleForFirstPerson(false);
    this.p2.setVisibleForFirstPerson(false);
    this.p1.setAppearance(this.saveMgr.data.gender, 1);
    this.p1.applyCustomization(this.saveMgr.data.customization);
    this.p1.setEquippedWeapon(this.saveMgr.data.equippedWeapon);
    this.p1.resetPosition(-2.2, 1.3, this.showcaseYaw);
    this.p1.setShowcasePose('idle');
    this.p2.setAppearance(this.saveMgr.data.gender === 'male' ? 'female' : 'male', 1);
    this.p2.resetPosition(3.4, -2.2, -Math.PI * 0.7);
    this.emitHud();
  }

  private loop = (): void => {
    this.rafId = requestAnimationFrame(this.loop);
    if (document.hidden) return;

    const now = performance.now();
    if (!this.benchmarking) {
      const minFrame = this.phase === 'menu' || this.phase === 'splash' ? Math.max(33, this.targetFrameMs) : this.targetFrameMs;
      if (now - this.lastRenderTime < minFrame) return;
    }
    this.lastRenderTime = now;

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastUpdateTime) / 1000));
    this.lastUpdateTime = now;

    this.update(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.benchmarking) {
      this.benchFrames += 1;
      const elapsedBench = performance.now() - this.benchStartMs;
      if (elapsedBench >= 2000) {
        const fps = Math.max(1, Math.round(this.benchFrames / (elapsedBench / 1000)));
        const preset: QualityPreset =
          fps >= 55 ? 'ultra' : fps >= 40 ? 'high' : fps >= 26 ? 'medium' : 'low';
        const picked: GraphicsSettings = { ...PRESET_GFX_DEFAULTS[preset] };
        this.benchmarking = false;
        const cb = this.benchCallback;
        this.benchCallback = null;
        this.applyGraphicsSettings(picked, true);
        cb?.(fps, picked);
      }
    }
  };

  private computeCameraBasis(): { fx: number; fz: number; rx: number; rz: number } {
    this.camera.getWorldDirection(this.tmpFwd);
    this.tmpFwd.y = 0;
    if (this.tmpFwd.lengthSq() < 0.0001) this.tmpFwd.set(0, 0, -1);
    this.tmpFwd.normalize();
    this.tmpRight.set(-this.tmpFwd.z, 0, this.tmpFwd.x).normalize();
    return {
      fx: this.tmpFwd.x,
      fz: this.tmpFwd.z,
      rx: this.tmpRight.x,
      rz: this.tmpRight.z
    };
  }

  private resolveCharacterSeparation(): void {
    if (!this.room || this.p1.hp <= 0 || this.p2.hp <= 0) return;
    const minDist = this.p1.radius + this.p2.radius;
    const dx = this.p2.position.x - this.p1.position.x;
    const dz = this.p2.position.z - this.p1.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < minDist) {
      const nx = dist > 0.0001 ? dx / dist : 1;
      const nz = dist > 0.0001 ? dz / dist : 0;
      const overlap = (minDist - dist) * 0.52;
      this.p1.position.x -= nx * overlap;
      this.p1.position.z -= nz * overlap;
      this.p2.position.x += nx * overlap;
      this.p2.position.z += nz * overlap;
      this.p1.resolveCollisions(this.room.bounds, this.room.obstacles);
      this.p2.resolveCollisions(this.room.bounds, this.room.obstacles);
    }
  }

  private update(dt: number): void {
    this.elapsed += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.p1ComboTimer > 0) {
      this.p1ComboTimer = Math.max(0, this.p1ComboTimer - dt);
      if (this.p1ComboTimer <= 0) this.p1ComboCount = 0;
    }
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateCamera(dt);
      return;
    }

    if (this.controls.consumeCameraCycle() && this.phase !== 'menu' && this.phase !== 'splash') {
      this.cycleCamera();
      this.sfx.playUiClick();
    }

    if (this.phase === 'intro') {
      this.room?.setInteriorVisibility(true);
      this.aimArrow.visible = false;
      const frame = this.intro.update(dt, this.sfx);
      this.p1.updateShowcase(dt, this.elapsed);
      this.p2.updateVisuals(dt, this.elapsed);
      this.camPos.copy(frame.camPos);
      this.camLook.copy(frame.camLook);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.cb.onWhiteFlash(frame.whiteAlpha);
      this.cb.onIntroFrame?.(frame);
      if (frame.finished) {
        this.skipIntro();
      }
      return;
    }

    if (this.phase === 'menu' || this.phase === 'splash') {
      this.p1.facing = this.phase === 'splash' ? 0.35 + Math.sin(this.elapsed * 0.5) * 0.14 : this.showcaseYaw;
      this.p1.updateShowcase(dt, this.elapsed);
      this.p2.updateVisuals(dt, this.elapsed);
      this.updateCamera(dt);
      this.emitHud();
      return;
    }

    if (this.mode === 'guest') {
      this.updateGuest(dt);
      this.particles.update(dt);
      this.updateCamera(dt);
      this.emitHud();
      return;
    }

    // Countdown
    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.phase = 'playing';
        this.bannerTitle = 'KAVGA BAŞLADI!';
        this.bannerSub = '';
        this.bannerTimer = 0.9;
      }
    } else if (this.phase === 'playing' && this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    }

    // Door Walk & Heavy White-Out Teleport Transition
    if (this.phase === 'door_open' && this.room) {
      this.doorAnimTimer += dt;
      this.room.doorPivot.rotation.y = THREE.MathUtils.lerp(
        this.room.doorPivot.rotation.y,
        -Math.PI * 0.52,
        Math.min(1, dt * 6)
      );

      if (this.doorAnimTimer < 0.75) {
        this.whiteAlpha = Math.min(1, this.doorAnimTimer / 0.65);
        this.cb.onWhiteFlash(this.whiteAlpha);
      } else {
        // Transition to next room!
        const nextRoom = this.currentRoomNum + 1;
        this.enterRoom(nextRoom);
        this.whiteAlpha = 1;
        this.cb.onWhiteFlash(1);
        this.doorTeleporting = true;
      }
    } else if (this.doorTeleporting) {
      this.whiteAlpha = Math.max(0, this.whiteAlpha - dt * 1.4);
      this.cb.onWhiteFlash(this.whiteAlpha);
      if (this.whiteAlpha <= 0) this.doorTeleporting = false;
    }

    // Gather inputs
    const tier = ROOM_TIERS[this.currentRoomNum - 1];
    const isVsBot = this.mode === 'tower' || this.mode === 'quick';
    const p1Strength = isVsBot ? this.saveMgr.getPlayerStrengthLevel(this.currentRoomNum) : 4;
    const basis = this.computeCameraBasis();

    let p1In: InputState;
    let p2In: InputState;

    if (this.phase === 'playing' || this.phase === 'room_clear_end') {
      p1In = this.controls.sampleInput(
        dt,
        this.cameraMode,
        this.p1.position,
        this.p2.position,
        this.p2.hp > 0,
        this.p1.heldPropId !== null,
        this.p1.equippedWeapon,
        basis.fx,
        basis.fz,
        basis.rx,
        basis.rz
      );
      if (isVsBot && this.phase === 'playing') {
        p2In = this.ai.computeInput(
          dt,
          tier,
          this.p2,
          this.p1,
          this.propMgr,
          this.room!.obstacles,
          (txt) => this.emitBubble(2, txt)
        );
      } else if (this.mode === 'host' && this.phase === 'playing') {
        p2In = {
          moveX: this.guestInput.moveX,
          moveZ: this.guestInput.moveZ,
          aimDirX: this.guestInput.aimDirX,
          aimDirZ: this.guestInput.aimDirZ,
          aimPitch: 0,
          chargeHeld: this.guestInput.chargeHeld,
          firePressed: this.gFire,
          grabPressed: this.gGrab,
          kickPressed: this.gKick,
          dashPressed: this.gDash,
          jumpPressed: this.gJump,
          healPressed: false,
          tauntPressed: false
        };
        this.gGrab = this.gKick = this.gDash = this.gJump = this.gFire = false;
      } else {
        p2In = this.idleInput();
      }
    } else {
      p1In = this.idleInput();
      p2In = this.idleInput();
    }

    // Track player memory for Adaptive AI
    if (isVsBot && this.phase === 'playing') {
      if (p1In.moveX < -0.3) this.saveMgr.data.memory.leftStrafeTime += dt;
      if (p1In.moveX > 0.3) this.saveMgr.data.memory.rightStrafeTime += dt;
    }

    this.stepCharacter(this.p1, this.p2, p1In, dt, p1Strength);
    this.stepCharacter(this.p2, this.p1, p2In, dt, tier.naturalStrengthLevel);
    this.resolveCharacterSeparation();

    // Update 3D Arena ground aim arrow
    const showArrow = this.cameraMode === 'arena' && (this.phase === 'playing' || this.phase === 'countdown') && this.p1.hp > 0;
    this.aimArrow.visible = showArrow;
    if (showArrow) {
      this.aimArrow.position.set(this.p1.position.x, 0, this.p1.position.z);
      this.aimArrow.rotation.y = this.controls.arenaAimAngle;
    }

    // Call of Duty Armor Regeneration (slowly regens after 4.5s out of combat; HP NEVER auto-regens!)
    const regenRate = isVsBot && this.saveMgr.isItemActive('armor_vest') ? 9 : 5;
    if (this.phase === 'playing' && this.p1.hp > 0 && this.elapsed - this.p1.lastDamagedAt > 4.5) {
      this.p1.armor = Math.min(this.p1.maxArmor, this.p1.armor + dt * regenRate);
    }

    // Trajectory & highlight
    if (this.phase === 'playing') {
      this.propMgr.updateTrajectory(this.p1, p1In.aimDirX, p1In.aimDirZ, this.p1.chargeRatio);
      this.propMgr.updateHighlight(this.p1, p1Strength, this.elapsed);
    } else {
      this.propMgr.hideTrajectory();
    }

    // Physics for Props & Pistol Bullets
    if (this.room) {
      const { propHits, bulletHits } = this.propMgr.updatePhysics(
        dt,
        [this.p1, this.p2],
        this.room.bounds,
        this.room.obstacles,
        this.room.spawns
      );

      for (const hit of propHits) {
        const victim = hit.victimSlot === 1 ? this.p1 : this.p2;
        const relY = hit.impactPos.y - victim.y;
        const isHeadHit = relY >= 1.32;
        const isLegHit = relY <= 0.68;
        const dmg = isHeadHit ? Math.round(hit.damage * 1.25) : hit.damage;
        if (isLegHit) victim.stunTimer = Math.max(victim.stunTimer, 0.3);
        const zonePrefix = isHeadHit ? 'KAFAYA ' : isLegHit ? 'BACAĞA ' : hit.critical ? 'KRİTİK ' : '';
        this.handleDamageEvent(
          hit.victimSlot,
          dmg,
          hit.knockbackDir,
          hit.knockbackForce,
          hit.impactPos,
          hit.heavy || isHeadHit,
          zonePrefix
        );
        if (hit.propShattered) {
          this.scoreboard.propsBroken += 1;
          this.sfx.playPropShatter();
          this.particles.emitBurst(hit.impactPos, '#ffd166', 14, 7.5);
        }
      }

      for (const bh of bulletHits) {
        this.handleDamageEvent(bh.victimSlot, bh.damage, bh.dir, 4.0, bh.pos, false, '');
        this.particles.emitBurst(bh.pos, bh.color, 6, 4.5);
      }
    }

    // Check if player walked to unlocked Exit Door!
    if (this.phase === 'room_clear_end' && this.doorUnlocked && this.room) {
      const dDoor = this.p1.position.distanceTo(this.room.doorPos);
      if (dDoor < 1.35) {
        this.phase = 'door_open';
        this.doorAnimTimer = 0;
        this.sfx.playDoorOpenTeleport();
      }
    }

    this.p1.updateVisuals(dt, this.elapsed);
    this.p2.updateVisuals(dt, this.elapsed);
    this.particles.update(dt);
    this.updateCamera(dt);

    if (this.mode === 'host') {
      this.netAccum += dt;
      if (this.netAccum >= 0.04) {
        this.netAccum = 0;
        this.broadcastState();
      }
    }
    this.emitHud();
  }

  private idleInput(): InputState {
    return {
      moveX: 0,
      moveZ: 0,
      aimDirX: 0,
      aimDirZ: 1,
      aimPitch: 0,
      chargeHeld: false,
      firePressed: false,
      grabPressed: false,
      kickPressed: false,
      dashPressed: false,
      jumpPressed: false,
      healPressed: false,
      tauntPressed: false
    };
  }

  private stepCharacter(
    char: HumanCharacter,
    opp: HumanCharacter,
    inp: InputState,
    dt: number,
    strengthLv: number
  ): void {
    if (char.hp <= 0 || !this.room) return;

    char.dashCooldown = Math.max(0, char.dashCooldown - dt);
    char.kickCooldown = Math.max(0, char.kickCooldown - dt);
    char.kickTimer = Math.max(0, char.kickTimer - dt);
    char.fireCooldown = Math.max(0, char.fireCooldown - dt);
    char.invulnTimer = Math.max(0, char.invulnTimer - dt);
    char.stunTimer = Math.max(0, char.stunTimer - dt);

    // Medkit [H] (Player 1 vs bots only — disabled in online 1v1)
    if (inp.healPressed && char.slot === 1 && (this.mode === 'tower' || this.mode === 'quick')) {
      if (this.saveMgr.data.medkitsAvailable > 0 && char.hp < char.maxHp) {
        this.saveMgr.data.medkitsAvailable -= 1;
        char.hp = Math.min(char.maxHp, char.hp + 45);
        this.saveMgr.save();
        this.sfx.playMedkitHeal();
        this.particles.emitHeal(char.position);
        this.spawnPopup(char.position, '+45 ANA CAN!', '#00ff88', 1.2);
      }
    }

    // Taunt [T]
    if (inp.tauntPressed && char.slot === 1) {
      const lines = ['Bana bak, haklıyım!', 'O tabağı atma!', 'Yakaladım seni!', 'Gel bakalım!'];
      this.emitBubble(1, lines[Math.floor(Math.random() * lines.length)]);
    }

    // Grab / Catch / Strength Lock Check
    if (inp.grabPressed && char.heldPropId === null && char.stunTimer <= 0) {
      const incoming = this.propMgr.findCatchableIncoming(char);
      if (incoming) {
        this.propMgr.grabProp(char, incoming);
        this.sfx.playPickup();
        this.spawnPopup(char.position, 'HAVADA YAKALADIN!', '#00f5d4', 1.2);
      } else {
        const nearest = this.propMgr.findNearestGrabbable(char.position);
        if (nearest) {
          if (nearest.spec.requiredStrength > strengthLv) {
            nearest.shakeTimer = 0.3;
            if (char.slot === 1) {
              this.sfx.playLiftDenied();
              this.spawnPopup(
                nearest.position,
                `KALDIRAMAZSIN! (Güç Lv.${nearest.spec.requiredStrength})`,
                '#ff3b5c',
                1.05
              );
            }
          } else {
            this.propMgr.grabProp(char, nearest);
            if (char.slot === 1 || this.mode === 'host') {
              this.sfx.playPickup();
              this.broadcastEvent({ kind: 'sfx', sfx: 'pickup' });
            }
          }
        }
      }
    }

    // Melee Kick [F]
    if (inp.kickPressed && char.kickCooldown <= 0 && char.stunTimer <= 0) {
      char.kickCooldown = 0.75;
      char.kickTimer = 0.22;
      this.sfx.playKick();
      if (char.slot === 1 && this.mode === 'tower') {
        this.saveMgr.data.memory.kicksUsed += 1;
      }
      const dist = char.position.distanceTo(opp.position);
      if (dist < 1.8 && opp.hp > 0 && opp.invulnTimer <= 0) {
        const isPan = char.equippedWeapon === 'pan' && char.heldPropId === null;
        const dmg = isPan ? 26 : 13;
        const dir = opp.position.clone().sub(char.position).setY(0).normalize();
        this.handleDamageEvent(opp.slot, dmg, dir, isPan ? 11 : 7.5, opp.position, isPan, isPan ? 'TAVA! ' : 'TEKME! ');
      }
    }

    // Rented Pistol Fire
    if (
      inp.firePressed &&
      char.heldPropId === null &&
      (char.equippedWeapon === 'pistol' || char.equippedWeapon === 'gold_pistol') &&
      char.fireCooldown <= 0
    ) {
      const gold = char.equippedWeapon === 'gold_pistol';
      char.fireCooldown = gold ? 0.34 : 0.42;
      this.propMgr.spawnBullet(char, inp.aimDirX, inp.aimDirZ, gold);
      this.sfx.playPistolShot(gold);
      if (char.slot === 1 && this.mode === 'tower') {
        this.saveMgr.data.memory.gunShots += 1;
      }
    }

    // Jump
    if (inp.jumpPressed && char.grounded && char.stunTimer <= 0) {
      char.vy = 8.2;
      char.grounded = false;
      this.sfx.playJump();
    }

    // Dash
    if (inp.dashPressed && char.dashCooldown <= 0 && char.stunTimer <= 0) {
      let dx = inp.moveX;
      let dz = inp.moveZ;
      if (Math.hypot(dx, dz) < 0.1) {
        dx = Math.sin(char.facing);
        dz = Math.cos(char.facing);
      } else {
        const l = Math.hypot(dx, dz);
        dx /= l;
        dz /= l;
      }
      char.dashDir.set(dx, 0, dz);
      char.dashTimer = 0.2;
      char.dashCooldown = 1.35;
      char.invulnTimer = 0.25;
      this.sfx.playDash();
      this.particles.emitDash(char.position);
    }

    // Movement (~5.6 units/s base run speed)
    const speedBonus =
      char.slot === 1 && (this.mode === 'tower' || this.mode === 'quick')
        ? this.saveMgr.getPlayerSpeedMultiplier()
        : 1;
    const held = this.propMgr.getPropById(char.heldPropId);
    const wPen = held && held.spec.damage >= 34 ? 0.84 : 1;
    const maxSpd = 5.6 * speedBonus * wPen * (char.isCharging ? 0.72 : 1);

    if (char.dashTimer > 0) {
      char.dashTimer = Math.max(0, char.dashTimer - dt);
      char.velocity.x = char.dashDir.x * 14.5;
      char.velocity.z = char.dashDir.z * 14.5;
    } else if (char.stunTimer > 0) {
      char.velocity.x *= Math.max(0, 1 - dt * 5);
      char.velocity.z *= Math.max(0, 1 - dt * 5);
    } else {
      char.velocity.x = THREE.MathUtils.lerp(char.velocity.x, inp.moveX * maxSpd, Math.min(1, dt * 14));
      char.velocity.z = THREE.MathUtils.lerp(char.velocity.z, inp.moveZ * maxSpd, Math.min(1, dt * 14));
    }

    if (!char.grounded || char.vy > 0) {
      char.vy -= 24 * dt;
      char.y += char.vy * dt;
      if (char.y <= 0) {
        char.y = 0;
        char.vy = 0;
        char.grounded = true;
      }
    }

    char.position.x += char.velocity.x * dt;
    char.position.z += char.velocity.z * dt;
    char.resolveCollisions(this.room.bounds, this.room.obstacles);

    // Facing
    if (char.isCharging || (char.slot === 1 && (this.cameraMode === 'first' || this.cameraMode === 'third'))) {
      char.facing = Math.atan2(inp.aimDirX, inp.aimDirZ);
    } else if (Math.hypot(inp.moveX, inp.moveZ) > 0.12) {
      char.facing = Math.atan2(inp.moveX, inp.moveZ);
    }

    // Charge & Throw
    const wasCharging = this.prevCharge[char.slot];
    if (char.heldPropId !== null) {
      if (inp.chargeHeld) {
        char.isCharging = true;
        char.chargeRatio = Math.min(1, char.chargeRatio + dt * 1.45);
      } else if (wasCharging) {
        const thrown = this.propMgr.throwHeldProp(char, inp.aimDirX, inp.aimDirZ, char.chargeRatio);
        if (thrown) {
          this.sfx.playThrow(thrown.spec.damage >= 30);
          if (char.slot === 1 && this.mode === 'tower') {
            if (thrown.spec.damage >= 30) this.saveMgr.data.memory.heavyThrows += 1;
            else this.saveMgr.data.memory.lightThrows += 1;
          }
        }
      } else {
        char.isCharging = false;
        char.chargeRatio = 0;
      }
    } else {
      char.isCharging = false;
      char.chargeRatio = 0;
    }
    this.prevCharge[char.slot] = char.isCharging;
  }

  private handleDamageEvent(
    victimSlot: 1 | 2,
    amount: number,
    kbDir: THREE.Vector3,
    kbForce: number,
    pos: THREE.Vector3,
    heavy: boolean,
    prefix: string
  ): void {
    const victim = victimSlot === 1 ? this.p1 : this.p2;
    const isVsBot = this.mode === 'tower' || this.mode === 'quick';
    let finalAmount = amount;
    if (victimSlot === 2) {
      // Apply permanent +%6 Güç (hasar) upgrade ONLY vs bots (disabled in online 1v1!)
      if (isVsBot) {
        finalAmount = Math.round(finalAmount * this.saveMgr.getPlayerDamageMultiplier());
      }
      this.p1ComboCount += 1;
      this.p1ComboTimer = 3.2;
      if (this.p1ComboCount >= 2) {
        const bonusMult = 1 + Math.min(0.4, (this.p1ComboCount - 1) * 0.1);
        finalAmount = Math.round(finalAmount * bonusMult);
        this.spawnPopup(victim.position, `${this.p1ComboCount}x KOMBO!`, '#ffd166', 1.22);
      }
      this.scoreboard.p1Damage += finalAmount;
      this.scoreboard.p1Hits += 1;
      if (finalAmount > this.scoreboard.maxSingleHit) this.scoreboard.maxSingleHit = finalAmount;
    } else {
      this.p1ComboCount = 0;
      this.p1ComboTimer = 0;
      this.scoreboard.p2Damage += finalAmount;
      this.scoreboard.p2Hits += 1;
    }

    const { armorBroken, hpDamage } = victim.applyDamage(finalAmount, this.elapsed);
    victim.stunTimer = Math.max(victim.stunTimer, heavy ? 0.22 : 0.1);
    victim.velocity.addScaledVector(kbDir, kbForce);

    if (armorBroken) {
      this.sfx.playArmorBreak();
      this.spawnPopup(victim.position, 'ZIRH KIRILDI!', '#00a8ff', 1.25);
    } else {
      this.sfx.playHpHit(heavy);
    }

    const col = hpDamage > 0 ? '#ff3b5c' : '#38bdf8';
    this.spawnPopup(victim.position, `${prefix}-${finalAmount}`, col, heavy ? 1.25 : 1.0);
    this.particles.emitBurst(pos, col, heavy ? 14 : 8, 6.5);
    this.shakeTimer = heavy ? 0.35 : 0.18;
    this.shakeStrength = heavy ? 0.24 : 0.12;
    if (heavy) this.hitstopTimer = 0.04;

    this.broadcastEvent({ kind: 'impact', x: pos.x, y: pos.y, z: pos.z, color: col, heavy });
    this.broadcastEvent({ kind: 'popup', x: victim.position.x, y: 2, z: victim.position.z, text: `${prefix}-${finalAmount}`, color: col, scale: heavy ? 1.25 : 1 });

    // Check KO
    if (victim.hp <= 0 && this.phase === 'playing') {
      if (this.mode === 'tower') {
        if (victim.slot === 2) {
          this.onTowerRoomCleared();
        } else {
          this.onTowerDefeat();
        }
      } else if (this.mode === 'quick') {
        this.onQuickMatchEnd(victim.slot === 2);
      } else {
        this.phase = 'match_end';
        this.winnerSlot = victim.slot === 2 ? 1 : 2;
        this.bannerTitle = this.winnerSlot === 1 ? 'ZAFER' : 'KOVULDUN';
        this.bannerSub =
          this.winnerSlot === 1
            ? `${this.p1Name} 1v1 maçı kazandı!`
            : `${this.p2Name} seni ofisten gönderdi`;
        this.sfx.playRoomWin();
        this.controls.syncTouchVisibility(false);
      }
    }
  }

  private onQuickMatchEnd(won: boolean): void {
    this.saveMgr.data.totalMatches += 1;
    if (won) {
      const reward = [7, 8, 9][Math.floor(Math.random() * 3)];
      this.saveMgr.data.kizil += reward;
      this.saveMgr.data.totalWins += 1;
      this.saveMgr.data.memory.playerWinsCount += 1;
      this.scoreboard.kizilEarned = reward;
      this.bannerTitle = 'ZAFER';
      this.bannerSub = `Hızlı Maç kazanıldı • +${reward} Altın`;
      this.sfx.playRoomWin();
    } else {
      this.saveMgr.data.memory.playerLossesCount += 1;
      this.scoreboard.kizilEarned = 0;
      this.bannerTitle = 'KOVULDUN';
      this.bannerSub = `${this.p2Name} seni hızlı maçta kovdu`;
    }
    this.saveMgr.save();
    this.winnerSlot = won ? 1 : 2;
    this.phase = 'match_end';
    this.controls.syncTouchVisibility(false);
  }

  private onTowerRoomCleared(): void {
    const tier = ROOM_TIERS[this.currentRoomNum - 1];
    this.sfx.playRoomWin();
    this.saveMgr.data.kizil += tier.kizilReward;
    this.scoreboard.kizilEarned += tier.kizilReward;
    this.saveMgr.data.totalWins += 1;
    this.saveMgr.data.totalMatches += 1;
    this.saveMgr.data.memory.playerWinsCount += 1;
    this.saveMgr.data.memory.lastRoomCleared = this.currentRoomNum;

    if (this.currentRoomNum >= 7) {
      this.saveMgr.data.bestRoom = 7;
      this.saveMgr.save();
      this.phase = 'match_end';
      this.winnerSlot = 1;
      this.bannerTitle = 'ZAFER';
      this.bannerSub = 'Şirket artık senin';
      this.controls.syncTouchVisibility(false);
      return;
    }

    // Unlock Door & Award +10*N Armor (Ana Can NEVER heals!)
    this.saveMgr.data.bestRoom = Math.max(this.saveMgr.data.bestRoom, this.currentRoomNum + 1);
    this.saveMgr.save();

    this.p1.maxArmor += tier.armorRewardOnClear;
    this.p1.armor = Math.min(this.p1.maxArmor, this.p1.armor + tier.armorRewardOnClear);

    this.doorUnlocked = true;
    this.room?.setDoorUnlocked(true);
    this.phase = 'room_clear_end';
    this.bannerTitle = `+${tier.armorRewardOnClear} ZIRH • ÜST KATA ÇIK`;
    this.bannerSub = `+${tier.kizilReward} Altın • Kapıdan geç!`;
    this.spawnPopup(
      this.p1.position,
      `+${tier.armorRewardOnClear} ZIRH • +${tier.kizilReward} ALTIN`,
      '#fde047',
      1.3
    );
  }

  private onTowerDefeat(): void {
    this.saveMgr.data.totalMatches += 1;
    this.saveMgr.data.memory.playerLossesCount += 1;
    this.saveMgr.save();

    this.phase = 'match_end';
    this.winnerSlot = 2;
    this.bannerTitle = 'KOVULDUN';
    this.bannerSub = `${this.p2Name} seni ${this.currentRoomNum}. katta kovdu`;
    this.controls.syncTouchVisibility(false);
  }

  /**
   * 3 Camera Modes:
   * 1. 'arena' (Broadcast cutaway ~50° pitch, ceiling & 4th wall hidden)
   * 2. 'third' (3. Şahıs serbest bakış, interior shell visible, y <= 3.05)
   * 3. 'first' (1. Şahıs sıfır gecikmeli bakış, local body hidden, y <= 3.05)
   */
  private updateCamera(dt: number): void {
    const local = this.mode === 'guest' ? this.p2 : this.p1;
    const opp = this.mode === 'guest' ? this.p1 : this.p2;

    if (this.phase === 'menu' || this.phase === 'splash') {
      this.room?.setInteriorVisibility(true);
      local.setVisibleForFirstPerson(false);
      this.aimArrow.visible = false;
      // Gentle horizontal pan strictly INSIDE the enclosed office (zero exterior void!)
      const panX = this.phase === 'splash' ? Math.sin(this.elapsed * 0.22) * 1.15 : -0.75 + Math.sin(this.elapsed * 0.25) * 0.42;
      const targetPos = new THREE.Vector3(panX, 1.68, 4.35);
      const targetLook = this.phase === 'splash'
        ? new THREE.Vector3(Math.sin(this.elapsed * 0.22) * 0.4, 1.25, -1.6)
        : new THREE.Vector3(-1.3, 1.1, 0.85);
      this.camPos.lerp(targetPos, Math.min(1, dt * 4));
      this.camLook.lerp(targetLook, Math.min(1, dt * 4));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    const isArena = this.cameraMode === 'arena';
    this.room?.setInteriorVisibility(!isArena);
    local.setVisibleForFirstPerson(this.cameraMode === 'first');

    let desiredPos: THREE.Vector3;
    let desiredLook: THREE.Vector3;

    if (this.cameraMode === 'first') {
      const fx = -Math.sin(this.controls.yaw);
      const fz = -Math.cos(this.controls.yaw);
      desiredPos = new THREE.Vector3(local.position.x, Math.min(3.05, local.y + 1.56), local.position.z);
      desiredLook = new THREE.Vector3(
        local.position.x + fx * 5,
        local.y + 1.56 + Math.sin(this.controls.pitch) * 4,
        local.position.z + fz * 5
      );
      this.camPos.copy(desiredPos);
      this.camLook.copy(desiredLook);
    } else if (this.cameraMode === 'third') {
      const fx = -Math.sin(this.controls.yaw);
      const fz = -Math.cos(this.controls.yaw);
      const rx = Math.cos(this.controls.yaw);
      const rz = -Math.sin(this.controls.yaw);
      desiredPos = new THREE.Vector3(
        local.position.x - fx * 3.1 + rx * 0.5,
        Math.min(3.05, local.y + 2.15 - this.controls.pitch * 1.15),
        local.position.z - fz * 3.1 + rz * 0.5
      );
      desiredLook = new THREE.Vector3(
        local.position.x + fx * 4.5,
        local.y + 1.3 + this.controls.pitch * 2.0,
        local.position.z + fz * 4.5
      );
      this.camPos.lerp(desiredPos, Math.min(1, dt * 13));
      this.camLook.lerp(desiredLook, Math.min(1, dt * 15));
    } else {
      // Broadcast Arena Camera (~50° pitch, target 40% from player toward opponent, dist 7..11.5)
      const tx = THREE.MathUtils.clamp(THREE.MathUtils.lerp(local.position.x, opp.position.x, 0.4), -4.6, 4.6);
      const tz = THREE.MathUtils.clamp(THREE.MathUtils.lerp(local.position.z, opp.position.z, 0.4), -3.0, 3.0);
      const sep = local.position.distanceTo(opp.position);
      const dist = THREE.MathUtils.clamp(6.0 + sep * 0.65, 7.0, 11.5);
      const pitchRad = (50 * Math.PI) / 180;
      const camY = Math.sin(pitchRad) * dist;
      const camZOff = Math.cos(pitchRad) * dist;
      desiredLook = new THREE.Vector3(tx, 1.0, tz);
      desiredPos = new THREE.Vector3(tx, camY, tz + camZOff);
      this.camPos.lerp(desiredPos, Math.min(1, dt * 7));
      this.camLook.lerp(desiredLook, Math.min(1, dt * 9));
    }

    // Clamp interior cameras strictly inside walls & below 3.4m ceiling (<= 3.05m)
    if (!isArena) {
      this.camPos.x = THREE.MathUtils.clamp(this.camPos.x, -7.05, 7.05);
      this.camPos.y = THREE.MathUtils.clamp(this.camPos.y, 0.72, 3.05);
      this.camPos.z = THREE.MathUtils.clamp(this.camPos.z, -5.05, 5.05);
    }

    const outPos = this.camPos.clone();
    if (this.shakeTimer > 0) {
      outPos.x += (Math.random() - 0.5) * this.shakeStrength;
      outPos.y += (Math.random() - 0.5) * this.shakeStrength;
    }
    this.camera.position.copy(outPos);
    this.camera.lookAt(this.camLook);
  }

  private spawnPopup(worldPos: THREE.Vector3, text: string, color: string, scale = 1): void {
    const p = worldPos.clone();
    p.y += 2.0;
    p.project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.cb.onPopup({
      id: this.popupSeq++,
      screenX: (p.x * 0.5 + 0.5) * w,
      screenY: (-p.y * 0.5 + 0.5) * h,
      text,
      color,
      scale
    });
  }

  private emitBubble(slot: 1 | 2, text: string): void {
    const c = slot === 1 ? this.p1 : this.p2;
    const p = c.position.clone();
    p.y += 2.2;
    p.project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.cb.onBubble({
      slot,
      screenX: (p.x * 0.5 + 0.5) * w,
      screenY: (-p.y * 0.5 + 0.5) * h,
      text
    });
    this.sfx.playTauntPop();
    this.broadcastEvent({ kind: 'bubble', slot, text });
  }

  private broadcastState(): void {
    const pack = (c: HumanCharacter): NetCharState => ({
      x: Number(c.position.x.toFixed(2)),
      y: Number(c.y.toFixed(2)),
      z: Number(c.position.z.toFixed(2)),
      vx: Number(c.velocity.x.toFixed(2)),
      vz: Number(c.velocity.z.toFixed(2)),
      facing: Number(c.facing.toFixed(2)),
      hp: Math.ceil(c.hp),
      maxHp: c.maxHp,
      armor: Math.ceil(c.armor),
      maxArmor: c.maxArmor,
      isCharging: c.isCharging,
      chargeRatio: Number(c.chargeRatio.toFixed(2)),
      dashing: c.dashTimer > 0,
      kicking: c.kickTimer > 0,
      hitFlash: Number(c.hitFlashTimer.toFixed(2)),
      heldPropId: c.heldPropId,
      weapon: c.equippedWeapon
    });
    this.net.sendState({
      phase: this.phase,
      countdownText: this.phase === 'countdown' ? String(Math.max(1, Math.ceil(this.countdownTimer))) : '',
      bannerTitle: this.bannerTitle,
      bannerSub: this.bannerSub,
      winnerSlot: this.winnerSlot,
      p1: pack(this.p1),
      p2: pack(this.p2),
      props: this.propMgr.serializeProps()
    });
  }

  private broadcastEvent(ev: NetGameEvent): void {
    if (this.mode === 'host') this.net.sendEvent(ev);
  }

  private updateGuest(dt: number): void {
    const basis = this.computeCameraBasis();
    const inp = this.controls.sampleInput(
      dt,
      this.cameraMode,
      this.p2.position,
      this.p1.position,
      this.p1.hp > 0,
      this.p2.heldPropId !== null,
      this.p2.equippedWeapon,
      basis.fx,
      basis.fz,
      basis.rx,
      basis.rz
    );
    this.netAccum += dt;
    if (inp.grabPressed || inp.kickPressed || inp.dashPressed || inp.jumpPressed || inp.firePressed || this.netAccum >= 0.035) {
      this.netAccum = 0;
      this.net.sendInput({
        moveX: inp.moveX,
        moveZ: inp.moveZ,
        aimDirX: inp.aimDirX,
        aimDirZ: inp.aimDirZ,
        chargeHeld: inp.chargeHeld,
        firePressed: inp.firePressed,
        grabPressed: inp.grabPressed,
        kickPressed: inp.kickPressed,
        dashPressed: inp.dashPressed,
        jumpPressed: inp.jumpPressed
      });
    }
    const b = Math.min(1, dt * 18);
    this.p1.position.lerp(this.p1.netTargetPos, b);
    this.p1.y = THREE.MathUtils.lerp(this.p1.y, this.p1.netTargetY, b);
    this.p1.facing = this.p1.netTargetFacing;
    this.p2.position.lerp(this.p2.netTargetPos, b);
    this.p2.y = THREE.MathUtils.lerp(this.p2.y, this.p2.netTargetY, b);
    this.p2.facing = this.p2.netTargetFacing;
    this.p1.updateVisuals(dt, this.elapsed);
    this.p2.updateVisuals(dt, this.elapsed);
  }

  private applyGuestState(st: import('./types').NetWorldState): void {
    this.phase = st.phase;
    this.bannerTitle = st.bannerTitle;
    this.bannerSub = st.bannerSub;
    this.winnerSlot = st.winnerSlot;
    if (st.countdownText) this.countdownTimer = Number(st.countdownText);
    if (st.phase === 'match_end') this.controls.syncTouchVisibility(false);

    const applyC = (c: HumanCharacter, nc: NetCharState) => {
      c.netTargetPos.set(nc.x, 0, nc.z);
      c.netTargetY = nc.y;
      c.netTargetFacing = nc.facing;
      c.velocity.set(nc.vx, 0, nc.vz);
      c.hp = nc.hp;
      c.maxHp = nc.maxHp;
      c.armor = nc.armor;
      c.maxArmor = nc.maxArmor;
      c.heldPropId = nc.heldPropId;
      c.isCharging = nc.isCharging;
      c.chargeRatio = nc.chargeRatio;
      if (nc.hitFlash > 0.14) c.hitFlashTimer = nc.hitFlash;
    };
    applyC(this.p1, st.p1);
    applyC(this.p2, st.p2);
    this.propMgr.applyNetworkState(st.props, [this.p1, this.p2], 0.05);
  }

  private applyGuestEvent(ev: NetGameEvent): void {
    if (ev.kind === 'sfx' && ev.sfx === 'pickup') this.sfx.playPickup();
    else if (ev.kind === 'impact') {
      this.sfx.playHpHit(ev.heavy);
      this.particles.emitBurst(new THREE.Vector3(ev.x, ev.y, ev.z), ev.color, 10, 6);
    } else if (ev.kind === 'popup') {
      this.spawnPopup(new THREE.Vector3(ev.x, ev.y - 2, ev.z), ev.text, ev.color, ev.scale);
    } else if (ev.kind === 'bubble') {
      this.emitBubble(ev.slot, ev.text);
    }
  }

  private emitHud(): void {
    const local = this.mode === 'guest' ? this.p2 : this.p1;
    const tier = ROOM_TIERS[this.currentRoomNum - 1];
    const strLv =
      this.mode === 'tower' || this.mode === 'quick'
        ? this.saveMgr.getPlayerStrengthLevel(this.currentRoomNum)
        : 4;
    const held = this.propMgr.getPropById(local.heldPropId);
    const inspect = local.heldPropId === null && this.phase === 'playing'
      ? this.propMgr.inspectNearest(local.position, strLv)
      : null;

    const nearDoor = Boolean(
      this.doorUnlocked &&
        this.room &&
        local.position.distanceTo(this.room.doorPos) < 2.6
    );

    this.cb.onHud({
      phase: this.phase,
      mode: this.mode,
      roomNumber: this.currentRoomNum,
      totalRooms: 7,
      roomTitle: tier.roomTitle,
      tierName: tier.tierName,
      cameraMode: this.cameraMode,
      p1Name: this.p1Name,
      p2Name: this.p2Name,
      p1Hp: this.p1.hp,
      p1MaxHp: this.p1.maxHp,
      p1Armor: this.p1.armor,
      p1MaxArmor: this.p1.maxArmor,
      p2Hp: this.p2.hp,
      p2MaxHp: this.p2.maxHp,
      p2Armor: this.p2.armor,
      p2MaxArmor: this.p2.maxArmor,
      strengthLevel: strLv,
      kizil: this.saveMgr.data.kizil,
      equippedWeapon: this.p1.equippedWeapon,
      medkitsLeft: this.saveMgr.data.medkitsAvailable,
      heldPropName: held ? held.spec.name : null,
      heldPropHp: held ? Math.ceil(held.hp) : 0,
      heldPropMaxHp: held ? held.maxHp : 0,
      heldPropDamage: held ? held.spec.damage : 0,
      chargeRatio: local.chargeRatio,
      inspectProp: inspect,
      doorUnlocked: this.doorUnlocked,
      nearDoor,
      aiAnalysisBanner: this.aiBanner,
      countdownText: this.phase === 'countdown' ? String(Math.max(1, Math.ceil(this.countdownTimer))) : '',
      bannerTitle: this.phase === 'playing' && this.bannerTimer <= 0 ? '' : this.bannerTitle,
      bannerSub: this.phase === 'playing' && this.bannerTimer <= 0 ? '' : this.bannerSub,
      pingMs: this.net.pingMs,
      winnerSlot: this.winnerSlot,
      scoreboard: { ...this.scoreboard }
    });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.room?.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
