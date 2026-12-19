import { RentalDuration, ShopItemId, ShopItemSpec } from './types';

const STANDARD_RENTAL_PRICES: Record<RentalDuration, number> = {
  1: 40,
  3: 100,
  7: 200,
  30: 650
};

export const SHOP_ITEMS: ShopItemSpec[] = [
  {
    id: 'medkit',
    name: 'Acil İlk Yardım Kiti',
    category: 'Hayatta Kalma',
    description: 'Ana Can normalde yenilenmez! Bota karşı [H] ile +45 Can basar. (Online 1v1 kapalı)',
    prices: { ...STANDARD_RENTAL_PRICES }
  },
  {
    id: 'armor_vest',
    name: 'Çelik Zırh Yeleği',
    category: 'Hayatta Kalma',
    description: 'Kiralık: başlangıç zırhına +35 ekler, zırh doluşunu hızlandırır. Süre bitince biter.',
    prices: { ...STANDARD_RENTAL_PRICES }
  },
  {
    id: 'battle_jacket',
    name: 'Yönetici Ceketi (+30 Can)',
    category: 'Hayatta Kalma',
    description: 'Kiralık: maksimum Ana Canı +30 artırır. Online 1v1 maçlarda kapalıdır.',
    prices: { ...STANDARD_RENTAL_PRICES }
  },
  {
    id: 'power_gloves',
    name: 'Kaldırma Eldiveni',
    category: 'Güçlendirme',
    description: 'Kiralık: kaldırma gücüne +2 Seviye ekler! Arşiv dolabını erken kaldır.',
    prices: { ...STANDARD_RENTAL_PRICES }
  },
  {
    id: 'speed_shoes',
    name: 'Ofis Koşu Ayakkabısı',
    category: 'Güçlendirme',
    description: 'Kiralık: hareket hızını %20 artırır. Sadece bota karşı çalışır.',
    prices: { ...STANDARD_RENTAL_PRICES }
  },
  {
    id: 'iron_pan',
    name: 'Ağır Sunum Tepsisi',
    category: 'Silah',
    description: 'Kiralık: yakın dövüşte tekme ve darbe hasarını ikiye katlar. Süre bitince biter.',
    weaponKind: 'pan',
    prices: { ...STANDARD_RENTAL_PRICES }
  },
  {
    id: 'pistol_9mm',
    name: '9mm Taktik Tabanca',
    category: 'Silah',
    description: 'Kiralık: elin boşken ateş et! 18 hasar vurur. Online 1v1 maçlarda kapalıdır.',
    weaponKind: 'pistol',
    prices: { ...STANDARD_RENTAL_PRICES }
  },
  {
    id: 'gold_pistol',
    name: 'Altın Patron Tabancası',
    category: 'Silah',
    description: 'Kiralık: yüksek hızlı 28 hasarlı mermiler. Süre bitince etkisi sona erer.',
    weaponKind: 'gold_pistol',
    prices: { ...STANDARD_RENTAL_PRICES }
  }
];

export function getShopItem(id: ShopItemId): ShopItemSpec | undefined {
  return SHOP_ITEMS.find((x) => x.id === id);
}
