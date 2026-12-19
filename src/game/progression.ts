import {
  CharacterCustomization,
  CharacterUpgrades,
  CombatMemory,
  GenderRole,
  PlayerSaveData,
  RentalDuration,
  RoomTierSpec,
  ShopItemId,
  WeaponKind
} from './types';
import { getShopItem } from './shop';

export interface PermanentUpgradeDef {
  key: keyof CharacterUpgrades;
  title: string;
  desc: string;
  cost: number;
  maxLevel: number;
}

export const PERMANENT_UPGRADES: PermanentUpgradeDef[] = [
  {
    key: 'armor',
    title: '🛡️ +10 Zırh',
    desc: 'Başlangıç zırhını kalıcı olarak +10 artırır.',
    cost: 50,
    maxLevel: 10
  },
  {
    key: 'hp',
    title: '❤️ +20 Can',
    desc: 'Maksimum canı +20 artırır (200 cana çıkmak 500 Altın).',
    cost: 100,
    maxLevel: 5
  },
  {
    key: 'power',
    title: '💥 +%6 Güç (Hasar)',
    desc: 'Tüm fırlatma ve yakın dövüş hasarını kalıcı artırır.',
    cost: 60,
    maxLevel: 10
  }
];

export const ROOM_TIERS: RoomTierSpec[] = [
  {
    roomNumber: 1,
    roomTitle: 'Açık Ofis',
    tierName: '1. KAT',
    enemyName: 'İspiyoncu Meslektaş',
    enemyHp: 90,
    enemyArmor: 20,
    armorRewardOnClear: 10,
    kizilReward: 7,
    naturalStrengthLevel: 1,
    aiSpeedMult: 0.68,
    aiDodgeChance: 0.08,
    aiCatchChance: 0.02,
    aiAccuracy: 0.55,
    aiReactionCd: 0.65,
    aiMeleeChance: 0.14,
    aiThrowLead: 0.15
  },
  {
    roomNumber: 2,
    roomTitle: 'Takım Odası',
    tierName: '2. KAT',
    enemyName: 'Takım Lideri',
    enemyHp: 110,
    enemyArmor: 35,
    armorRewardOnClear: 20,
    kizilReward: 8,
    naturalStrengthLevel: 2,
    aiSpeedMult: 0.76,
    aiDodgeChance: 0.16,
    aiCatchChance: 0.06,
    aiAccuracy: 0.64,
    aiReactionCd: 0.5,
    aiMeleeChance: 0.22,
    aiThrowLead: 0.3
  },
  {
    roomNumber: 3,
    roomTitle: 'Şef Odası',
    tierName: '3. KAT',
    enemyName: 'Şef',
    enemyHp: 135,
    enemyArmor: 55,
    armorRewardOnClear: 30,
    kizilReward: 9,
    naturalStrengthLevel: 2,
    aiSpeedMult: 0.84,
    aiDodgeChance: 0.25,
    aiCatchChance: 0.12,
    aiAccuracy: 0.72,
    aiReactionCd: 0.4,
    aiMeleeChance: 0.3,
    aiThrowLead: 0.45
  },
  {
    roomNumber: 4,
    roomTitle: 'Departman',
    tierName: '4. KAT',
    enemyName: 'Departman Müdürü',
    enemyHp: 165,
    enemyArmor: 80,
    armorRewardOnClear: 40,
    kizilReward: 10,
    naturalStrengthLevel: 3,
    aiSpeedMult: 0.91,
    aiDodgeChance: 0.36,
    aiCatchChance: 0.18,
    aiAccuracy: 0.78,
    aiReactionCd: 0.32,
    aiMeleeChance: 0.38,
    aiThrowLead: 0.6
  },
  {
    roomNumber: 5,
    roomTitle: 'Yönetici Süiti',
    tierName: '5. KAT',
    enemyName: 'Müdür Yardımcısı',
    enemyHp: 200,
    enemyArmor: 110,
    armorRewardOnClear: 50,
    kizilReward: 11,
    naturalStrengthLevel: 4,
    aiSpeedMult: 0.97,
    aiDodgeChance: 0.46,
    aiCatchChance: 0.24,
    aiAccuracy: 0.83,
    aiReactionCd: 0.25,
    aiMeleeChance: 0.46,
    aiThrowLead: 0.72
  },
  {
    roomNumber: 6,
    roomTitle: 'Genel Müdürlük',
    tierName: '6. KAT',
    enemyName: 'Genel Müdür',
    enemyHp: 245,
    enemyArmor: 150,
    armorRewardOnClear: 60,
    kizilReward: 13,
    naturalStrengthLevel: 4,
    aiSpeedMult: 1.04,
    aiDodgeChance: 0.56,
    aiCatchChance: 0.32,
    aiAccuracy: 0.88,
    aiReactionCd: 0.18,
    aiMeleeChance: 0.56,
    aiThrowLead: 0.84
  },
  {
    roomNumber: 7,
    roomTitle: 'Yönetim Kurulu',
    tierName: 'SON BOSS',
    enemyName: 'Büyük Patron',
    enemyHp: 320,
    enemyArmor: 240,
    armorRewardOnClear: 70,
    kizilReward: 60,
    naturalStrengthLevel: 4,
    aiSpeedMult: 1.1,
    aiDodgeChance: 0.68,
    aiCatchChance: 0.42,
    aiAccuracy: 0.92,
    aiReactionCd: 0.12,
    aiMeleeChance: 0.68,
    aiThrowLead: 0.92
  }
];

