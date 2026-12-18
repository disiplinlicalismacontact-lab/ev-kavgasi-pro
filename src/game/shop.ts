import { ShopItemId, ShopItemSpec } from './types';

export const SHOP_ITEMS: ShopItemSpec[] = [
  {
    id: 'medkit',
    name: 'Acil İlk Yardım Kiti',
    category: 'Hayatta Kalma',
    description: 'Ana Can normalde ASLA yenilenmez! Maç içinde [H] ile anında +45 Ana Can basar.',
    prices: { 1: 8, 3: 14, 7: 25, 30: 55 }
  },
  {
    id: 'armor_vest',
    name: 'Ağır Çelik Zırh',
    category: 'Hayatta Kalma',
    description: 'Başlangıç Zırhını 50 yerine 85 yapar, zırh yenilenmesini hızlandırır.',
    prices: { 1: 12, 3: 28, 7: 55, 30: 140 }
  },
  {
    id: 'battle_jacket',
    name: 'Kavgacı Deri Ceket',
    category: 'Hayatta Kalma',
    description: 'Maksimum Ana Canını 100 yerine 130 seviyesine çıkarır.',
    prices: { 1: 14, 3: 32, 7: 65, 30: 165 }
  },
  {
    id: 'power_gloves',
    name: 'Demir Güç Eldiveni',
    category: 'Güçlendirme',
    description: 'Kaldırma gücüne +2 Seviye ekler! İlk odadan itibaren Sandalye ve Şkaf kaldır.',
    prices: { 1: 10, 3: 24, 7: 48, 30: 120 }
  },
  {
    id: 'speed_shoes',
    name: 'Hız Spor Ayakkabı',
    category: 'Güçlendirme',
    description: 'Hareket hızını %24 artırır, fırlatılan eşyalardan kaçmayı kolaylaştırır.',
    prices: { 1: 9, 3: 22, 7: 44, 30: 110 }
  },
  {
    id: 'iron_pan',
    name: 'Döküm Demir Tava',
    category: 'Silah',
    description: 'Yakın dövüşte tekme ve vuruş hasarını ikiye katlayan ağır tava.',
    weaponKind: 'pan',
    prices: { 1: 14, 3: 34, 7: 68, 30: 170 }
  },
  {
    id: 'pistol_9mm',
    name: '9mm Taktik Tabanca',
    category: 'Silah',
    description: 'Elin boşken direkt ateş et! Her mermi 18 hasar vurur ve zırhı deler.',
    weaponKind: 'pistol',
    prices: { 1: 22, 3: 52, 7: 98, 30: 240 }
  },
  {
    id: 'gold_pistol',
    name: 'Altın Şampiyon Tabanca',
    category: 'Silah',
    description: 'Boss katili! Yüksek hızlı 28 hasarlı altın mermiler ateşler.',
    weaponKind: 'gold_pistol',
    prices: { 1: 36, 3: 82, 7: 155, 30: 380 }
  }
];

export function getShopItem(id: ShopItemId): ShopItemSpec | undefined {
  return SHOP_ITEMS.find((x) => x.id === id);
}
