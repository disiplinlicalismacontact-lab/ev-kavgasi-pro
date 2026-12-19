export type CameraMode = 'arena' | 'third' | 'first';
export type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';
export type ShadowQuality = 'off' | 'low' | 'high';
export type FpsCap = 30 | 45 | 60;
export type FloorThemeKey = 'normal' | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type GenderRole = 'male' | 'female';
export type OutfitStyle = 'classic' | 'street' | 'royal' | 'cyber' | 'crimson';
export type AccessoryKind = 'none' | 'sunglasses' | 'crown' | 'cap' | 'cape';
export type AuraStyle = 'none' | 'cyan' | 'gold' | 'fire';
export type ShowcasePose = 'idle' | 'wave' | 'combat' | 'run';

export interface GraphicsSettings {
  preset: QualityPreset;
  shadows: ShadowQuality;
  fpsCap: FpsCap;
  resScale: number; // 50..200
}

export type TouchLayoutPreset = 'classic' | 'finger2' | 'finger3' | 'finger4';

export interface TouchWidgetPos {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
}

export interface TouchControlSettings {
  preset: TouchLayoutPreset;
  scale: number; // 0.7..1.4
  sensitivity: number; // 0.4..2.5
  positions: Record<string, TouchWidgetPos>;
}

export interface CharacterCustomization {
  outfitStyle: OutfitStyle;
  accessory: AccessoryKind;
  aura: AuraStyle;
}

export interface CharacterUpgrades {
  armor: number; // 0..10 (+10 Zırh each, 50 Altın)
  hp: number; // 0..5 (+20 Can each, 100 Altın, cap 200 HP)
  power: number; // 0..10 (+6% Hasar each, 60 Altın)
}
export type GameMode = 'tower' | 'quick' | 'host' | 'guest';
export type WeaponKind = 'none' | 'pan' | 'pistol' | 'gold_pistol';
export type RentalDuration = 1 | 3 | 7 | 30;

export type RoomTierName =
  | '1. KAT'
  | '2. KAT'
  | '3. KAT'
  | '4. KAT'
  | '5. KAT'
  | '6. KAT'
  | 'SON BOSS';

export interface RoomTierSpec {
  roomNumber: number; // 1..7
  roomTitle: string;
  tierName: RoomTierName;
  enemyName: string;
  enemyHp: number;
  enemyArmor: number;
  armorRewardOnClear: number; // +10, +20, ..., +70
  kizilReward: number; // 7, 8, 9, ...
  naturalStrengthLevel: number; // 1..4
  aiSpeedMult: number;
  aiDodgeChance: number;
  aiCatchChance: number;
  aiAccuracy: number; // 0..1
  aiReactionCd: number;
  aiMeleeChance: number;
  aiThrowLead: number;
}

export type PropKind =
  | 'terlik'
  | 'mug'
  | 'plate'
  | 'pillow'
  | 'book'
  | 'bottle'
  | 'plant'
  | 'lamp'
  | 'pan'
  | 'chair'
  | 'boombox'
  | 'tv'
  | 'shelf';

export interface PropSpec {
  kind: PropKind;
  name: string;
  weightLabel: 'Hafif' | 'Orta' | 'Ağır' | 'Çok Ağır';
  maxHp: number; // e.g., chair = 50, shelf = 110
  requiredStrength: 1 | 2 | 3 | 4;
  damage: number;
  knockback: number;
  radius: number;
  throwSpeedMin: number;
  throwSpeedMax: number;
  arcLift: number;
  bounciness: number;
  catchable: boolean;
  glbKey?: 'chair' | 'lamp' | 'sofa' | 'plant' | 'teacup' | 'vase';
}

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  label: string;
}

export type ShopItemId =
  | 'medkit'
  | 'armor_vest'
  | 'power_gloves'
  | 'speed_shoes'
  | 'battle_jacket'
  | 'iron_pan'
  | 'pistol_9mm'
  | 'gold_pistol';

export interface ShopItemSpec {
  id: ShopItemId;
  name: string;
  category: 'Hayatta Kalma' | 'Güçlendirme' | 'Silah';
  description: string;
  weaponKind?: WeaponKind;
  prices: Record<RentalDuration, number>;
}

export interface ActiveRental {
  itemId: ShopItemId;
  expiresAt: number;
}