const SAVE_KEY = 'ev_kavgasi_pro_v1';

const DEFAULT_MEMORY: CombatMemory = {
  heavyThrows: 0,
  lightThrows: 0,
  kicksUsed: 0,
  gunShots: 0,
  leftStrafeTime: 0,
  rightStrafeTime: 0,
  lastRoomCleared: 0,
  playerWinsCount: 0,
  playerLossesCount: 0
};

function createDefaultSave(): PlayerSaveData {
  return {
    name: 'Çalışan',
    gender: 'male',
    kizil: 45,
    bestRoom: 1,
    totalWins: 0,
    totalMatches: 0,
    equippedWeapon: 'none',
    medkitsAvailable: 0,
    activeRentals: [],
    memory: { ...DEFAULT_MEMORY },
    customization: { outfitStyle: 'classic', accessory: 'none', aura: 'cyan' },
    upgrades: { armor: 0, hp: 0, power: 0 },
    seenIntro: false
  };
}

export class SaveManager {
  public data: PlayerSaveData;

  constructor() {
    this.data = this.load();
    this.pruneExpiredRentals();
  }

  private load(): PlayerSaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<PlayerSaveData> & {
        upgrades?: Partial<CharacterUpgrades> & { strength?: number; speed?: number };
      };
      const rawUpg: Partial<CharacterUpgrades> & { strength?: number; speed?: number } = parsed.upgrades || {};
      const safeUpgrades: CharacterUpgrades = {
        armor: typeof rawUpg.armor === 'number' ? Math.max(0, Math.min(10, Math.floor(rawUpg.armor))) : 0,
        hp: typeof rawUpg.hp === 'number' ? Math.max(0, Math.min(5, Math.floor(rawUpg.hp))) : 0,
        power: typeof rawUpg.power === 'number' ? Math.max(0, Math.min(10, Math.floor(rawUpg.power))) : 0
      };
      return {
        ...createDefaultSave(),
        ...parsed,
        memory: { ...DEFAULT_MEMORY, ...(parsed.memory || {}) },
        customization: { ...createDefaultSave().customization, ...(parsed.customization || {}) },
        upgrades: safeUpgrades,
        activeRentals: Array.isArray(parsed.activeRentals) ? parsed.activeRentals : []
      };
    } catch {
      return createDefaultSave();
    }
  }

  public save(): void {
    this.pruneExpiredRentals();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore storage quota errors
    }
  }

  public pruneExpiredRentals(): void {
    const now = Date.now();
    this.data.activeRentals = this.data.activeRentals.filter((r) => r.expiresAt > now);
    if (this.data.equippedWeapon === 'pan' && !this.isItemActive('iron_pan')) {
      this.data.equippedWeapon = 'none';
    }
    if (this.data.equippedWeapon === 'pistol' && !this.isItemActive('pistol_9mm')) {
      this.data.equippedWeapon = 'none';
    }
    if (this.data.equippedWeapon === 'gold_pistol' && !this.isItemActive('gold_pistol')) {
      this.data.equippedWeapon = 'none';
    }
  }

  public isItemActive(id: ShopItemId): boolean {
    if (id === 'medkit') return this.data.medkitsAvailable > 0;
    const now = Date.now();
    return this.data.activeRentals.some((r) => r.itemId === id && r.expiresAt > now);
  }

  public getRemainingLabel(id: ShopItemId): string {
    if (id === 'medkit') {
      return this.data.medkitsAvailable > 0 ? `${this.data.medkitsAvailable} Adet Hazır` : '';
    }
    const now = Date.now();
    const found = this.data.activeRentals.find((r) => r.itemId === id && r.expiresAt > now);
    if (!found) return '';
    const diffMs = found.expiresAt - now;
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    if (hours >= 24) {
      const days = Math.ceil(hours / 24);
      return `${days} Gün Kaldı`;
    }
    return `${Math.max(1, hours)} Saat Kaldı`;
  }

  public rentItem(id: ShopItemId, days: RentalDuration): { ok: boolean; msg: string } {
    const spec = getShopItem(id);
    if (!spec) return { ok: false, msg: 'Ürün bulunamadı.' };
    const price = spec.prices[days];
    if (this.data.kizil < price) {
      return { ok: false, msg: `Yetersiz Altın! (${price} Altın gerekli)` };
    }
    this.data.kizil -= price;

    if (id === 'medkit') {
      const count = days === 1 ? 1 : days === 3 ? 2 : days === 7 ? 4 : 10;
      this.data.medkitsAvailable += count;
      this.save();
      return { ok: true, msg: `+${count} İlk Yardım Kiti eklendi!` };
    }

    const addMs = days * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const existing = this.data.activeRentals.find((r) => r.itemId === id);
    if (existing) {
      existing.expiresAt = Math.max(existing.expiresAt, now) + addMs;
    } else {
      this.data.activeRentals.push({ itemId: id, expiresAt: now + addMs });
    }

    if (spec.weaponKind) {
      this.data.equippedWeapon = spec.weaponKind;
    }
    this.save();
    return { ok: true, msg: `${spec.name} (${days} Gün) kiralandı!` };
  }

  public getPlayerStrengthLevel(roomNumber: number): number {
    const tier = ROOM_TIERS[Math.min(ROOM_TIERS.length - 1, Math.max(0, roomNumber - 1))];
    const base = tier.naturalStrengthLevel;
    const perm = Math.floor(this.data.upgrades.power / 2);
    const bonus = this.isItemActive('power_gloves') ? 2 : 0;
    return Math.min(4, base + perm + bonus);
  }

  public getPlayerBaseMaxHp(): number {
    const perm = this.data.upgrades.hp * 20;
    return 100 + perm + (this.isItemActive('battle_jacket') ? 30 : 0);
  }

  public getPlayerStartingMaxArmor(): number {
    const perm = this.data.upgrades.armor * 10;
    return 50 + perm + (this.isItemActive('armor_vest') ? 35 : 0);
  }

  public getPlayerDamageMultiplier(): number {
    return 1 + this.data.upgrades.power * 0.06;
  }

  public getPlayerSpeedMultiplier(): number {
    return this.isItemActive('speed_shoes') ? 1.2 : 1.0;
  }

  public setCustomization(part: Partial<CharacterCustomization>): void {
    this.data.customization = { ...this.data.customization, ...part };
    this.save();
  }

  public upgradeStat(stat: keyof CharacterUpgrades): { ok: boolean; msg: string } {
    const def = PERMANENT_UPGRADES.find((d) => d.key === stat);
    if (!def) return { ok: false, msg: 'Gelişim bulunamadı.' };
    const lv = this.data.upgrades[stat];
    if (lv >= def.maxLevel) return { ok: false, msg: `Maksimum seviye (${def.maxLevel}/${def.maxLevel})!` };
    if (this.data.kizil < def.cost) {
      return { ok: false, msg: `Yetersiz Altın! (${def.cost} Altın gerekli)` };
    }
    this.data.kizil -= def.cost;
    this.data.upgrades[stat] = lv + 1;
    this.save();
    return { ok: true, msg: `${def.title} alındı! (Sv.${lv + 1}/${def.maxLevel})` };
  }

  public setGender(gender: GenderRole): void {
    this.data.gender = gender;
    this.save();
  }

  public equipWeapon(weapon: WeaponKind): void {
    this.data.equippedWeapon = weapon;
    this.save();
  }
}
