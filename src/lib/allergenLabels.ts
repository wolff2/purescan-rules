import { getCanonicalAllergyIds } from '@/lib/allergyMatch';

const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u',
};

export function normalizeAllergenText(value: string): string {
  return String(value || '')
    .replace(/^[a-z]{2}:/i, '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (char) => TURKISH_CHAR_MAP[char] || char)
    .replace(/[_/-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const ALLERGEN_KEY_BY_ID: Record<string, string> = {
  gluten: 'allergenGluten',
  dairy: 'allergenDairy',
  milk: 'allergenMilk',
  eggs: 'allergenEggs',
  peanuts: 'allergenPeanuts',
  tree_nuts: 'allergenTreeNuts',
  soy: 'allergenSoy',
  fish: 'allergenFish',
  shellfish: 'allergenShellfish',
  sesame: 'allergenSesame',
  mustard: 'allergenMustard',
  celery: 'allergenCelery',
  lupin: 'allergenLupin',
  sulfites: 'allergenSulfites',
  vegan: 'allergenVegan',
  vegetarian: 'allergenVegetarian',
  sugar: 'allergenSugar',
};

const ALLERGEN_ALIASES: Record<string, string[]> = {
  gluten: ['gluten', 'wheat', 'bugday', 'buğday', 'flour'],
  dairy: ['dairy', 'milk dairy', 'sut urunu', 'sut urunleri', 'lactose', 'laktoz', 'casein', 'whey', 'sutu', 'sutun', 'speisequark', 'quark', 'butterreinfett', 'butterfett'],
  milk: ['milk', 'sut', 'süt'],
  eggs: ['eggs', 'egg', 'yumurta', 'yumurtasi', 'yumurtali', 'eiklar', 'eigelb', 'eiweiss', 'eipulver', 'vollei'],
  peanuts: ['peanuts', 'peanut', 'yer fistigi', 'yerfistigi'],
  tree_nuts: ['tree nuts', 'tree nut', 'nuts', 'nut', 'kuruyemis', 'findik', 'fındık', 'badem', 'almond', 'hazelnut', 'hazlenuts', 'hazlenut', 'hazelnuts', 'walnut', 'cashew', 'pistachio', 'findikli', 'antepfistigi', 'antep fistigi', 'antepfistigi icerebilir'],
  soy: ['soy', 'soya', 'soybean', 'sojasossenpulver', 'sojasosenpulver', 'sojasoßenpulver', 'sojamehl', 'sojaprotein', 'sojaproteinen', 'sojaproteine', 'sojaproteïnen'],
  fish: ['fish', 'balik', 'balık'],
  shellfish: ['shellfish', 'seafood', 'karides', 'yengec', 'yengeç', 'shrimp', 'crab', 'lobster', 'midye'],
  sesame: ['sesame', 'susam', 'tahini', 'tahin'],
  mustard: ['mustard', 'hardal'],
  celery: ['celery', 'kereviz'],
  lupin: ['lupin', 'lupine', 'aci bakla'],
  sulfites: ['sulfites', 'sulfite', 'sulfit', 'sulfitler', 'sulphite'],
  vegan: ['vegan', 'not vegan'],
  vegetarian: ['vegetarian', 'vejetaryen', 'not vegetarian'],
  sugar: ['sugar', 'seker', 'şeker', 'syrups'],
};

export function canonicalizeAllergen(raw: string): string | null {
  const normalized = normalizeAllergenText(raw);
  if (!normalized) return null;

  const asId = normalized.replace(/ /g, '_');
  if (asId === 'milk' || asId === 'sut') return 'dairy';
  if (ALLERGEN_KEY_BY_ID[asId]) return asId;

  if (normalized === 'seafood') return 'shellfish';
  if (normalized === 'milk dairy') return 'dairy';

  const tokens = normalized.split(' ');
  for (const [id, aliases] of Object.entries(ALLERGEN_ALIASES)) {
    if (aliases.some((alias) => {
      const n = normalizeAllergenText(alias);
      return normalized === n || (n.includes(' ') ? normalized.includes(n) : tokens.includes(n));
    })) {
      return id === 'milk' ? 'dairy' : id;
    }
  }

  // OFF'un "en:soybeans", "en:crustaceans", "fr:lait" gibi etiketleri: çok dilli eşleştirme.
  const fallback = getCanonicalAllergyIds(raw).find((id) => !['vegan', 'vegetarian', 'sugar'].includes(id));
  return fallback || null;
}

export function localizeAllergen(
  raw: string,
  t: (key: string) => string,
): string {
  const id = canonicalizeAllergen(raw);
  if (id) {
    const key = ALLERGEN_KEY_BY_ID[id];
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }

  return String(raw || '')
    .replace(/^[a-z]{2}:/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function looksLikeTurkishText(text: string): boolean {
  return /[çğıöşüİĞÜŞÖÇ]/.test(text || '') ||
    /\b(süt|şeker|yağ|un |içindekiler|katkı|emülgatör|koruyucu|aroma|glikoz|palm yağı)\b/i.test(text || '');
}

export function cacheMatchesAppLanguage(
  appLanguage: string,
  ingredients: string,
  storedLanguage?: string | null,
): boolean {
  if (storedLanguage) return storedLanguage === appLanguage;
  const turkish = looksLikeTurkishText(ingredients || '');
  if (appLanguage === 'tr') return turkish || !ingredients;
  if (turkish) return false;
  return true;
}
