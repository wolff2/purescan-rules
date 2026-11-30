// ═══════════════════════════════════════════════════════════════════
// PureScan Puanı (0–100)
// Sabit kurallarla, yapay zekâ KULLANILMADAN hesaplanır; aynı ürün her zaman
// aynı puanı alır. Girdiler:
//   1) Katkı maddeleri / dikkat gerektiren içerikler (harmfulKeywords desenleri)
//   2) Besin kalitesi: Nutri-Score; yoksa 100 g başına şeker/doymuş yağ/tuz
//   3) İşlenme düzeyi: NOVA 4 (ultra işlenmiş)
// Kişisel alerjen/diyet uyumu puanı DEĞİŞTİRMEZ; ayrıca uyarı olarak gösterilir.
// Bu bir tüketici bilgilendirme göstergesidir, tıbbi tavsiye değildir.
// ═══════════════════════════════════════════════════════════════════

import { detectHarmfulMatches, localizedHarmfulName, reportedHarmfulMatches } from '@/lib/harmfulKeywords';
import { estimateNutriScore, isInfantFormula, isNutriScoreExempt } from '@/lib/nutriScore';
import { findUnnamedAdditiveClasses, firstIngredientIsSugar, isAllergenOnlyIngredientList, isTruncatedIngredientList } from '@/lib/ingredientText';

export type ScoreBand = 'excellent' | 'good' | 'mediocre' | 'poor';

export type ScoreFactor =
  | { kind: 'additive'; name: string; points: number }
  | { kind: 'nutriscore'; grade: string; points: number; estimated?: boolean }
  | { kind: 'nova'; points: number }
  | { kind: 'sugar' | 'satfat' | 'salt'; points: number };

export type PureScanScore = {
  score: number;
  band: ScoreBand;
  factors: ScoreFactor[];
  /** Besin değeri verisi yoktu: puan yalnızca içeriklere göre. */
  partial: boolean;
  /** Yüksek riskli katkı maddesi tavanı (49) uygulandı. */
  highRiskCapped: boolean;
  /** Nutri-Score C/D/E nedeniyle üst sınıra çekildi. */
  nutritionCapped: boolean;
  /** Etikette adı yazılmamış katkı sınıfları ("Tatlandırıcılar") — değerlendirilemedi. */
  unnamedAdditives: string[];
  /** İçindekiler yerine yalnızca alerjenler girilmiş ("Yumurta, Hamsi, Süt"): katkılar değerlendirilemedi. */
  incompleteIngredients: boolean;
  /** Liste yarıda kesilmiş (kapanmamış parantez, bağlaçla biten). */
  truncatedIngredients: boolean;
};

// Kaynaklarda (EFSA/IARC/FDA değerlendirmeleri) en çok tartışılan maddeler daha ağır.
const ADDITIVE_PENALTY: Record<string, number> = {
  trans_fat: 20, nitrite: 20, bromate: 20, bvo: 20, sudan: 20, azodicarbonamide: 20,
  titanium_dioxide: 20, tbhq: 10, bha_bht: 20, bht: 5, benzoate: 5, caramel_iv: 15, benzoate_ascorbate: 15,
  hfcs: 10, aspartame: 10, acesulfame: 5, saccharin: 5, cyclamate: 5,
  tartrazine: 10, allura_red: 10, sunset_yellow: 10, quinoline_yellow: 10,
  erythrosine: 15, phosphate: 10, carrageenan: 10,
  polysorbate_80: 10, cmc: 10, msg: 8, propylparaben: 10, palm_oil: 8,
  palm_kernel_oil: 5, sulfite: 5, neotame: 5, advantame: 5,
  processed_meat: 10,
  hydrogenated_unspecified: 10, carmoisine: 10, ponceau_4r: 10, sucralose: 8, steviol: 5, aluminium: 10,
};
const ADDITIVE_PENALTY_CAP = 45;
// En ağır gruptaki (≥20) bir madde varsa puan "orta"nın üstüne çıkamaz.
const HIGH_RISK_PENALTY = 20;
const HIGH_RISK_SCORE_CAP = 49;
// Besin verisi yoksa ürün "mükemmel" sayılamaz (eksik bilgiyle yüksek puan yanıltır).
const PARTIAL_SCORE_CAP = 70;
// Dikkat gerektiren bir katkı varsa ürün "Mükemmel" (75+) bandına çıkamaz:
// sonuç kartında "Uyarı" yazarken puanın "Mükemmel" demesi çelişkili olur.
const ADDITIVE_SCORE_CAP = 74;
// Besin kalitesi düşük (Nutri-Score D/E) ürün "İyi" bandına çıkamaz.
// "Mükemmel" (≥75) yalnızca Nutri-Score A/B ürünlerde mümkün.
const NUTRISCORE_SCORE_CAP: Record<string, number> = { c: 74, d: 49, e: 35 };

