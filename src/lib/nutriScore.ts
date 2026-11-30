// Nutri-Score tahmini — Santé publique France'ın yayımladığı (2017) resmi
// algoritmanın "genel gıdalar" ve "içecekler" tabloları. Yalnızca ürünün
// Nutri-Score'u verilmemişse ve 100 g/ml başına enerji, şeker, doymuş yağ ve
// tuz/sodyum değerleri varsa kullanılır. Meyve-sebze oranı ve lif çoğu üründe
// bilinmediği için 0 kabul edilir (sonuç olası en iyi değil, ihtiyatlı tarafta
// kalır). Uygulamada her zaman "tahmini" olarak gösterilir.

type Nutriments = Record<string, unknown> | null | undefined;

function num(value: unknown): number | null {
  const n = typeof value === 'string' ? parseFloat(value.replace(',', '.')) : typeof value === 'number' ? value : NaN;
  return Number.isFinite(n) ? n : null;
}

/** value, eşiklerden kaçını AŞIYORSA o kadar puan (eşikler artan sırada). */
function points(value: number, thresholds: number[]): number {
  let p = 0;
  for (const t of thresholds) if (value > t) p += 1;
  return p;
}

const FOOD = {
  energyKj: [335, 670, 1005, 1340, 1675, 2010, 2345, 2680, 3015, 3350],
  sugars: [4.5, 9, 13.5, 18, 22.5, 27, 31, 36, 40, 45],
  satFat: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  sodiumMg: [90, 180, 270, 360, 450, 540, 630, 720, 810, 900],
  fiber: [0.9, 1.9, 2.8, 3.7, 4.7],
  protein: [1.6, 3.2, 4.8, 6.4, 8.0],
};

const BEVERAGE = {
  energyKj: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270],
  sugars: [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5, 12, 13.5],
};

export type NutriScoreEstimate = { grade: 'a' | 'b' | 'c' | 'd' | 'e'; points: number };

export function isBeverage(categoriesTags: unknown): boolean {
  if (!Array.isArray(categoriesTags)) return false;
  const tags = categoriesTags.map((t) => String(t).toLowerCase());
  if (!tags.includes('en:beverages')) return false;
  // Süt, bitkisel süt ve sade su ayrı kurallara tabidir; tahmin yapılmaz.
  return !tags.some((t) => t === 'en:milks' || t === 'en:plant-based-milks' || t === 'en:waters');
}

export function isWater(categoriesTags: unknown): boolean {
  return Array.isArray(categoriesTags) && categoriesTags.map((t) => String(t).toLowerCase()).includes('en:waters');
}

// Olduğu gibi yenmeyen, az miktarda kullanılan ürünler: Nutri-Score bunlara
// uygulanmaz (AB 1169/2011 Ek V besin beyanı muafiyetleri: kabartma tozu, maya,
// baharat, tuz, katkı maddeleri, jelatin, masa tatlandırıcıları, çay/kahve vb.).
const NUTRISCORE_EXEMPT_TAGS = new Set([
  'en:baking-powders', 'en:leavening-agents', 'en:raising-agents', 'en:yeasts', 'en:baker-s-yeasts', 'en:dried-yeasts',
  'en:baking-soda', 'en:sodium-bicarbonate', 'en:spices', 'en:herbs', 'en:dried-herbs', 'en:condiments-spices',
  'en:salts', 'en:table-salts', 'en:sea-salts', 'en:food-additives', 'en:gelling-agents', 'en:gelatins',
  'en:table-top-sweeteners', 'en:dietary-supplements', 'en:food-supplements', 'en:vinegars',
  'en:teas', 'en:herbal-teas', 'en:tea-bags', 'en:coffees', 'en:coffee-beans', 'en:ground-coffees', 'en:chewing-gum',
  'en:vanillin', 'en:vanilla-extracts', 'en:flavourings',
]);
const NUTRISCORE_EXEMPT_NAME_RE = new RegExp(
  '(^|[^a-z])(kabartma tozu|baking powder|baking soda|levure chimique|levure patissiere|backpulver|bakpoeder|'
  + 'lievito per dolci|levadura quimica|kuru maya|instant maya|yas maya|dry yeast|instant yeast|vanilin|vanillin|'
  + 'jelatin|gelatin|karbonat|sodyum bikarbonat|baharat|tarcin|karabiber|kimyon)([^a-z]|$)',
);