export interface CombatMemory {
  heavyThrows: number;
  lightThrows: number;
  kicksUsed: number;
  gunShots: number;
  leftStrafeTime: number;
  rightStrafeTime: number;
  lastRoomCleared: number;
  playerWinsCount: number;
  playerLossesCount: number;
}

export interface PlayerSaveData {
  name: string;
  gender: GenderRole;
  kizil: number;
  bestRoom: number;
  totalWins: number;
  totalMatches: number;
  equippedWeapon: WeaponKind;
  medkitsAvailable: number;
  activeRentals: ActiveRental[];
  memory: CombatMemory;
  customization: CharacterCustomization;
  upgrades: CharacterUpgrades;
  seenIntro: boolean;
}

export interface InputState {
  moveX: number; // world-space move X (already transformed by camera yaw for local player)
  moveZ: number;
  aimDirX: number;
  aimDirZ: number;
  aimPitch: number;
  chargeHeld: boolean;
  firePressed: boolean;
  grabPressed: boolean;
  kickPressed: boolean;
  dashPressed: boolean;
  jumpPressed: boolean;
  healPressed: boolean;
  tauntPressed: boolean;
}

export interface PropInspectInfo {
  name: string;
  hp: number;
  maxHp: number;
  requiredStrength: number;
  locked: boolean;
  damage: number;
}

export type MatchPhase =
  | 'splash'
  | 'intro'
  | 'menu'
  | 'countdown'
  | 'playing'
  | 'door_open'
  | 'room_clear_end'
  | 'match_end';

export interface MatchScoreboard {
  p1Damage: number;
  p2Damage: number;
  p1Hits: number;
  p2Hits: number;
  propsBroken: number;
  maxSingleHit: number;
  kizilEarned: number;
}

export interface HudState {
  phase: MatchPhase;
  mode: GameMode;
  roomNumber: number;
  totalRooms: number;
  roomTitle: string;
  tierName: string;
  cameraMode: CameraMode;
  p1Name: string;
  p2Name: string;
  p1Hp: number;
  p1MaxHp: number;
  p1Armor: number;
  p1MaxArmor: number;
  p2Hp: number;
  p2MaxHp: number;
  p2Armor: number;
  p2MaxArmor: number;
  strengthLevel: number;
  kizil: number;
  equippedWeapon: WeaponKind;
  medkitsLeft: number;
  heldPropName: string | null;
  heldPropHp: number;
  heldPropMaxHp: number;
  heldPropDamage: number;
  chargeRatio: number;
  inspectProp: PropInspectInfo | null;
  doorUnlocked: boolean;
  nearDoor: boolean;
  aiAnalysisBanner: string;
  countdownText: string;
  bannerTitle: string;
  bannerSub: string;
  pingMs: number;
  winnerSlot: 1 | 2 | null;
  scoreboard: MatchScoreboard;
}

export interface PopupEvent {
  id: number;
  screenX: number;
  screenY: number;
  text: string;
  color: string;
  scale: number;
}

export interface SpeechBubbleEvent {
  slot: 1 | 2;
  screenX: number;
  screenY: number;
  text: string;
}

// Multiplayer network payloads (port 3002)
export interface NetPlayerInput {
  moveX: number;
  moveZ: number;
  aimDirX: number;
  aimDirZ: number;
  chargeHeld: boolean;
  firePressed: boolean;
  grabPressed: boolean;
  kickPressed: boolean;
  dashPressed: boolean;
  jumpPressed: boolean;
}

export interface NetCharState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  isCharging: boolean;
  chargeRatio: number;
  dashing: boolean;
  kicking: boolean;
  hitFlash: number;
  heldPropId: number | null;
  weapon: WeaponKind;
}

export interface NetPropState {
  id: number;
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  hp: number;
  state: 'ground' | 'held' | 'thrown';
  ownerSlot: 0 | 1 | 2;
}

export interface NetWorldState {
  phase: MatchPhase;
  countdownText: string;
  bannerTitle: string;
  bannerSub: string;
  winnerSlot: 1 | 2 | null;
  p1: NetCharState;
  p2: NetCharState;
  props: NetPropState[];
}

export type NetGameEvent =
  | { kind: 'sfx'; sfx: string }
  | { kind: 'popup'; x: number; y: number; z: number; text: string; color: string; scale: number }
  | { kind: 'impact'; x: number; y: number; z: number; color: string; heavy: boolean }
  | { kind: 'bubble'; slot: 1 | 2; text: string };