// Besin verisi yokken ilk malzeme şekerse ürün "İyi" bandına çıkamaz
// (şekerin en büyük bileşen olduğu ürün Nutri-Score'da pratikte D/E alır).
const SUGAR_FIRST_SCORE_CAP = 49;

const NUTRISCORE_PENALTY: Record<string, number> = { a: 0, b: 8, c: 18, d: 28, e: 38 };

// İngiltere FSA "yüksek" eşikleri (100 g başına), Nutri-Score yoksa kullanılır.
const HIGH_SUGAR_100G = 22.5;
const HIGH_SATFAT_100G = 5;
const HIGH_SALT_100G = 1.5;

function num(value: unknown): number | null {
  const n = typeof value === 'string' ? parseFloat(value) : typeof value === 'number' ? value : NaN;
  return Number.isFinite(n) ? n : null;
}

export function scoreBand(score: number): ScoreBand {
  if (score >= 75) return 'excellent';
  if (score >= 50) return 'good';
  if (score >= 25) return 'mediocre';
  return 'poor';
}

export function computePureScanScore(input: {
  ingredientsText?: string | null;
  nutriscoreGrade?: string | null;
  novaGroup?: number | string | null;
  nutriments?: Record<string, unknown> | null;
  language?: string;
  /** Dilden bağımsız ek içerik metni (OFF kodları, yapay zekânın İngilizce adları). */
  canonicalText?: string | null;
  /** OFF kategori etiketleri (içecek mi, tahmin desteklenir mi). */
  categoriesTags?: unknown;
  /** Ürün adı (kabartma tozu, maya gibi Nutri-Score uygulanmayan ürünleri tanımak için). */
  productName?: string | null;
  /** Sonuç kartındaki doğrulanmış katkı listesi (harmful_ingredients): puan kartla tutarlı olsun. */
  reportedHarmful?: unknown;
}): PureScanScore | null {
  const ingredients = String(input.ingredientsText || '').trim();
  const detectionText = [ingredients, String(input.canonicalText || '').trim()].filter(Boolean).join('\n');
  const nutriments = input.nutriments || null;
  // Nutri-Score verilmemişse resmi algoritmayla tahmin edilir (kartta "tahmini").
  // Kabartma tozu, maya, baharat gibi ürünlere besin kalitesi notu uygulanmaz.
  const nutritionExempt = isNutriScoreExempt(input.categoriesTags, input.productName);
  let grade = nutritionExempt ? '' : String(input.nutriscoreGrade || '').trim().toLowerCase();
  let gradeEstimated = false;
  if (!nutritionExempt && !(grade in NUTRISCORE_PENALTY)) {
    const estimate = estimateNutriScore(nutriments, input.categoriesTags, input.productName);
    if (estimate) {
      grade = estimate.grade;
      gradeEstimated = true;
    }
  }
  const hasGrade = grade in NUTRISCORE_PENALTY;
  const sugar = num(nutriments?.['sugars_100g']);
  const satfat = num(nutriments?.['saturated-fat_100g']);
  const salt = num(nutriments?.['salt_100g']);
  const hasNutriments = sugar !== null || satfat !== null || salt !== null;

  // İçerik de besin verisi de yoksa puan verilmez (yanıltıcı olur).
  if (ingredients.length < 5 && !hasGrade && !hasNutriments) return null;

  const factors: ScoreFactor[] = [];

  // 1) Katkı maddeleri
  let additiveTotal = 0;
  let hasHighRisk = false;
  const categoryText = Array.isArray(input.categoriesTags) ? input.categoriesTags.filter((tag) => typeof tag === 'string').join(' ') : '';
  const productContext = [String(input.productName || ''), categoryText].filter(Boolean).join(' ');
  const detected = detectHarmfulMatches(detectionText, productContext);
  const infantFormula = isInfantFormula(input.categoriesTags, input.productName);
  for (const reported of reportedHarmfulMatches(input.reportedHarmful)) {
    if (detected.some((m) => m.id === reported.id)) continue;
    if (infantFormula && reported.id === 'phosphate') continue;
    // Birleşik benzoat + C vitamini uyarısı varken tek başına benzoat ayrıca sayılmaz.
    if (reported.id === 'benzoate' && detected.some((m) => m.id === 'benzoate_ascorbate')) continue;
    if (reported.id === 'benzoate_ascorbate') {
      const plain = detected.findIndex((m) => m.id === 'benzoate');
      if (plain >= 0) detected.splice(plain, 1);
    }
    detected.push(reported);
  }
  for (const match of detected) {
    const penalty = ADDITIVE_PENALTY[match.id] ?? 5;
    if (penalty >= HIGH_RISK_PENALTY) hasHighRisk = true;
    const remaining = ADDITIVE_PENALTY_CAP - additiveTotal;
    if (remaining <= 0) break;
    const points = Math.min(penalty, remaining);
    additiveTotal += points;
    factors.push({ kind: 'additive', name: localizedHarmfulName(match, input.language), points });
  }

  // 2) Besin kalitesi
  if (hasGrade) {
    const points = NUTRISCORE_PENALTY[grade];
    if (points > 0) factors.push({ kind: 'nutriscore', grade: grade.toUpperCase(), points, ...(gradeEstimated ? { estimated: true } : {}) });
  } else if (hasNutriments && !nutritionExempt) {
    if (sugar !== null && sugar > HIGH_SUGAR_100G) factors.push({ kind: 'sugar', points: 18 });
    if (satfat !== null && satfat > HIGH_SATFAT_100G) factors.push({ kind: 'satfat', points: 15 });
    if (salt !== null && salt > HIGH_SALT_100G) factors.push({ kind: 'salt', points: 15 });
  }
  // Nutri-Score'dan muaf ürünlerde de (ör. şekerli sakız) geçerli: muafiyet kabartma tozu,
  // baharat, kahve gibi ürünler içindir; onlarda ilk malzeme zaten şeker olmaz.
  const sugarFirstCapped = !hasGrade && (sugar === null || nutritionExempt) && firstIngredientIsSugar(ingredients);
  if (sugarFirstCapped) factors.push({ kind: 'sugar', points: 18 });

  // 3) İşlenme düzeyi
  // Bebek maması zorunlu olarak endüstriyel üretilir; NOVA cezası ebeveyni yanıltır.
  if (Number(input.novaGroup) === 4 && !infantFormula) factors.push({ kind: 'nova', points: 10 });

  // Not yoksa ve şeker / doymuş yağ / tuzdan biri bile eksikse veri kısmidir:
  // örn. tuz değeri girilmemiş bir sos (Maggi) tuz cezası almadan "Mükemmel" olmasın.
  const missingKeyNutrient = sugar === null || satfat === null || salt === null;
  const partial = !hasGrade && !nutritionExempt && (!hasNutriments || missingKeyNutrient);
  const total = factors.reduce((sum, f) => sum + f.points, 0);
  let score = Math.max(0, Math.min(100, 100 - total));
  const highRiskCapped = hasHighRisk && score > HIGH_RISK_SCORE_CAP;
  if (hasHighRisk) score = Math.min(score, HIGH_RISK_SCORE_CAP);
  if (partial) score = Math.min(score, PARTIAL_SCORE_CAP);
  if (additiveTotal > 0) score = Math.min(score, ADDITIVE_SCORE_CAP);
  const nutritionCap = hasGrade ? NUTRISCORE_SCORE_CAP[grade] : undefined;
  const nutritionCapped = nutritionCap !== undefined && score > nutritionCap;
  if (nutritionCap !== undefined) score = Math.min(score, nutritionCap);
  if (sugarFirstCapped) score = Math.min(score, SUGAR_FIRST_SCORE_CAP);
  const unnamedAdditives = findUnnamedAdditiveClasses(ingredients);
  const incompleteIngredients = isAllergenOnlyIngredientList(ingredients);
  const truncatedIngredients = !incompleteIngredients && isTruncatedIngredientList(ingredients);
  return { score, band: scoreBand(score), factors, partial, highRiskCapped, nutritionCapped, unnamedAdditives, incompleteIngredients, truncatedIngredients };
}