function foldName(value: string): string {
  return String(value || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Bebek maması / devam sütü: bileşimi yasal olarak belirlenir (AB 2016/127). Nutri-Score uygulanmaz;
// içindeki kalsiyum fosfat, potasyum sitrat gibi mineral tuzları zorunlu besin öğesidir, katkı uyarısı değil.
const INFANT_FORMULA_RE = /(^|[^a-z])(baby milks?|infant formulas?|infant milks?|follow on milks?|follow on formulas?|growing up milks?|baby formulas?|bebek mamasi|bebek sutu|devam sutu|cocuk devam sutu|lait infantile|lait (1er|2eme|3eme) age|sauglingsnahrung|sauglingsmilch|anfangsmilch|folgemilch|leche infantil|leche de (inicio|continuacion)|latte per lattanti|latte di proseguimento|zuigelingenvoeding|opvolgmelk|aptamil|bebelac|similac|milupa|cow gate|hipp combiotic)([^a-z]|$)/;

/** Bebek maması / devam sütü mü? (ürün adı ve/veya kategori etiketleri birleşik metni) */
export function isInfantFormulaText(text?: string | null): boolean {
  const folded = foldName(String(text || '')).replace(/[-_:&]+/g, ' ');
  return INFANT_FORMULA_RE.test(folded);
}

export function isInfantFormula(categoriesTags?: unknown, productName?: string | null): boolean {
  const tags = Array.isArray(categoriesTags) ? categoriesTags.map((t) => String(t)) : [];
  return isInfantFormulaText([productName || '', ...tags].join(' '));
}

/** Nutri-Score bu ürün türüne uygulanmaz mı? (kategori etiketi veya ürün adıyla) */
export function isNutriScoreExempt(categoriesTags?: unknown, productName?: string | null): boolean {
  if (isInfantFormula(categoriesTags, productName)) return true;
  const tags = Array.isArray(categoriesTags) ? categoriesTags.map((t) => String(t).toLowerCase()) : [];
  if (tags.some((t) => NUTRISCORE_EXEMPT_TAGS.has(t))) return true;
  return !!productName && NUTRISCORE_EXEMPT_NAME_RE.test(foldName(productName));
}

/** Gerekli besin değerleri yoksa veya ürün türü desteklenmiyorsa null. */
export function estimateNutriScore(nutriments: Nutriments, categoriesTags?: unknown, productName?: string | null): NutriScoreEstimate | null {
  if (!nutriments) return null;
  if (isNutriScoreExempt(categoriesTags, productName)) return null;
  if (isWater(categoriesTags)) return null;
  const tags = Array.isArray(categoriesTags) ? categoriesTags.map((t) => String(t).toLowerCase()) : [];
  // Peynir ve katı/sıvı yağlar için özel kurallar var; bunlarda tahmin yapılmaz.
  if (tags.some((t) => t === 'en:cheeses' || t === 'en:fats' || t === 'en:vegetable-oils' || t === 'en:butters')) return null;

  let energyKj = num(nutriments['energy-kj_100g']) ?? num(nutriments['energy_100g']);
  const kcal = num(nutriments['energy-kcal_100g']);
  if (energyKj === null && kcal !== null) energyKj = kcal * 4.184;
  const sugars = num(nutriments['sugars_100g']);
  const satFat = num(nutriments['saturated-fat_100g']);
  let sodiumMg: number | null = null;
  const sodium = num(nutriments['sodium_100g']);
  const salt = num(nutriments['salt_100g']);
  if (sodium !== null) sodiumMg = sodium * 1000;
  else if (salt !== null) sodiumMg = (salt / 2.5) * 1000;
  if (energyKj === null || sugars === null || satFat === null || sodiumMg === null) return null;

  const fiber = num(nutriments['fiber_100g']) ?? 0;
  const protein = num(nutriments['proteins_100g']) ?? 0;
  const beverage = isBeverage(categoriesTags);

  const negative = beverage
    ? points(energyKj, BEVERAGE.energyKj) + points(sugars, BEVERAGE.sugars)
      + points(satFat, FOOD.satFat) + points(sodiumMg, FOOD.sodiumMg)
    : points(energyKj, FOOD.energyKj) + points(sugars, FOOD.sugars)
      + points(satFat, FOOD.satFat) + points(sodiumMg, FOOD.sodiumMg);
  const fiberPts = points(fiber, FOOD.fiber);
  const proteinPts = points(protein, FOOD.protein);
  const fruitPts = 0; // bilinmiyor

  // Negatif puan ≥ 11 ve meyve puanı < 5 ise protein sayılmaz.
  const total = negative >= 11 && fruitPts < 5
    ? negative - fiberPts - fruitPts
    : negative - fiberPts - proteinPts - fruitPts;

  let grade: NutriScoreEstimate['grade'];
  if (beverage) {
    grade = total <= 1 ? 'b' : total <= 5 ? 'c' : total <= 9 ? 'd' : 'e';
  } else {
    grade = total <= -1 ? 'a' : total <= 2 ? 'b' : total <= 10 ? 'c' : total <= 18 ? 'd' : 'e';
  }
  return { grade, points: total };
}
