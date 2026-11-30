#!/usr/bin/env node
// Katkı tespiti, kanıt tablosu, alerjen/iz ayrımı ve PureScan Puanı için
// regresyon testleri. Gerçek ürün etiketlerinden (farklı ülke ve diller) oluşur.
// Bir üründe kaçan veya yanlış işaretlenen her durum buraya test olarak eklenir;
// sonraki her değişiklikte otomatik çalışır: `npm run test:additives`.
//
// Bağımlılık eklememek için TypeScript kaynakları `typescript` ile geçici bir
// klasöre derlenir ('@/lib/x' içe aktarımları göreli yollara çevrilir).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIBS = ['additiveEvidence', 'harmfulKeywords', 'nutriScore', 'purescanScore', 'offCanonical', 'allergyMatch', 'productFamily', 'allergenLabels', 'eCodes', 'ingredientText', 'religiousText', 'allergenKeywords'];
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'purescan-additives-'));

for (const name of LIBS) {
  const source = fs.readFileSync(path.join(root, 'src/lib', `${name}.ts`), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const rewritten = outputText.replace(/from ['"]@\/lib\/([A-Za-z0-9_]+)['"]/g, "from './$1.mjs'");
  fs.writeFileSync(path.join(outDir, `${name}.mjs`), rewritten);
}

const load = (name) => import(pathToFileURL(path.join(outDir, `${name}.mjs`)).href);
const { detectHarmfulMatches, expandBareInsLists, applyHarmfulSafetyNet, HARMFUL_PATTERNS, repairENumberDrift, extractENumbers, harmfulProductContext, repairNameCodeConflicts, sourceMentionsHydrogenation, sourceMentionsPalm, repairDextroseSyrup, stripUnsupportedCaramelClass, sourceMentionsTitanium, sourceMentionsSaccharin, sourceMentionsBenzoate, sourceMentionsErythrosine, repairGellanGelatin, sourceMentionsAzodicarbonamide, sourceMentionsPhosphate, sourceMentionsSyrup, dyeSupportedBySource, sourceMentionsCaramel, caramelClassSupportedBySource } = await load('harmfulKeywords');
const { ADDITIVE_EVIDENCE } = await load('additiveEvidence');
const { computePureScanScore } = await load('purescanScore');
const { estimateNutriScore, isNutriScoreExempt } = await load('nutriScore');
const { offCanonicalText, offProductName, decodeHtmlEntities } = await load('offCanonical');
const { candidateMatchesScannedType, detectProductFamily, isColdReadyMeal, isRawIngredientLike } = await load('productFamily');
const { canonicalizeAllergen } = await load('allergenLabels');
const { findUnknownECodes } = await load('eCodes');
const { isPlaceholderIngredients, findUnnamedAdditiveClasses, fixSplitDecimals, firstIngredientIsSugar, isAllergenOnlyIngredientList, containsPhenylalanineSource, isTruncatedIngredientList, findUntranslatedSnippets, isMostlyUntranslated } = await load('ingredientText');
const { scanAllergenKeywords, allergensInSourceText } = await load('allergenKeywords');
const { neutraliseVinegarForHalal, neutraliseNonPorkMeatForHalal, neutraliseNotPorkPhrases, isAlcoholFreeDrink, findUnsourcedEmulsifiers, findDefiniteReligiousViolations, hasDefiniteHalalEvidence, isCocoaLiquor, findPorkTasteMentions } = await load('religiousText');
const { isTraceOnlyAllergen, isAllergenContradictedByText, textContainsAllergy, getCanonicalAllergyIds, splitTraceText, findDietViolations } = await load('allergyMatch');

let failures = 0;
let passed = 0;
function check(label, condition, detail = '') {
  if (condition) {
    passed += 1;
  } else {
    failures += 1;
    console.error(`✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

// ── 1) Katkı tespiti: gerçek etiketler ─────────────────────────────────────
// expect: mutlaka bulunması gerekenler; forbid: bulunmaması gerekenler.
const LABELS = [
  {
    name: 'Gofrik (TR) — türü belirtilmemiş hidrojene yağ',
    text: 'Sütlü Çikolata (47%) [Şeker, Kakao Yağı, Tam Yağlı Süt Tozu, Emülsiyonlaştırıcı (Ayçiçeği Lesitini), Aroma (Vanilin)], Fıstık Ezmesi [Fıstık Püresi, Şeker, Maltodekstrin, Bitkisel Yağ (Hidrojene Hindistancevizi Yağı), Tuz], Kıtır Gofretler [Buğday Unu, Bitkisel Yağ (Ayçiçeği), Emülsiyonlaştırıcı (Soya Lesitini), Kabartma Ajanı (Sodyum Bikarbonat)]',
    expect: ['hydrogenated_unspecified'],
    forbid: ['trans_fat', 'palm_oil'],
  },
  {
    name: 'Calvé Ranch (TR) — fosforik asit, EDTA zararsız sayılır',
    text: 'Su, Bitkisel Yağ (Ayçiçek, Kanola), Modifiye Nişasta, Şeker, Yumurta Sarısı, Tuz, Asitlik Düzenleyiciler (Fosforik Asit, Sitrik Asit, Laktik Asit), Kıvam Arttırıcı (Ksantan Gam), Koruyucu (Sorbik Asit), Antioksidan (Kalsiyum Disodyum EDTA). Iz Miktarda Hardal, Kereviz, Gluten Ve Balık Ürünü Içerebilir.',
    expect: ['phosphate'],
    forbid: ['hfcs', 'hydrogenated_unspecified'],
  },
  {
    name: 'Fuse Tea (TR) — ters sıralı fruktoz-glukoz şurubu ve stevya',
    text: 'Su, Şeker (S) Veya Fruktoz-Glukoz Şurubu (F), Asitlik Düzenleyiciler (Sitrik Asit, Malik Asit, Sodyum Sitrat), Çay Ekstraktı, Aroma Vericiler, Tatlandırıcı (Steviol Glikozitler), Antioksidan (Askorbik Asit)',
    expect: ['hfcs', 'steviol'],
    forbid: ['benzoate_ascorbate'],
  },
  {
    name: 'Kola (EN) — karamel IV, fosforik asit',
    text: 'Carbonated water, sugar, colour (caramel E150d), acid (phosphoric acid), natural flavourings including caffeine',
    expect: ['caramel_iv', 'phosphate'],
  },
  {
    name: 'Light kola (EN) — aspartam, asesülfam',
    text: 'Carbonated water, colour (E150d), sweeteners (aspartame, acesulfame K), acids (phosphoric acid, citric acid), flavourings, preservative (E211)',
    expect: ['aspartame', 'acesulfame', 'caramel_iv', 'phosphate'],
    forbid: ['benzoate_ascorbate'],
  },
  {
    name: 'Fındık kreması (FR) — palm yağı',
    text: 'Sucre, huile de palme, noisettes 13%, cacao maigre 7,4%, lait écrémé en poudre 6,6%, lactosérum en poudre, émulsifiants: lécithines [soja], vanilline',
    expect: ['palm_oil'],
    forbid: ['hfcs'],
  },
  {
    name: 'Sucuk / salam (DE) — nitrit',
    text: 'Schweinefleisch, Speck, Nitritpökelsalz (Speisesalz, Konservierungsstoff: Natriumnitrit E250), Gewürze, Dextrose, Antioxidationsmittel: Natriumascorbat',
    expect: ['nitrite'],
  },
  {
    name: 'Şekerleme (EN) — Southampton renkleri',
    text: 'Glucose syrup, sugar, gelatine, acid (citric acid), colours (E102, E110, E122, E124, E129), flavourings',
    expect: ['tartrazine', 'sunset_yellow', 'carmoisine', 'ponceau_4r', 'allura_red'],
  },
  {
    name: 'Parlak mavi tek başına işaretlenmez (E133)',
    text: 'Sugar, glucose syrup, colour: E133, flavouring',
    forbid: ['brilliant_blue', 'tartrazine'],
  },
  {
    name: 'Bisküvi (ES) — kısmen hidrojenize yağ',
    text: 'Harina de trigo, azúcar, grasa vegetal parcialmente hidrogenada, sal, gasificante (bicarbonato sódico)',
    expect: ['trans_fat'],
    forbid: ['hydrogenated_unspecified'],
  },
  {
    name: 'Tamamen hidrojene yağ işaretlenmez',
    text: 'Şeker, tamamen hidrojene palm çekirdeği yağı, kakao tozu',
    expect: ['palm_kernel_oil'],
    forbid: ['trans_fat', 'hydrogenated_unspecified'],
  },
  {
    name: 'Kek (IT) — sukraloz, polisorbat',
    text: 'Farina di frumento, zucchero, uova, edulcorante: sucralosio, emulsionanti: polisorbato 60 (E435), agenti lievitanti',
    expect: ['sucralose', 'polysorbate_80'],
  },
  {
    name: 'Krema (EN) — karagenan, CMC',
    text: 'Cream, milk, stabilisers (carrageenan, E466), emulsifier (E471)',
    expect: ['carrageenan', 'cmc'],
  },
  {
    name: 'Sakız (EN) — titanyum dioksit, BHT',
    text: 'Sweeteners (sorbitol, maltitol, xylitol), gum base, flavourings, colour (E171), antioxidant (E321)',
    expect: ['titanium_dioxide', 'bht'],
  },
  {
    name: 'Hazır çorba (EN) — MSG',
    text: 'Potato starch, salt, flavour enhancers (monosodium glutamate, disodium inosinate), palm fat, onion powder',
    expect: ['msg', 'palm_oil'],
  },
  {
    name: 'Meyve suyu + C vitamini + benzoat → benzen notu',
    text: 'Water, orange juice from concentrate, sugar, citric acid, ascorbic acid, sodium benzoate',
    expect: ['benzoate_ascorbate'],
  },
  {
    name: 'Mısır şurubu (TR, NBŞ)',
    text: 'Su, nişasta bazlı şeker, glikoz şurubu, asitlik düzenleyici (sitrik asit)',
    expect: ['hfcs'],
  },
  {
    name: 'Kabartma tozu — alüminyum',
    text: 'Raising agents (disodium diphosphate, sodium aluminium phosphate), wheat starch',
    expect: ['aluminium', 'phosphate'],
  },
  {
    name: 'Sade ürünler hiçbir şey işaretlemez',
    text: 'Su, tuz, ayçiçek yağı, buğday unu, maya, şeker, limon suyu, sirke, ayçiçeği lesitini, ksantan gam, sitrik asit',
    forbidAll: true,
  },
  {
    name: 'Domates salçası',
    text: 'Domates, tuz',
    forbidAll: true,
  },
];

for (const label of LABELS) {
  const ids = detectHarmfulMatches(label.text).map((m) => m.id);
  for (const id of label.expect || []) check(`${label.name}: "${id}" bulunmalı`, ids.includes(id), `bulunan: [${ids.join(', ')}]`);
  for (const id of label.forbid || []) check(`${label.name}: "${id}" bulunmamalı`, !ids.includes(id), `bulunan: [${ids.join(', ')}]`);
  if (label.forbidAll) check(`${label.name}: hiçbir şey bulunmamalı`, ids.length === 0, `bulunan: [${ids.join(', ')}]`);
}

// ── 2) OFF taksonomi kodları: etiket hangi dilde olursa olsun ──────────────
{
  const offProduct = {
    ingredients_tags: ['en:water', 'en:glucose-fructose-syrup', 'en:acid', 'en:e330', 'fr:ingredient-inconnu'],
    additives_tags: ['en:e150d', 'en:e330', 'en:e338'],
  };
  const canonical = offCanonicalText(offProduct);
  check('OFF kodları İngilizce metne çevrilir', canonical.includes('glucose fructose syrup') && canonical.includes('e150d'), canonical);
  check('OFF: İngilizce olmayan kodlar alınmaz', !canonical.includes('inconnu'), canonical);
  const ids = detectHarmfulMatches(`Sirop d'érable inconnu\n${canonical}`).map((m) => m.id);
  for (const id of ['hfcs', 'caramel_iv', 'phosphate']) check(`OFF kodlarıyla "${id}" bulunmalı`, ids.includes(id), `[${ids.join(', ')}]`);
}

// ── 3) Kanıt tablosu bütünlüğü ve yapay zekâ çıktısının denetimi ──────────
{
  for (const pattern of HARMFUL_PATTERNS) {
    const ev = ADDITIVE_EVIDENCE[pattern.id];
    check(`Kanıt tablosu: "${pattern.id}" kaydı var`, !!ev);
    if (!ev) continue;
    check(`Kanıt tablosu: "${pattern.id}" en az bir kaynak`, Array.isArray(ev.sources) && ev.sources.length > 0);
    check(`Kanıt tablosu: "${pattern.id}" tr/en metin`, ev.tr.length > 40 && ev.en.length > 40);
    check(`Kanıt tablosu: "${pattern.id}" geçerli seviye`, ev.level === 'regulatory' || ev.level === 'caution');
    // Hukuki dil: hiçbir metin bir ürünün hastalığa "yol açtığını" söylememeli.
    check(`Kanıt metni kesin hüküm içermemeli: "${pattern.id}"`, !/\b(causes cancer|kansere (yol )?açar|kanser yapar)\b/i.test(`${ev.tr} ${ev.en}`));
  }
  const out = applyHarmfulSafetyNet(
    'Su, şeker, maltodekstrin, E129',
    [
      { name: 'Maltodextrin', risk: 'Causes diabetes', sources: [{ name: 'Fake Journal', url: 'http://x' }] },
      { name: 'Allura Red (E129)', risk: 'AI text', sources: [{ name: 'Made up' }] },
    ],
    'tr',
  );
  check('Yapay zekânın listemiz dışı maddesi atılır', !out.some((x) => /maltodex/i.test(String(x.name))));
  const e129 = out.find((x) => x.evidence_id === 'allura_red');
  check('E129 doğrulanmış kaynakla gösterilir', !!e129 && !e129.sources.some((src) => /made up|fake/i.test(src.name)));
  check('E129 Türkçede doğrulanmış metin kullanır', !!e129 && e129.risk !== 'AI text');
}

// ── 4) Alerjen / "iz miktarda" ayrımı ──────────────────────────────────────
{
  const ranch = 'Su, Yumurta Sarısı, Peynir Tozu (Süt Ürünü). Iz Miktarda Hardal, Kereviz, Gluten Ve Balık Ürünü Içerebilir.';
  for (const id of ['mustard', 'celery', 'gluten', 'fish']) check(`İz: "${id}" yalnızca iz`, isTraceOnlyAllergen(id, ranch));
  for (const id of ['eggs', 'dairy']) check(`İz: "${id}" tarifte`, !isTraceOnlyAllergen(id, ranch));
  check('İz: "may contain" aynı cümlede', isTraceOnlyAllergen('soy', 'Wheat flour, sugar, milk powder, may contain soy'));
  check('İz: tarifte olan iz sayılmaz', !isTraceOnlyAllergen('gluten', 'Wheat flour, sugar, may contain soy'));

  // Eti Gong: süt yalnızca iz cümlesinde; lesitin ayçiçeği kaynaklı (soya değil).
  const gong = 'Mısır %42, Pirinç %38, Bitkisel Yağ (Palm), Tuz, Emülgatör (Ayçiçek Lesitini). Eser Miktarda Gluten, Hardal, Kereviz Ve Süt Ürünü Içerebilir.';
  for (const id of ['dairy', 'gluten', 'mustard', 'celery']) check(`Gong: "${id}" yalnızca iz`, isTraceOnlyAllergen(id, gong));
  const milkIds = getCanonicalAllergyIds('en:milk').filter((id) => !['vegan', 'vegetarian', 'sugar'].includes(id));
  check('Gong: "en:milk" etiketi iz sayılır (vegan id hariç)', milkIds.length > 0 && milkIds.every((id) => isTraceOnlyAllergen(id, gong)));
  check('Gong: ayçiçek lesitini soya değil', !textContainsAllergy('soy', gong));
  check('Gong: "soya" etiketi metinle çelişir', isAllergenContradictedByText('soy', gong));
  check('Reglero: "Güneşçiçeği Lesitini" varken soya etiketi çelişir', isAllergenContradictedByText('soy', 'Buğday Unu, Emülgatör (Güneşçiçeği Lesitini), Tuz'));
  for (const label of ['Emulsifier (sunflower lecithin)', 'lécithines de tournesol', 'Sonnenblumenlecithin', 'lecithin (sunflower)', 'lecitina de girasol']) {
    check(`Soya değil: ${label}`, !textContainsAllergy('soy', label) && isAllergenContradictedByText('soy', label));
  }
  check('Soya lesitini soya sayılır', textContainsAllergy('soy', 'Emülgatör (Soya Lesitini)') && !isAllergenContradictedByText('soy', 'Emülgatör (Soya Lesitini)'));
  check('Kaynaksız lecithin soya sayılır (temkinli)', textContainsAllergy('soy', 'emulsifier (lecithin)'));
  check('Ayçiçek + soya lesitini → soya var', textContainsAllergy('soy', 'Ayçiçek lesitini, soya lesitini') && !isAllergenContradictedByText('soy', 'Ayçiçek lesitini, soya lesitini'));
  check('Metin yoksa çelişki yok', !isAllergenContradictedByText('soy', ''));
}

// ── 3b) Yağ karışımı listesinde tek kelime "palm" ─────────────────────────
{
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('Palm listesi: Sayley krema', ids('Şeker, Bitkisel Yağ (Palm, Aycicek, Pamuk, Kanola), Yağı Azaltılmış Kakao Tozu').includes('palm_oil'));
  check('Palm listesi: EN', ids('Sugar, vegetable oils (palm, rapeseed), cocoa').includes('palm_oil'));
  check('Palm listesi: FR', ids('sucre, huiles végétales (palme, colza), cacao').includes('palm_oil'));
  check('Palm listesi: DE', ids('Zucker, pflanzliche Öle (Palm, Raps), Kakao').includes('palm_oil'));
  check('Palm listesi: iki nokta', ids('Bitkisel yağlar: palm, ayçiçek; şeker').includes('palm_oil'));
  check('Palm listesi: palm yok', !ids('Bitkisel Yağ (Ayçiçek, Kanola), şeker').includes('palm_oil'));
  check('Palm listesi: yalnızca palm çekirdeği', !ids('Bitkisel yağ (palm çekirdeği, ayçiçek)').includes('palm_oil'));
  check('Palm listesi: liste dışı palmiye kelimesi', !ids('Bitkisel yağ (ayçiçek), palmiye şekeri (Kokos)').includes('palm_oil'));
}

// ── 4c) Dünya geneli denetimden (OFF) gelen gerçek durumlar ───────────────
{
  const has = (id, text) => textContainsAllergy(id, text);
  // OFF alerjen etiketleri
  check('OFF: en:soybeans → soya', getCanonicalAllergyIds('en:soybeans').includes('soy'));
  check('Etiket adı: en:soybeans → soy ("Soybeans" yazmaz)', canonicalizeAllergen('en:soybeans') === 'soy');
  check('Etiket adı: fr:lait → dairy', canonicalizeAllergen('fr:lait') === 'dairy');
  check('OFF: en:crustaceans → kabuklu', getCanonicalAllergyIds('en:crustaceans').includes('shellfish'));
  check('OFF: nl:Weizenmehl → gluten', getCanonicalAllergyIds('nl:Weizenmehl').includes('gluten'));
  check('OFF: en:Buttermilchpulver → süt', getCanonicalAllergyIds('en:Buttermilchpulver').includes('dairy'));
  // Çok dilli alerjen metni
  check('FR: LAIT écrémé → süt', has('dairy', 'Sucre, LAIT écrémé en poudre'));
  check('FR: crème → süt', has('dairy', 'sucre, crème fraîche'));
  check('FR: farine de BLÉ → gluten', has('gluten', 'farine de BLÉ, sucre'));
  check('FR: NOISETTES → kuruyemiş', has('tree_nuts', 'sucre, NOISETTES 13%'));
  check('DE: Vollmilchpulver → süt', has('dairy', 'Zucker, Vollmilchpulver, Kakaobutter'));
  check('DE: Weizenmehl → gluten', has('gluten', 'Weizenmehl, Zucker'));
  check('DE: Haselnüsse → kuruyemiş', has('tree_nuts', 'Zucker, Haselnüsse 13%'));
  check('NL: melkpoeder → süt', has('dairy', 'suiker, magere melkpoeder'));
  check('IT: latte, nocciole → süt + kuruyemiş', has('dairy', 'zucchero, latte scremato') && has('tree_nuts', 'nocciole'));
  check('ES: leche, trigo → süt + gluten', has('dairy', 'azúcar, leche en polvo') && has('gluten', 'harina de trigo'));
  // Alerjen sanılan ama olmayan ifadeler
  check('Kakao yağı süt değil (EN)', !has('dairy', 'Cocoa mass, sugar, cocoa butter, vanilla'));
  check('Kakao yağı süt değil (FR/DE/TR)', !has('dairy', 'beurre de cacao') && !has('dairy', 'Kakaobutter') && !has('dairy', 'Kakao Yağı'));
  check('Hindistan cevizi sütü süt değil', !has('dairy', 'coconut milk, water') && !has('dairy', 'Hindistan cevizi sütü'));
  check('Süt asidi (laktik asit) süt değil', !has('dairy', 'Milchsäure, Zucker') && !has('dairy', 'lactic acid'));
  check('Glutensiz gluten değil', !has('gluten', 'Rice flour (gluten free)') && !has('gluten', 'sans gluten'));
  check('Karabuğday gluten değil', !has('gluten', 'buckwheat flour') && !has('gluten', 'farine de sarrasin'));
  check('Hindistan cevizi kuruyemiş değil', !has('tree_nuts', 'noix de coco râpée') && !has('tree_nuts', 'coconut oil'));
  check('Bitter çikolata: kakao yağı + "may contain milk" → yalnızca iz',
    isTraceOnlyAllergen('dairy', 'Cocoa mass, sugar, cocoa butter, emulsifier (soya lecithin). May contain milk.'));
  check('"Made in a factory that handles nuts" → iz',
    isTraceOnlyAllergen('tree_nuts', 'Sugar, cocoa butter. Made in a factory that also handles nuts.'));
  check('FR "fabriqué dans un atelier" → iz',
    isTraceOnlyAllergen('peanuts', 'Sucre, cacao. Fabriqué dans un atelier utilisant des arachides.'));
  // Katkı yazılışları
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('"E 250" boşluklu → nitrit', ids('Sel, conservateur: E 250').includes('nitrite'));
  check('"E-129" tireli → allura red', ids('colour: E-129').includes('allura_red'));
  check('ABD: Yellow 5 / Red 40', ids('Yellow 5, Red 40, Yellow 6').includes('tartrazine') && ids('Red 40').includes('allura_red') && ids('Yellow 6').includes('sunset_yellow'));
  check('IT: nitrito di sodio → nitrit', ids('sale, conservante: nitrito di sodio').includes('nitrite'));
  check('FR: matières grasses (palme) → palm', ids('matières grasses végétales (palme, colza)').includes('palm_oil'));
  check('NL: acesulfaam-K → asesülfam', ids('zoetstoffen (acesulfaam-K, sucralose)').includes('acesulfame'));
  check('FR: glutamate monosodique → MSG', ids('exhausteur de goût: glutamate monosodique').includes('msg'));
  check('Vitamin E yanlış kod sayılmaz', !ids('vitamin E, sugar').length);
}

// ── 4b) Alternatif ürün türü eşleşmesi ────────────────────────────────────
{
  const chips = { name: 'Sade Patates Cipsi', category: 'Potato Chips' };
  check('Tür: cipse cips önerilir', candidateMatchesScannedType(chips, { name: "Lay's Klasik", category: 'Potato Chips' }));
  check('Tür: yanlış kategorili kraker cipse önerilmez', !candidateMatchesScannedType(chips, { name: 'Saray Baharatlı Pizza Kraker', category: 'Potato Chips' }));
  check('Tür: bisküviye kraker önerilebilir', candidateMatchesScannedType({ name: 'Tuzlu Kraker', category: 'Crackers' }, { name: 'Eti Crax', category: 'Cracker' }));
}

// ── 4d) Kabartma tozu: Nutri-Score uygulanmaz, ilaç/kimyasal önerilmez ───────
{
  check('Nutri muaf: kabartma tozu (ad)', isNutriScoreExempt([], 'Ideal levure pâtissière'));
  check('Nutri muaf: maya (etiket)', isNutriScoreExempt(['en:yeasts'], 'Pakmaya'));
  check('Nutri muaf değil: baharatlı kraker', !isNutriScoreExempt([], 'Saray Baharatlı Pizza Kraker'));
  const bp = computePureScanScore({ ingredientsText: 'Sodyum Bikarbonat, Mısır Nişastası, Sodyum Pirofosfat', nutriments: { 'energy-kcal_100g': 200, sugars_100g: 0, 'saturated-fat_100g': 0, salt_100g: 20 }, productName: 'levure pâtissière' });
  check('Kabartma tozu: Nutri-Score cezası yok', !!bp && !bp.factors.some((f) => f.kind === 'nutriscore' || f.kind === 'salt'), JSON.stringify(bp));
  const leav = { name: 'Ideal levure pâtissière', category: 'Baking Powder' };
  check('Tür: kabartma tozuna kabartma tozu önerilir', candidateMatchesScannedType(leav, { name: 'Destan Kabartma Tozu', category: 'Baking Powder' }));
  check('Tür: kabartma tozuna ilaç/kimyasal önerilmez', !candidateMatchesScannedType(leav, { name: 'DKZPHARMA CALCIUM BENZOATE', category: 'Baking Powder' }));
  check('Tür: kabartma tozuna maya önerilmez', !candidateMatchesScannedType(leav, { name: 'Pakmaya Kuru Maya', category: 'Baking Powder' }));
}

// ── 4e) Vejetaryen dilim / bitkisel süt tür eşleşmesi ──────────────────────
{
  const vege = { name: 'Les tranches végé lentilles', category: 'Plant-based foods' };
  check('Tür: vejetaryen dilime hazır yemek önerilmez', !candidateMatchesScannedType(vege, { name: 'ta!da! Ankara Tava', category: 'Ready meal' }));
  check('Tür: vejetaryen dilime bitkisel süt önerilmez', !candidateMatchesScannedType(vege, { name: 'Fomilk coconut milk', category: 'Plant-based milk' }));
  check('Tür: vejetaryen dilime vegan dilim önerilir', candidateMatchesScannedType(vege, { name: 'Vegan Slices Smoked', category: 'Meat alternatives' }));
  check('Tür: bitkisel süte bitkisel süt önerilir', candidateMatchesScannedType({ name: 'Nilky Badem Sütü', category: 'Plant-based milk' }, { name: 'Alpro Oat Drink', category: 'Plant-based milk' }));
}

// ── 4f) İçindekiler yerine adres/iletişim bilgisi girilmiş OFF kayıtları ───
{
  const nescafe = 'Good Food Godf Neste. 100 82 10 10 105 080 تحدث إلى نستله صنع من طرف نستله المغرب 800 Ig 2440 ONSSAN CTC 53-05-13 Vasi 1531 Www.Nestlemaghreb.Com NUTRITIONAL COMPASS';
  check('Adres/telefon metni içindekiler sayılmaz', isPlaceholderIngredients(nescafe));
  check('Sonunda web adresi olan gerçek liste geçerli', !isPlaceholderIngredients('Zucker, Kakaobutter, Vollmilchpulver 18%, Kakaomasse, Emulgator Lecithine (Soja). Alfred Ritter GmbH, 71111 Waldenbuch, www.ritter-sport.de'));
  check('Normal liste geçerli', !isPlaceholderIngredients('Şeker, bitkisel yağ (palm), fındık %13, kakao %7,4'));
}

// ── 4g) Ürün adı: Latin alfabeli arayüzde Arapça ad yerine Latin ad/marka ──
{
  check('Ad: Arapça ad yerine marka (tr)', offProductName({ product_name: 'شيزلي', brands: 'Cheeslé' }, 'tr') === 'Cheeslé');
  check('Ad: Arapça ad yerine Fransızca ad (tr)', offProductName({ product_name: 'شيزلي', product_name_fr: 'Cheeslé Crémeux' }, 'tr') === 'Cheeslé Crémeux');
  check('Ad: Arapça arayüzde Arapça ad', offProductName({ product_name: 'شيزلي', brands: 'Cheeslé' }, 'ar') === 'شيزلي');
  check('Ad: marka başa eklenir', offProductName({ product_name: 'Original', brands: 'Weetabix' }, 'tr') === 'Weetabix Original');
  check('Ad: marka zaten adda varsa tekrarlanmaz', offProductName({ product_name: 'Weetabix Original', brands: 'Weetabix,Weetabix Ltd' }, 'tr') === 'Weetabix Original');
  check('Ad: Türkçe ad önce', offProductName({ product_name: 'Snickers', product_name_tr: 'Snickers Bar' }, 'tr') === 'Snickers Bar');
}

// ── 4h) Margarin: reçel / fıstık ezmesi önerilmez; BHT ayrı ve hafif ─────
{
  const marg = { name: 'Familia 200g', category: 'Margarine' };
  check('Tür: margarine reçel önerilmez', !candidateMatchesScannedType(marg, { name: "Pol's Gurme Orange Jam", category: 'Jam' }));
  check('Tür: margarine fıstık ezmesi önerilmez', !candidateMatchesScannedType(marg, { name: 'Fıstık Ezmesi', category: 'Peanut butter' }));
  check('Tür: margarine margarin önerilir', candidateMatchesScannedType(marg, { name: 'Sana Margarin', category: 'Margarine' }));
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('BHT (E321) ayrı tespit edilir', ids('Antioksidan (E321)').includes('bht') && !ids('Antioksidan (E321)').includes('bha_bht'));
  check('BHA (E320) ayrı tespit edilir', ids('antioxidant (E320)').includes('bha_bht'));
  const marScore = computePureScanScore({ ingredientsText: 'Bitkisel yağ, su, tuz, Antioksidan (E321)', nutriscoreGrade: 'c' });
  check('BHT tek başına puanı 49\'a kilitlemez', !!marScore && !marScore.highRiskCapped && marScore.score > 49, JSON.stringify(marScore));
}

// ── 4i) "İçerebilir: Fıstık" → yer fıstığı ve kuruyemiş yalnızca iz ───────
{
  const assil = 'Süt (Kremasız), Kremasız Süt Tozu, Şeker, Krema, Tereyağı, Aroma, Yoğurt Mayası. İçerebilir: Fıstık';
  check('"İçerebilir: Fıstık" → kuruyemiş yalnızca iz', isTraceOnlyAllergen('tree_nuts', assil));
  check('"İçerebilir: Fıstık" → yer fıstığı yalnızca iz', isTraceOnlyAllergen('peanuts', assil));
  check('Tarifte fıstık → iz değil', !isTraceOnlyAllergen('peanuts', 'Şeker, fıstık %20, kakao. Süt içerebilir.'));
}

// ── 4j) Adı yazılmamış katkı sınıfları ────────────────────────────────────
{
  check('Adsız: tatlandırıcılar, koruyucular', JSON.stringify(findUnnamedAdditiveClasses('Maden Suyu, Şeker, Portakal Suyu Konsantresi, Tatlandırıcılar, Koruyucular, Stabilizatör, Doğal Aromalar')) === JSON.stringify(['Tatlandırıcılar', 'Koruyucular']));
  check('Adlı: parantezli tatlandırıcı sayılmaz', findUnnamedAdditiveClasses('Su, tatlandırıcılar (asesülfam K, sukraloz), koruyucu: potasyum sorbat').length === 0);
  check('Adlı: E-kodlu renklendirici sayılmaz', findUnnamedAdditiveClasses('sugar, colour E150d, preservative E211').length === 0);
  check('Adlı: "Beta Karoten Renklendiricisi" / "Karamel Renklendirici" sayılmaz', findUnnamedAdditiveClasses('Şeker, Tuz, Beta Karoten Renklendirici, Karamel Renklendirici, Sitrat').length === 0);
  check('Adsız: "Artificial Colors" / "Yapay Renklendiriciler" yine sayılır', findUnnamedAdditiveClasses('sugar, artificial colors, salt').length === 1 && findUnnamedAdditiveClasses('Şeker, Yapay Renklendiriciler, Tuz').length === 1);
  check('Adsız: FR édulcorants', findUnnamedAdditiveClasses('eau, sucre, édulcorants, arômes').includes('édulcorants'));
  const sc = computePureScanScore({ ingredientsText: 'Su, şeker, tatlandırıcılar, koruyucular', nutriscoreGrade: 'e' });
  check('Puan kartı adsız katkıları bildirir', !!sc && sc.unnamedAdditives.length === 2);
}

// ── 4k) "İçinde … bulunabilir" (noktasız, aynı cümlede) ───────────────────
{
  const granola = 'Buğday Unu %48, Sütlü Çikolata %27, Şeker, Kakao Kitlesi, Peynir Altı Suyu Tozu (Sütten), Emülgatörler (Soya Lesitini, E476), Laktoz (Süt), Tuz, Buğday Tomurcuğu, Asitlik Düzenleyici (Sitrik Asit), İçinde Yumurta, Fındık, Susam Bulunabilir';
  for (const id of ['eggs', 'tree_nuts', 'sesame']) check(`Granola: "${id}" yalnızca iz`, isTraceOnlyAllergen(id, granola));
  for (const id of ['gluten', 'dairy', 'soy']) check(`Granola: "${id}" tarifte`, !isTraceOnlyAllergen(id, granola));
  check('"Fındık bulunabilir." ayrı cümle → iz', isTraceOnlyAllergen('tree_nuts', 'Şeker, kakao. Fındık bulunabilir.'));
  check('İçindekiler: başlığı iz başlangıcı sayılmaz', !isTraceOnlyAllergen('eggs', 'İçindekiler: yumurta, şeker. Fındık içerebilir.'));
}

// ── 4l) Maggi: tuz değeri eksik + MSG → "Mükemmel" olamaz ──────────────────
{
  const maggi = computePureScanScore({ ingredientsText: 'Aromalar (Buğday Proteini), Su, Tuz, Tat Artırıcılar: Monosodyum Glutamat (E621), Disodyum İnozinat (E631), Şeker', nutriments: { carbohydrates_100g: 6.5, proteins_100g: 9.8, fat_100g: 0.5, sugars_100g: 1 }, novaGroup: 4 });
  check('Maggi: eksik tuz verisi → kısmi', !!maggi && maggi.partial, JSON.stringify(maggi));
  check('Maggi: katkı varken "Mükemmel" (75+) olmaz', !!maggi && maggi.score <= 74 && maggi.band !== 'excellent', JSON.stringify(maggi));
  const clean = computePureScanScore({ ingredientsText: 'Tam buğday, arpa özü', nutriscoreGrade: 'a' });
  check('Temiz A ürün yine 100 olabilir', !!clean && clean.score === 100);
}

// ── 4m) Helal: şarap sirkesi alkol sayılmaz; salata türü ─────────────────
{
  const hasWine = (t) => /(^|[^a-zçğıöşü])(şarap|wine|vin|vino|wein)([^a-zçğıöşü]|$)/iu.test(neutraliseVinegarForHalal(t));
  check('Helal: "Şarap Sirkesi" alkol sayılmaz', !hasWine('Balsamik Vinaigrette Sosu: Kanola Yağı, Şarap Sirkesi (SULFITES), Üzüm Şırası'));
  check('Helal: "vinaigre de vin" alkol sayılmaz', !hasWine('huile, vinaigre de vin, sel'));
  check('Helal: "Weinessig" / "wine vinegar" alkol sayılmaz', !hasWine('Weinessig, Salz') && !hasWine('red wine vinegar, salt'));
  check('Helal: şarabın kendisi yine yakalanır', hasWine('Sauce au vin rouge: vin, oignon') && hasWine('Şarap, şeker'));
  const salad = { name: 'Salade & Compagnie Sodebo Manhattan', category: 'Salads' };
  check('Tür: salataya Ankara Tava önerilmez', !candidateMatchesScannedType(salad, { name: 'ta!da! Ankara Tava', category: 'Ready meal' }));
  check('Tür: salataya salata önerilir', candidateMatchesScannedType(salad, { name: 'Sodebo Salade César', category: 'Salads' }));
  check('Tür: salatalık turşusu salata sayılmaz', !candidateMatchesScannedType(salad, { name: 'Salatalık Turşusu', category: 'Pickles' }));
}

// ── 4n) Salata: önce salata, sonra soğuk hazır öğün, ham malzeme asla ──────
{
  check('Ham malzeme: kuru patlıcan dolmalık', isRawIngredientLike({ name: 'tamek Kuru patlican dolm' }) || isRawIngredientLike({ name: 'Tamek Kuru Patlıcan Dolmalık' }));
  check('Ham malzeme: bulgur pilavlık', isRawIngredientLike({ name: 'Yayla Yeşil Mercimekli Bulgur Pilavı', category: 'Bulgur' }));
  check('Ham malzeme değil: mercimekli salata', !isRawIngredientLike({ name: 'Mercimekli Bulgur Salatası' }));
  check('Soğuk hazır öğün: sandviç', isColdReadyMeal({ name: 'Club Sandwich Poulet', category: 'Sandwiches' }));
  check('Soğuk hazır öğün değil: Ankara Tava', !isColdReadyMeal({ name: 'ta!da! Ankara Tava', category: 'Ready meal' }));
}

// ── 4o) Invert şeker NBŞ / mısır şurubu değildir ──────────────────────────
{
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('Invert şeker HFCS sayılmaz', !ids('Buğday Unu, Şeker, Bitkisel Yağ, Invert Şeker, Kabartma Ajanları').includes('hfcs'));
  check('Invert sugar HFCS sayılmaz', !ids('wheat flour, sugar, invert sugar syrup').includes('hfcs'));
  check('Glikoz-fruktoz şurubu yine HFCS', ids('Şeker, glikoz-fruktoz şurubu').includes('hfcs'));
}

// ── 4s) AI'nın uydurduğu iz alerjeni: etikette geçmiyorsa kabul edilmez ─────
{
  const cola = 'Karbonatlı Su, Renk (E150d), Asit (Fosforik Asit), Tatlandırıcılar (Aspartam, Acesulfame-K, Enzimatik Olarak Üretilen Steviol Glikozitleri), Doğal Aroma Vericiler, Kafein Aroması, Asitlik Düzenleyici (Sodyum Sitratlar), Fenilalanin Kaynağı İçerir';
  for (const id of ['tree_nuts', 'peanuts', 'gluten', 'dairy', 'soy', 'sesame']) {
    check(`Kola etiketinde ${id} geçmiyor`, !textContainsAllergy(id, cola));
  }
  check('"Fındık içerebilir" → tree_nuts geçiyor', textContainsAllergy('tree_nuts', 'Şeker, kakao. Fındık içerebilir.'));
  check('"Peut contenir des fruits à coque" → tree_nuts geçiyor', textContainsAllergy('tree_nuts', 'sucre, cacao. Peut contenir des fruits à coque.'));
}

// ── 4t) İçindekiler alanına ürün adı girilmiş kayıtlar ──────────────────
{
  const hanimeller = { name: 'Ülker Hanımeller Pastane Usulü Mahlepli Tuzlu Kurabiye', brand: 'Ülker' };
  check('Ürün adı içindekiler: "Tr:Ülker Hanimeller…" eksik sayılır',
    isPlaceholderIngredients('Tr:Ülker Hanimeller Pastane Usulü Mahlepli Tuzlu Kurabiye', hanimeller));
  check('Ürün adı içindekiler: önek yok ama marka var → eksik',
    isPlaceholderIngredients('Ülker Hanımeller Mahlepli Kurabiye', hanimeller));
  check('Tek malzeme ("Natürel sızma zeytinyağı") eksik sayılmaz',
    !isPlaceholderIngredients('Natürel sızma zeytinyağı', { name: 'Komili Natürel Sızma Zeytinyağı', brand: 'Komili' }));
  check('Gerçek liste marka içerse de eksik sayılmaz',
    !isPlaceholderIngredients('Buğday unu, şeker, Ülker margarini (palm yağı), tuz', hanimeller));
  check('Ürün bilgisi verilmezse eski davranış',
    !isPlaceholderIngredients('Tr:Ülker Hanimeller Pastane Usulü Mahlepli Tuzlu Kurabiye'));
}

// ── 4u) Besin verisi yokken ilk malzeme şekerse puan "İyi" olamaz ──────────
{
  const eyoo = 'Şeker, Yumuşak Buğday Unu, Bitkisel Yağlar (Palmiye, Shea), Kakao Tozu, Glukoz Şurubu, Süt Tozu, Tuz, Emülgatör (Soya Lesitini (E322))';
  const r = computePureScanScore({ ingredientsText: eyoo, novaGroup: 4, language: 'tr' });
  check('Şeker ilk malzeme, besin verisi yok → puan ≤ 49', r && r.score <= 49, `score=${r?.score}`);
  check('Şeker ilk malzeme → "Yüksek şeker" etkeni', r && r.factors.some((f) => f.kind === 'sugar'));
  check('FR "Sucre, farine" → şeker ilk', firstIngredientIsSugar('Ingrédients: Sucre, farine de blé, huile de palme'));
  check('"Glucose syrup" ilk → şeker', firstIngredientIsSugar('glucose syrup, sugar, gelatine'));
  check('"Buğday unu, şeker" → şeker ilk değil', !firstIngredientIsSugar('Buğday unu, şeker, palm yağı'));
  check('"Şekersiz kakao" → şeker değil', !firstIngredientIsSugar('Şekersiz kakao tozu, süt tozu'));
  const withNutri = computePureScanScore({ ingredientsText: eyoo, nutriments: { sugars_100g: 30, 'saturated-fat_100g': 10, salt_100g: 0.4 }, language: 'tr' });
  check('Besin verisi varsa şeker-ilk kuralı uygulanmaz (çift ceza yok)', withNutri && withNutri.factors.filter((f) => f.kind === 'sugar').length === 1);
}

// ── 4v) Eritme peynire yoğurt / ayran önerilmez ─────────────────────────
{
  const vache = { name: 'la vache qui rit', category: 'Processed cheese', tags: ['en:dairies', 'en:fermented-foods', 'en:fermented-milk-products', 'en:cheeses', 'en:processed-cheese'] };
  check('La vache qui rit → peynir ailesi', detectProductFamily(vache) === 'cheese');
  check('Peynire laktozsuz yoğurt önerilmez', !candidateMatchesScannedType(vache, { name: 'Pınar Denge Laktozsuz Yoğurt', category: 'Yogurt' }));
  check('Peynire ayran önerilmez', !candidateMatchesScannedType(vache, { name: '200 ml Yağlı Ayran', category: 'Dairy' }));
  check('Peynire üçgen peynir önerilir', candidateMatchesScannedType(vache, { name: 'Pınar Üçgen Peynir', category: 'Cheese' }));
  check('Ayran (fermente süt etiketi) yoğurt sayılmaz', detectProductFamily({ name: 'Ayran', tags: ['en:fermented-milk-products'] }) !== 'yogurt');
}

// ── 4w) OFF etiket listesinden türetilmiş "içindekiler" metni ───────────
{
  const dump = 'Oat Flakes, Cereal, Oat, Vegetable Oil, Wheat Flour, Sugar, Tr:Tam Buğday Unu, Seitan, Tr:Yer Fıstığı 3, Tr:Kabartıcılar, Tr:Palm, Dairy, Tr:Emülgatör';
  check('Etiket dökümü ("Tr:Palm, Dairy …") eksik sayılır', isPlaceholderIngredients(dump));
  check('Başında tek dil öneki olan gerçek liste eksik sayılmaz', !isPlaceholderIngredients('tr: Buğday unu, şeker, bitkisel yağ (palm), kakao, tuz'));
}

// ── 4x) Virgülle birleşmiş "… içerebilir" uyarısı (Toffifee) ──────────────
{
  const toffifee = 'Şeker, Bitkisel Yağlar (Palm, Shea), Fındık, Glukoz Şurubu, Yağsız Süt Tozu, Kakao Kitlesi, Tereyağı Yağı, Süt Ürünü, Emülgatör Lesitin (Soya), Tuz, Aroma, Badem, Fıstık Ve Diğer Kuruyemişler İçerebilir';
  check('Toffifee: yer fıstığı yalnızca iz', isTraceOnlyAllergen('peanuts', toffifee));
  check('Toffifee: fındık içerikte (iz değil)', !isTraceOnlyAllergen('tree_nuts', toffifee));
  check('Toffifee: süt içerikte (iz değil)', !isTraceOnlyAllergen('dairy', toffifee));
  check('Bağlaç yoksa son malzeme uyarıya taşınmaz', !isTraceOnlyAllergen('tree_nuts', 'Şeker, kakao, süt tozu, fındık içerebilir'));
}

// ── 4y) Enerji içeceğine bitkisel süt / meyve suyu önerilmez ─────────────
{
  const redbull = { name: 'Red Bull Energy Drink 250 ml', category: 'Energy drinks', tags: ['en:beverages', 'en:carbonated-drinks', 'en:energy-drinks', 'en:sweetened-beverages'] };
  check('Red Bull → gazlı içecek ailesi', detectProductFamily(redbull) === 'soft_drink');
  check('Enerji içeceğine yulaf içeceği önerilmez', !candidateMatchesScannedType(redbull, { name: 'Alpro Ohne Zucker Hafer', tags: ['en:plant-based-beverages', 'en:oat-based-drinks', 'en:plant-milks'] }));
  check('Enerji içeceğine portakal suyu önerilmez', !candidateMatchesScannedType(redbull, { name: 'Tropicana Suc de portocale, cu pulpa', tags: ['en:fruit-juices', 'en:orange-juices'] }));
}

// ── 4z) Amonyum fosfatidler (E442) fosfat katkısı değildir ──────────────
{
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('TR: "Amonyum Fosfatidler" fosfat değil', !ids('Emülgatörler (Mono ve digliseritler, Ayçiçek Lesitini, Amonyum Fosfatidler), Guar Kumu').includes('phosphate'));
  check('IT: "fosfatidi d\'ammonio" fosfat değil', !ids('emulsionanti: lecitina di soia, fosfatidi d\'ammonio').includes('phosphate'));
  check('EN: "ammonium phosphatides" fosfat değil', !ids('emulsifiers: ammonium phosphatides (E442)').includes('phosphate'));
  check('Gerçek fosfat hâlâ yakalanır', ids('Kabartma Tozu (Disodyum Difosfat), Trikalsiyum Fosfat').includes('phosphate'));
}

// ── 4aa) Adında "çikolatalı" geçen, ilk malzemesi su olan dondurma çikolata değildir ──
{
  const frigo = { name: 'Eti Alaska Frigo Sütlü Çikolatalı', category: 'Ice creams', ingredients: 'Milk Chocolate Dessert 80% [Su, Şeker, Bitkisel Yağ (Palm Yağı), Yağsız Süt Tozu]' };
  check('Alaska Frigo → çikolata değil', detectProductFamily(frigo) !== 'chocolate');
  check('Alaska Frigo kategoriyle → dondurma', detectProductFamily(frigo) === 'ice_cream');
  check('Gerçek çikolata hâlâ çikolata', detectProductFamily({ name: 'Eti Sütlü Çikolata', ingredients: 'Şeker, kakao yağı, süt tozu, kakao kitlesi' }) === 'chocolate');
}

// ── 4ab) Hindistan cevizi kuruyemiş değildir ────────────────────────────
{
  check('"Hindistancevizi" kuruyemiş değil', !textContainsAllergy('tree_nuts', 'Bitkisel Yağlar (Hindistancevizi Ve Palm)'));
  check('"hindistan cevizi yağı" kuruyemiş değil', !textContainsAllergy('tree_nuts', 'hindistan cevizi yağı, şeker'));
  check('Gerçek ceviz hâlâ kuruyemiş', textContainsAllergy('tree_nuts', 'Şeker, ceviz içi, un'));
  check('Hindistan cevizi + fındık → kuruyemiş', textContainsAllergy('tree_nuts', 'Hindistancevizi yağı, fındık'));
}

// ── 4ac) Şekerli sakız (Nutri-Score muaf) "İyi" olamaz ──────────────────
{
  const pembo = computePureScanScore({
    ingredientsText: 'Şeker, Sakız Mayası, Glukoz Şurubu, Nem Verici (Gliserol), Aroma Verici, Renklendirici (Betanin), Emülgatör (Ayçiçek Lesitini), Antioksidan (BHT)',
    novaGroup: 4,
    categoriesTags: ['en:confectioneries', 'en:chewing-gum'],
    nutriments: { sugars_100g: 70 },
    productName: 'Ülker Pembo Balonlu Sakız',
    language: 'tr',
  });
  check('Şekerli sakız → puan ≤ 49', pembo && pembo.score <= 49, `score=${pembo?.score}`);
  const sugarFree = computePureScanScore({
    ingredientsText: 'Tatlandırıcılar (sorbitol, ksilitol), sakız mayası, aroma',
    categoriesTags: ['en:chewing-gum'],
    language: 'tr',
  });
  check('Şekersiz sakız şeker-ilk kuralına takılmaz', sugarFree && !sugarFree.factors.some((f) => f.kind === 'sugar'));
}

// ── 4ad) Sunucu alerjen anahtar kelime taraması (glutensiz Gullón, kokos, maltitol) ──
{
  const gullon = 'Mısır Unu, Şekersiz Çikolata Damlaları %25 (Kakao Ezmesi, Tatlandırıcı: Maltitol (E965), Kakao Yağı, Emülgatör: Soya Lesitini (E322), Vanilya Aroması), Mısır Nişastası, Bitkisel Yağ (Yüksek Oleik Ayçiçeği) %19, Pirinç Unu, Soya Unu, Bitkisel Lif, Patates Nişastası, Tuz';
  const ids = scanAllergenKeywords(gullon);
  check('Glutensiz Gullón: gluten yok', !ids.has('gluten'), [...ids].join(','));
  check('Glutensiz Gullón: soya var', ids.has('soy'));
  check('Buğday unu hâlâ gluten', scanAllergenKeywords('Buğday unu, şeker').has('gluten'));
  check('"Un, şeker" (genel un) gluten', scanAllergenKeywords('Un, şeker, tuz').has('gluten'));
  check('Arpa maltı hâlâ gluten', scanAllergenKeywords('Şeker, arpa maltı ekstraktı').has('gluten'));
  check('"unsweetened cocoa" gluten değil', !scanAllergenKeywords('unsweetened cocoa, sugar').has('gluten'));
  check('Kakao yağı süt değil', !scanAllergenKeywords('Şeker, kakao yağı, kakao kitlesi').has('dairy'));
  check('Hindistancevizi kuruyemiş değil (sunucu)', !scanAllergenKeywords('Bitkisel Yağlar (Hindistancevizi Ve Palm)').has('tree_nuts'));
  check('"Pantotenik asit" balık değil', !scanAllergenKeywords('Vitaminler (Niasin, Pantotenik Asit)').has('fish'));
  check('"Ton balığı" balık', scanAllergenKeywords('Ton balığı, ayçiçek yağı, tuz').has('fish'));
  check('Ayçiçek lesitini soya değil (sunucu)', !scanAllergenKeywords('Emülgatör (Ayçiçek Lesitini)').has('soy'));
}

// ── 4ae) "Un (Mısır, Teff, Pirinç)" — parantezle belirtilmiş glutensiz un ─────
{
  const gerble = 'Un (Mısır %16, Teff %13,7, Pirinç %9,1), Şeker, Oleik Ayçiçek Yağı, Siyah Çikolata Parçacıkları %9,1 (Kakao Hamuru, Şeker, Kakao Yağı, Emülgatör: Lesitin (Soya)), Tapioka Nişastası, Glukoz Şurubu, Hindiba Lifleri, Aroma, Kabartma Tozları (Sitrik Asit, Potasyum Karbonatlar), Kıvam Artırıcı: Ksantan Zamkı, Pirinç Nişastası, Tuz';
  check('Gerblé glutensiz: textContainsAllergy gluten yok', !textContainsAllergy('gluten', gerble));
  check('Gerblé glutensiz: sunucu taraması gluten yok', !scanAllergenKeywords(gerble).has('gluten'));
  check('FR "farine (riz, maïs)" gluten yok', !textContainsAllergy('gluten', 'farine (riz, maïs), sucre'));
  check('"Un (buğday, mısır)" hâlâ gluten', textContainsAllergy('gluten', 'Un (buğday, mısır), şeker') && scanAllergenKeywords('Un (buğday, mısır), şeker').has('gluten'));
  check('"flour (wheat)" hâlâ gluten', scanAllergenKeywords('flour (wheat), sugar').has('gluten'));
}

// ── 4af) "Dana jambon" / "hindi salam" domuz değildir ────────────────────
{
  const n = (x) => neutraliseNonPorkMeatForHalal(x).toLowerCase();
  check('"Dana Jambon" → jambon kalmaz', !/jambon/.test(n('Mozzarella Peyniri, Dana Jambon, Mantar')));
  check('"Hindi Salam" → salam kalmaz', !/salam/.test(n('Hindi Salam, Tuz')));
  check('"jambon de dinde" → jambon kalmaz', !/jambon/.test(n('jambon de dinde, sel')));
  check('"turkey ham" → ham kalmaz', !/\bham\b/.test(n('turkey ham, water')));
  check('"Sığır eti sucuk" → sucuk kalmaz', !/sucuk/.test(n('Sığır eti sucuk, baharat')));
  check('Düz "jambon" (domuz) korunur', /jambon/.test(n('Farine de blé, jambon, fromage')));
  check('"smoked ham" korunur', /ham/.test(n('smoked ham, salt')));
  check('"Schweineschinken" korunur', /schinken/.test(n('Schweineschinken, Salz')));
}

// ── 4ag) Çince/İngilizce test kayıtları ("实验-Ingredients-EN") ────────────
{
  check('"实验-Ingredients-EN" eksik sayılır', isPlaceholderIngredients('实验-Ingredients-EN'));
  check('"Test-Ingredients-FR" eksik sayılır', isPlaceholderIngredients('Test-Ingredients-FR'));
  check('"Deney-İçindekiler-EN" hâlâ eksik', isPlaceholderIngredients('Deney-İçindekiler-EN'));
  check('Gerçek kısa liste etkilenmez', !isPlaceholderIngredients('Buğday unu, şeker, kakao, tuz'));
  check('"Test" ile başlamayan gerçek EN liste etkilenmez', !isPlaceholderIngredients('Wheat flour, sugar, palm oil, cocoa'));
}

// ── 4ah) Sodyum benzoat tek başına da uyarı verir; C vitaminiyle birleşik uyarı ──
{
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  const mogu = 'Su %71,92, Nata De Coco %15, Fruktoz %7, Şeker %5,8, Asitlik Düzenleyicileri (Kalsiyum Laktat, Sitrik Asit), Koruyucu (Sodyum Benzoat), Yapay Renk (Brilliant Blue FCF)';
  check('Mogu Mogu: sodyum benzoat yakalanır', ids(mogu).includes('benzoate'));
  check('Star mayonez: "Koruyucu (E202, E211)" benzoat yakalanır', ids('Soya Yağı, Su, Sofra Sirkesi, Yumurta Sarısı, Hardal, Tuz, Kıvam Artırıcılar (E412, E415), Koruyucu (E202, E211), Ve Antioksidan: E330. * Sülfit İçerir').includes('benzoate'));
  check('E211 kodu yakalanır', ids('water, sugar, preservative (E211)').includes('benzoate'));
  const combo = ids('Su, şeker, sodyum benzoat, askorbik asit');
  check('Benzoat + C vitamini → yalnızca birleşik uyarı', combo.includes('benzoate_ascorbate') && !combo.includes('benzoate'));
  check('Potasyum sorbat benzoat sayılmaz', !ids('Su, şeker, potasyum sorbat').includes('benzoate'));
}

// ── 4ai) Balık yumurtası (tarama, havyar) yumurta alerjeni değildir ───────
{
  const tarama = 'Ayçiçek Yağı, Yaban Morina Yumurtası Füme %36,5, Süt, Ekmek (Buğday Unu, Su, Tuz, Maya, Buğday Gluteni), Tuz';
  check('Tarama: yumurta alerjeni yok', !textContainsAllergy('eggs', tarama) && !scanAllergenKeywords(tarama).has('eggs'));
  check('FR "oeufs de cabillaud" yumurta değil', !textContainsAllergy('eggs', 'huile de colza, oeufs de cabillaud fumés 30%, sel'));
  check('Tarama + gerçek yumurta → yumurta var', textContainsAllergy('eggs', 'morina yumurtası, yumurta sarısı, tuz'));
  check('Tarama: balık alerjeni var', textContainsAllergy('fish', tarama) && scanAllergenKeywords(tarama).has('fish'));
  for (const t of ['oeufs de cabillaud fumés', 'Ton Balığı (%60)', 'hamsi', 'Thunfischfilet', 'tonno all\'olio', 'somon füme', 'havyar']) {
    check(`Balık türü tanınır: ${t}`, textContainsAllergy('fish', t));
  }
  for (const t of ['tonik su', 'beurre, sucre', 'colinabo', 'Thonon eau minérale']) {
    check(`Balık yanlış pozitif yok: ${t}`, !textContainsAllergy('fish', t) && !scanAllergenKeywords(t).has('fish'));
  }
}

// ── 4aj2) Katkı adları: Portekizce, İtalyanca, Rusça, Lehçe; INS ve Kiril "Е" kodları ──
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  check('PT "corante caramelo IV" → caramel_iv', ids('água gaseificada, corante caramelo IV').includes('caramel_iv'));
  check('"INS 150d" → caramel_iv', ids('corante INS 150d').includes('caramel_iv'));
  check('RU "Е211" (Kiril) → benzoate', ids('консервант Е211').includes('benzoate'));
  check('RU "бензоат натрия" → benzoate', ids('консервант бензоат натрия').includes('benzoate'));
  check('PT "carragena" → carrageenan', ids('espessante carragena').includes('carrageenan'));
  check('IT "disolfito di potassio" → sulfite', ids('conservante: disolfito di potassio').includes('sulfite'));
  check('PT "gordura vegetal de palma" → palm_oil', ids('gordura vegetal de palma').includes('palm_oil'));
  check('PL "olej palmowy" / RU "масло пальмовое" → palm_oil', ids('olej palmowy').includes('palm_oil') && ids('масло пальмовое').includes('palm_oil'));
  check('ES "sin gluten" katkı kodu sayılmaz', ids('sin gluten, sin 100% azúcar').length === 0);
}

// ── 4aj3) Denetim 7: Rumence, Yunanca, Bulgarca, Ukraynaca, Tayca etiketler ──
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('Bikarbonat hidrojene yağ sayılmaz', !ids('kabartıcılar (amonyum hidrojene karbonat, sodyum hidrojene karbonat)').includes('hydrogenated_unspecified')
    && ids('hidrojene bitkisel yağ').includes('hydrogenated_unspecified'));
  check('"Kakao Likörü" / "hidrojene karbonat" çevirisi düzeltilir', /Kakao Kitlesi/.test(fixSplitDecimals('Kakao Likörü, şeker')) && /amonyum Bikarbonat/i.test(fixSplitDecimals('amonyum hidrojene karbonat')));
  check('Yunan "Ε621", BHT, fosfat, palm yağı', ['msg', 'bht', 'phosphate', 'palm_oil'].every((id) => ids('Ε621, βουτυλο-υδροξυτολουόλιο, τριφωσφορικο νατριο, φοινικέλαιο').includes(id)));
  check('RO "caramel cu sulfat de amoniu" / "sucraloză"', ids('colorant (caramel cu sulfat de amoniu), îndulcitor (sucraloză)').includes('caramel_iv') && ids('sucraloză').includes('sucralose'));
  check('UA/BG palm yağları', ids('олія пальмоядрова, олія пальмова').includes('palm_kernel_oil') && ids('растително масло (палмово масло)').includes('palm_oil'));
  const comboTr = applyHarmfulSafetyNet('koruyucu (sodyum benzoat), askorbik asit', [], 'tr').map((h) => h.evidence_id);
  check('Benzoat + C vitamini birleşik uyarısı güvenlik ağında kaybolmaz', comboTr.includes('benzoate_ascorbate'));
  check('"Licor de cacao" / "cocoa liquor" kesin haram değil', halal('Chocolate 80', 'Cacao (Licor de Cacao y Manteca de Cacao), Cocoa Liquor').length === 0);
  check('RO "oțet din alcool" kesin haram değil', halal('Sos', 'mustar (apa, otet din alcool, zahar)').length === 0);
  check('Tayca "เนื้อหมู" kesin haram', halal('NH Foods', 'เนื้อหมู 82.00%, น้ำ 15.00%').length > 0);
  check('Yunanca / İsveççe / Ukraynaca domuz', halal('X', 'χοιρινό κρέας').length > 0 && halal('X', 'fläskkött, salt').length > 0 && halal('X', 'смалець').length > 0);
  check('Korece "맥주효모" (bira mayası) kesin haram değil', halal('X', '밀가루, 맥주효모').length === 0);
  check('Yunanca / Tayca / Rumence çevrilmemiş metin bulunur', findUntranslatedSnippets('Αλεύρι σίτου, αλάτι').length > 0
    && findUntranslatedSnippets('เนื้อหมู').length > 0 && findUntranslatedSnippets('sare iodată, ulei de palmier').length > 0);
  check('Türkçe metin yabancı sayılmaz', findUntranslatedSnippets('Buğday unu, şeker, palm yağı, tuz, süt tozu, yumurta, ve aroma vericiler').length === 0);
  check('Sülfit alerjeni: PT/ES/TR', textContainsAllergy('sulfites', 'antioxidante (metabissulfito de sódio)') && textContainsAllergy('sulfites', 'sodyum metabisülfit'));
  check('ES "frutos con cáscara" kabuklu yemiş', textContainsAllergy('tree_nuts', 'puede contener frutos con cáscara'));
}

// ── 4aj4) Denetim 8 ──
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  check('Hardal unu gluten değil', !textContainsAllergy('gluten', 'su, sirke, öğütülmüş hardal, hardal unu, tuz') && textContainsAllergy('gluten', 'buğday unu, tuz'));
  check('EN "mustard flour" gluten değil', !textContainsAllergy('gluten', 'water, vinegar, mustard flour, salt'));
  check('Muskat cevizi kuruyemiş değil', !textContainsAllergy('tree_nuts', 'karabiber, muskat cevizi, tuz') && textContainsAllergy('tree_nuts', 'ceviz, tuz'));
  check('"β-karoten" çevrilmemiş sayılmaz', findUntranslatedSnippets('renklendirici: β-karoten (provitamin A), α-tokoferol').length === 0);
  check('FR "huile de noyau de palme" → palm çekirdeği', ids('huile de noyau de palme hydrogéné').includes('palm_kernel_oil'));
  check('RU "сироп глюкозно-фруктозный" → HFCS', ids('сироп глюкозно-фруктозный').includes('hfcs'));
  check('RU "При производстве не использовались орехи…" iz kısmı', /орехи/.test(splitTraceText('Томат, соль. При производстве не использовались орехи, арахис.').traces));
}

// ── 4aj5) Denetim 9: Arapça rakamlar, İspanyolca boya adları, Bulgarca palm, olumsuz ifadeler ──
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('Arapça "إي ٤٦٦" → E466, "إي ٢١١ + إي ٣٠٠" → benzoat + C', ids('عوامل مثبتة: إي٤٦٦، عامل ضد الأكسدة: إي ٣٠٠، عوامل حافظة إي ٢١١').includes('cmc')
    && ids('إي ٣٠٠ ، عوامل حافظة إي ٢١١').includes('benzoate_ascorbate'));
  check('ES "rojo 40" / "amarillo 5" boyaları', ids('color rojo 40 certificado').includes('allura_red') && ids('amarillo 5').includes('tartrazine'));
  check('BG "мазнини-палмова" → palm yağı', ids('растителни мазнини (мазнини-палмова, ший)').includes('palm_oil'));
  const trSrc = 'Buğday unu, şeker, bitkisel yağ (palm), kakao tozu, tuz, emülgatör (soya lesitini), aroma verici';
  check('Türkçe kaynak çevrilmemiş sayılmaz', !isMostlyUntranslated(trSrc, trSrc, findUntranslatedSnippets(trSrc)));
  const es = 'SEMOLA DE TRIGO, SULFATO FERROSO, NIACINA, TIAMINA, RIBOFLAVINA Y ACIDO FOLICO, SAL YODADA, TOMATE EN POLVO, FÉCULA DE MAIZ, GRASA DE RES, AZUCAR, GLUTAMATO MONOSODICO';
  check('İspanyolca liste olduğu gibi dönerse yakalanır', isMostlyUntranslated(es.replace('FÉCULA DE MAIZ', 'MISIR NIŞASTASI'), es, findUntranslatedSnippets(es)));
  const bg = 'захар, нехидрогенирани растителни мазнини, фъстъци, пшенично брашно, какао на прах';
  check('Bulgarca transliterasyon yakalanır', isMostlyUntranslated('zahar, nehidrogenirani rastitelni mazhini, fastatsi, pshenichno brashno, kakao na prah', bg, []));
  check('Gerçek Türkçe çeviri yakalanmaz', !isMostlyUntranslated('şeker, hidrojene edilmemiş bitkisel yağlar, yer fıstığı, buğday unu, kakao tozu', bg, []));
  check('"without any lard" kesin haram değil', halal('Choco', 'Wheat flour, sugar. Produced without any lard or alcohol.').length === 0);
}

// ── 4ak) Domuza benzeyen ama domuz olmayan ifadeler ─────────────────────
{
  const words = (x) => neutraliseNotPorkPhrases(x).toLowerCase().split(/[^a-z0-9çğıöşü]+/).filter(Boolean);
  check('"Ham Kakao Tozu" → ham kelimesi kalmaz', !words('Şeker, Ham Kakao Tozu, Fındık').includes('ham'));
  check('"ham badem, ham bal" → ham kalmaz', !words('ham badem, ham bal').includes('ham'));
  check('"manteca de cacao" → manteca kalmaz', !words('azúcar, manteca de cacao, leche').includes('manteca'));
  check('İngilizce "smoked ham" korunur', words('Smoked Ham (pork), water, salt').includes('ham'));
  check('"manteca de cerdo" korunur', words('harina, manteca de cerdo').includes('manteca'));
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('"No pork, no lard" kesin haram değil', halal("Lay's Klasik", 'Patates, bitkisel yağ, tuz. No pork, no lard.').length === 0);
  check('"Free from pork and lard" kesin haram değil', halal('Chips', 'Potatoes, sunflower oil, salt. Free from pork and lard').length === 0);
  check('"Domuz ürünü ve alkol içermez" kesin haram değil', halal('Cips', 'Patates, ayçiçek yağı, tuz. Domuz ürünü ve alkol içermez.').length === 0);
  check('"Domuz yağı içermemektedir" kesin haram değil', halal('Bisküvi', 'Un, şeker, domuz yağı içermemektedir').length === 0);
  check('"does not contain pork or alcohol" kesin haram değil', halal('Snack', 'Corn, salt. Does not contain pork or alcohol.').length === 0);
  check('"sans porc" / "ohne Schweinefleisch" / "sin cerdo" kesin haram değil', halal('X', 'sans porc. ohne Schweinefleisch. sin cerdo.').length === 0);
  check('"pork-free" / "без свинины" kesin haram değil', halal('X', 'pork-free sausage, без свинины').length === 0);
  check('Olumsuz ifade + gerçek domuz: yine yakalanır', halal('Salami', 'Pork, salt, spices. No alcohol.').includes('pork'));
  check('Olumsuz ifade + gerçek alkol: yine yakalanır', halal('Cake', 'Flour, rum, sugar. No pork.').includes('rum'));
  check('"Domuz yağı, tuz. Gluten içermez" domuz yağını silmez', halal('X', 'Un, domuz yağı, tuz. Gluten içermez').length > 0);
  check('"lievito di birra" / "bira mayası" kesin haram değil', halal('B-ready', 'farina di frumento, lievito di birra, sale').length === 0 && halal('Ekmek', 'Un, su, bira mayası, tuz').length === 0 && halal('Pain', 'farine, levure de bière').length === 0);
  check('Gerçek bira (birra) yine kesin haram', halal('Pastella', 'farina, birra, sale').includes('birra'));
  check('Arjantin "manteca" (tereyağı) kesin haram değil', halal('Galletas', 'harina de trigo, azúcar, manteca, huevo').length === 0);
  check('"manteca de cerdo" yine kesin haram', halal('Galletas', 'harina, manteca de cerdo').includes('cerdo'));
  check('FR "arôme rhum" / RU "шпик" kesin haram', halal('BN', 'farine, arôme rhum').includes('rhum') && halal('Сосиски', 'свинина, шпик, соль').length > 0);
}

// ── 4al) "Contient éventuellement" = içerebilir ───────────────────────
{
  const fr = 'Eau, carottes 10%, pommes de terre, céleri rave, lactosérum (lait), arôme. Contient éventuellement : gluten, moutarde, œuf, soja.';
  const { main, traces } = splitTraceText(fr);
  check('FR "Contient éventuellement" iz kısmına ayrılır', /gluten/.test(traces) && !/gluten/.test(main));
  check('FR "Contient éventuellement": gluten iz-only', isTraceOnlyAllergen('gluten', fr));
  check('FR "Contient éventuellement": süt asıl içerik', !isTraceOnlyAllergen('dairy', fr));
}

// ── 4am) Aynı kanıtlı maddeler tek kartta ──────────────────────────────
{
  const { groupHarmfulForDisplay } = await load('harmfulKeywords');
  const list = applyHarmfulSafetyNet('Dekstroz, Sitrik Asit, Red 40 Lake, Yellow 5 Lake, Yellow 6 Lake, aspartam', [], 'tr');
  const grouped = groupHarmfulForDisplay(list);
  const dyes = grouped.find((g) => /E129/.test(g.name) && /E102/.test(g.name) && /E110/.test(g.name));
  check('Southampton boyaları tek kartta', !!dyes && grouped.length === list.length - 2);
  check('Farklı kanıtlı madde ayrı kalır (aspartam)', grouped.some((g) => /E951/.test(g.name) && !/E129/.test(g.name)));
}

// ── 4an) Vegan / vejetaryen: çok dilli ───────────────────────────────
{
  check('Vegan: TR "Jelatin" yakalanır', findDietViolations('vegan', 'şeker, glikoz şurubu, jelatin (sığır)').length > 0);
  check('Vegan: TR "Bal" yakalanır, "balık" ayrı', findDietViolations('vegan', 'yulaf, bal, tuz').includes('bal'));
  check('Vejetaryen: "balık" yakalanır', findDietViolations('vegetarian', 'su, balık, tuz').includes('balık'));
  check('Vegan: "Şekerleme Parlatması" (şellak) yakalanır', findDietViolations('vegan', 'Şeker, Mısır Nişastası, Şekerleme Parlatması, Karnauba Mumu').length > 0);
  check('Vegan: İngilizce kanonik metin de taranır', findDietViolations('vegan', 'Şeker, Parlatıcı', 'sugar, shellac').includes('shellac'));
  check('Vegan: hindistancevizi sütü / kakao yağı ihlal değil', findDietViolations('vegan', 'Şeker, Kakao Yağı, Hindistan Cevizi Sütü, coconut milk, cocoa butter, peanut butter').length === 0);
  check('Vegan: "Badem Sütü" ihlal değil', findDietViolations('vegan', 'Su, badem sütü, tuz').length === 0);
  check('Vegan: gerçek süt yine yakalanır', findDietViolations('vegan', 'kakao yağı, süt tozu').includes('süt tozu'));
  check('Vejetaryen: süt/yumurta ihlal değil', findDietViolations('vegetarian', 'süt, yumurta, bal').length === 0);
}

// ── 4ao) Puan, karttaki doğrulanmış katkıları da sayar ─────────────────
{
  const text = 'Buğday Unu, Bitkisel Yağ (Palm Yağı, Antioksidan E319), Tuz, Aroma Artırıcı 2627, E631, Şeker';
  const card = [{ name: 'Monosodyum Glutamat (E621)', evidence_id: 'msg' }];
  const s1 = computePureScanScore({ ingredientsText: text, nutriscoreGrade: 'd', language: 'tr', reportedHarmful: card });
  check('Kartta MSG varsa puan da MSG sayar', s1.factors.some((f) => f.kind === 'additive' && /E621/.test(f.name)));
  const s2 = computePureScanScore({ ingredientsText: text, nutriscoreGrade: 'd', language: 'tr', reportedHarmful: [{ name: 'Palm', evidence_id: 'palm_oil' }] });
  check('Aynı madde iki kez sayılmaz', s2.factors.filter((f) => f.kind === 'additive' && /Palm/i.test(f.name)).length === 1);
  const s3 = computePureScanScore({ ingredientsText: 'su, sodyum benzoat, askorbik asit', language: 'tr', reportedHarmful: [{ name: 'Benzoat', evidence_id: 'benzoate' }] });
  check('Benzoat + C vitamini varken tek benzoat ayrıca sayılmaz', s3.factors.filter((f) => f.kind === 'additive').length === 1);
}

// ── 4ap) Alkolsüz bira: kesin haram değil, şüpheli ─────────────────────
{
  const ing = 'Su, Arpa Maltı, Karbonik Asit, Doğal Aromalar, Şerbetçi Otu Aroması, Şerbetçi Otu';
  check('Carlsberg 0.0 Lager Beer → alkolsüz', isAlcoholFreeDrink('Carlsberg 0.0 Lager Beer', ing));
  check('Efes Alkolsüz Bira → alkolsüz', isAlcoholFreeDrink('Efes Alkolsüz Bira', ing));
  check('Heineken 0.0% → alkolsüz', isAlcoholFreeDrink('Heineken 0.0%', 'water, barley malt, hops'));
  check('Normal bira → alkolsüz değil', !isAlcoholFreeDrink('Efes Pilsen', ing));
  check('"%0,0 şeker" + alkol bileşeni → alkolsüz sayılmaz', !isAlcoholFreeDrink('Likör %0,0 şeker', 'şeker, alkol, su'));
  check('5,0% bira alkolsüz sayılmaz', !isAlcoholFreeDrink('Lager 5,0%', 'water, malt, hops'));
}

// ── 4aq) Kaynağı yazmayan emülgatörler helal açısından şüpheli ─────────
{
  check('Tosti: E471, E482 kaynaksız', findUnsourcedEmulsifiers('Buğday Unu, Su, Emülgatörler (E471, E482), Aroma').length === 2);
  check('Cappuccino: sodyum stearoil laktilat kaynaksız', findUnsourcedEmulsifiers('Şeker, Sodyum Stearoyl-2-Laktilat, Yağsız Süt Tozu').length === 1 && findUnsourcedEmulsifiers('sugar, sodium stearoyl lactylate').length === 1);
  check('Maxwell: "Mono- Ve Digliseritler" kaynaksız', findUnsourcedEmulsifiers('Dipotasyum Fosfat, Mono- Ve Digliseritler, Yapay Aroma').length === 1);
  check('"E471 (bitkisel kaynaklı)" şüpheli değil', findUnsourcedEmulsifiers('Emülgatör: E471 (bitkisel kaynaklı), tuz').length === 0);
  check('"vegetable mono- and diglycerides" şüpheli değil', findUnsourcedEmulsifiers('sugar, vegetable mono- and diglycerides, salt').length === 0);
  check('Soya lesitini (E322) emülgatör listesinde yok', findUnsourcedEmulsifiers('şeker, emülgatör (soya lesitini E322)').length === 0);
  check('E476 (PGPR, hint yağı) şüpheli sayılmaz', findUnsourcedEmulsifiers('şeker, kakao yağı, emülgatör (soya lesitini, E476)').length === 0);
  check('"gliserol" kaynaksız', findUnsourcedEmulsifiers('Sorbitol, Sakız Bazı, Gliserol, Aspartam').length === 1);
}

// ── 4ar) Bebek maması: fosfat uyarısı yok, Nutri-Score / NOVA cezası yok ──
{
  const ing = 'Su, Süt Bazlı Karışım (Yağsız Süt, Laktoz), Bitkisel Yağlar, Kalsiyum Fosfat, Potasyum Klorür, C Vitamini';
  const ctx = 'Nutricia Aptamil 1 en:baby-milks en:infant-formulas';
  check('Aptamil: kalsiyum fosfat katkı uyarısı değil', !detectHarmfulMatches(ing, ctx).some((m) => m.id === 'phosphate'));
  check('Aynı metin normal üründe fosfat uyarısı verir', detectHarmfulMatches(ing, 'Kakaolu Süt').some((m) => m.id === 'phosphate'));
  const sc = computePureScanScore({ ingredientsText: ing, novaGroup: 4, nutriments: { 'energy-kj_100g': 280, sugars_100g: 7, 'saturated-fat_100g': 1, salt_100g: 0.05 }, productName: 'Nutricia Aptamil 1', categoriesTags: ['en:baby-milks'], reportedHarmful: [{ evidence_id: 'phosphate' }] });
  check('Bebek maması: Nutri-Score / NOVA / fosfat kesintisi yok', sc.factors.length === 0 && sc.score === 100);
  check('Bebek maması adı (TR) tanınır', isNutriScoreExempt([], 'Bebelac Devam Sütü 2'));
}

// ── 4as) Alkol / damıtılmış sirke alkol sayılmaz ───────────────────────
{
  const n = (x) => neutraliseVinegarForHalal(x).toLowerCase();
  check('"Alkol Sirke" → sirke', !/alkol/.test(n('Malt Sirke (Arpa), Alkol Sirke, Melas, Şeker')));
  check('"spirit vinegar" → sirke', !/spirit/.test(n('malt vinegar (barley), spirit vinegar, molasses')));
  check('"Branntweinessig" → sirke', !/branntwein/.test(n('Wasser, Branntweinessig, Zucker')));
  check('"vinaigre d\'alcool" → sirke', !/alcool/.test(n("eau, vinaigre d'alcool, sel")));
  check('Gerçek alkol korunur', /alkol/.test(n('Su, Etil Alkol, Aroma')));
}

// ── 4au) Kesin helal ihlali (tam ve temel sonuç sayfası ortak) ─────────
{
  const tiramisu = findDefiniteReligiousViolations('halal', 'Coles Classic Italian Tiramisu', 'Mascarpone Mousse (69%) [Skimmed Milk, Alcohol (2.6%), Marsala Wine (2.2%)], Coffee Soak (20%) [Water, Alcohol]');
  check('Tiramisu: alkol ve şarap kesin haram', tiramisu.includes('alcohol') && tiramisu.includes('wine'), JSON.stringify(tiramisu));
  check('Şarap sirkesi kesin haram değil', findDefiniteReligiousViolations('halal', 'Turşu', 'Salatalık, su, şarap sirkesi, tuz').length === 0);
  check('Alkolsüz bira kesin haram değil', findDefiniteReligiousViolations('halal', 'Heineken 0.0 alcohol free beer', 'Water, barley malt, hops').length === 0);
  check('Domuz jelatini kesin haram', findDefiniteReligiousViolations('halal', 'Jelly', 'Sugar, pork gelatin').includes('pork'));
  check('İtalyanca "carne suina" kesin haram', findDefiniteReligiousViolations('halal', 'Wurstel Primia', 'Carne separata meccanicamente di pollo, carne suina, acqua, sale').length > 0);
  check('Rusça "свинина" kesin haram', findDefiniteReligiousViolations('halal', 'Сосиски', 'Свинина, вода, соль').length > 0);
  check('Büyük harfli "WINE" kesin haram', findDefiniteReligiousViolations('halal', 'Sauce', 'TOMATOES, RED WINE, SALT').includes('red wine'));
  check('Rusça "спиртовой уксус" alkol sayılmaz', findDefiniteReligiousViolations('halal', 'Кетчуп', 'томаты, сахар, уксус спиртовой, соль').length === 0);
  check('Lehçe "ocet spirytusowy" alkol sayılmaz', findDefiniteReligiousViolations('halal', 'Ketchup', 'pomidory, cukier, ocet spirytusowy, sól').length === 0);
  check('Aksanlı "jamón" yakalanır', findDefiniteReligiousViolations('halal', 'Bocadillo', 'pan, jamón serrano').length > 0);
  check('Profil yoksa kontrol yok', findDefiniteReligiousViolations('none', 'Wine', 'wine').length === 0);
}

// ── 4av) Aspartam → fenilketonüri (PKU) uyarısı ─────────
{
  check('Aspartam → PKU uyarısı', containsPhenylalanineSource('Su, Şeker, Aspartam, Asesülfam K'));
  check('E951 → PKU uyarısı', containsPhenylalanineSource('water, sweeteners (e951, e950)'));
  check('OFF etiketi en:e962 → PKU uyarısı', containsPhenylalanineSource('', ['en:e962']));
  check('Sukraloz → PKU uyarısı yok', !containsPhenylalanineSource('Su, sukraloz (E955), asesülfam K'));
  check('"Aspartame-free" → PKU uyarısı yok', !containsPhenylalanineSource('Sugar free, aspartame-free, sucralose'));
  check('E9510 gibi sayı eşleşmez', !containsPhenylalanineSource('code e9510'));
}

// ── 4aw) Yarıda kesilmiş içerik listesi ─────────
{
  check('"EMÜLGATÖR (MONO-AND" → yarım liste', isTruncatedIngredientList('SU, Tam Süt Tozu, Şekerli Yoğunlaştırılmış Süt (Çiğ İnek Sütü, Şeker, Laktoz), ŞEKER, EMÜLGATÖR (MONO-AND'));
  check('")))" ile biten dengesiz liste yarım sayılmaz', !isTruncatedIngredientList('Buğday Unu, Dolgu (Şeker, Emülgatör (Ayçiçeği Lesitini, Tuz, Emülgatör (Lesitin, Antioksidan (Sodyum Metabisülfit)))'));
  check('Bağlaçla biten liste → yarım', isTruncatedIngredientList('Water, sugar, milk powder, salt and'));
  check('Virgülle biten liste → yarım', isTruncatedIngredientList('Su, şeker, süt tozu, tuz,'));
  check('Tam liste yarım sayılmaz', !isTruncatedIngredientList('Su, şeker, süt tozu (%10), tuz.'));
  check('Noktayla biten tam liste yarım sayılmaz', !isTruncatedIngredientList('Water, sugar, emulsifier (mono- and diglycerides), salt.'));
  check('"vitamin E" ile biten liste yarım sayılmaz', !isTruncatedIngredientList('Sunflower oil, vitamin A, vitamin E'));
  check('"…içerebilir" ile biten liste yarım sayılmaz', !isTruncatedIngredientList('Un, şeker, kakao. Eser miktarda fındık içerebilir'));
}

// ── 4ax) Türkçe sonuçta çevrilmeden kalan parçalar ─────────
{
  check('İngilizce alerjen cümlesi bulunur', findUntranslatedSnippets('Hindi göğüs eti, tuz, kolza yağı, May contain traces of mustard').length > 0);
  check('Almanca parça bulunur', findUntranslatedSnippets('Domates, şeker, Gewürz- und Kräuterextrakte (Sellerie)').length > 0);
  check('Kiril harf bulunur', findUntranslatedSnippets('Şeker, сахар, süt').length > 0);
  check('Temiz Türkçe liste boş döner', findUntranslatedSnippets('Su, şeker, ayçiçeği yağı, mayalı hamur, kakao tozu (%5), tuz, aroma vericiler').length === 0);
}

// ── 4at) Yalnızca alerjen yazılmış içerik listesi eksiktir ─────────────
{
  check('"Yumurta, Hamsi, Süt" → eksik liste', isAllergenOnlyIngredientList('Yumurta, Hamsi, Süt'));
  check('"egg, anchovies and milk" → eksik liste', isAllergenOnlyIngredientList('egg, anchovies and milk'));
  check('Gerçek liste eksik sayılmaz', !isAllergenOnlyIngredientList('Ayçiçek yağı, su, yumurta sarısı, sirke, hamsi, tuz'));
  check('Tek malzemeli ürün (süt) eksik sayılmaz', !isAllergenOnlyIngredientList('Süt'));
  const sc = computePureScanScore({ ingredientsText: 'Yumurta, Hamsi, Süt', nutriscoreGrade: 'd', language: 'tr' });
  check('Puan kartı eksik listeyi bildirir', sc.incompleteIngredients === true);
}

// ── 4aj) İşlenmiş et (IARC Grup 1) — nitrit olmasa da ─────────────────
{
  const { isProcessedMeatProduct, harmfulProductContext } = await load('harmfulKeywords');
  const ids = (text, ctx) => detectHarmfulMatches(text, ctx).map((m) => m.id);
  const pirates = 'Domuz Eti, Su, Tuz, Glukoz, Baharatlar, Hayvansal Protein, Aroma Vericiler, Kurutulmuş Acerola';
  check('Pirates Pork sausages → işlenmiş et', ids(pirates, 'Pirates Pork sausages').includes('processed_meat'));
  check('Sucuk (ad) → işlenmiş et', isProcessedMeatProduct('Kasap Sucuk', 'Dana eti, iç yağı, tuz, sarımsak, baharat'));
  check('Hindi füme → işlenmiş et', isProcessedMeatProduct('Pınar Hindi Füme', 'Hindi göğüs eti, su, tuz'));
  check('OFF kategori en:sausages → işlenmiş et', isProcessedMeatProduct(harmfulProductContext({ name: 'Wiener', categories_tags: ['en:meats', 'en:sausages'] }), 'Schweinefleisch, Speck, Salz'));
  check('Bratwurst (bileşik) → işlenmiş et', isProcessedMeatProduct('Thüringer Rostbratwurst', 'Schweinefleisch 85%, Salz, Gewürze'));
  check('Saucisson + huile végétale → işlenmiş et', isProcessedMeatProduct('Saucisson sec', 'viande de porc, sel, huile végétale, poivre'));
  check('Nitrit varsa yalnızca nitrit kartı', (() => { const r = ids('Dana eti, tuz, sodyum nitrit (E250)', 'Dana Sucuk'); return r.includes('nitrite') && !r.includes('processed_meat'); })());
  check('Vegan sosis → işlenmiş et değil', !isProcessedMeatProduct('Vegan Sausages', 'Su, bezelye proteini, ayçiçek yağı, tuz'));
  check('Bitki bazlı sucuk → değil', !isProcessedMeatProduct('Bitki Bazlı Sucuk', 'Su, soya proteini, hindistancevizi yağı'));
  check('Salamura zeytin → değil', !isProcessedMeatProduct('Salamura Siyah Zeytin', 'Zeytin, su, tuz'));
  check('Knäckebrot → değil', !isProcessedMeatProduct('Wasa Knäckebrot', 'Roggenvollkornmehl, Salz'));
  check('Sosisli ekmeği (et yok) → değil', !isProcessedMeatProduct('Sosisli Sandviç Ekmeği', 'Buğday unu, su, maya, şeker, tuz'));
  check('Taze tavuk göğsü → değil', !isProcessedMeatProduct('Tavuk Göğüs Fileto', 'Tavuk göğüs eti'));
  check('Bağlam yoksa uyarı yok (geriye uyum)', !ids(pirates).includes('processed_meat'));
  const wicked = 'Tavuk, Pepperjack Peyniri (Süt, Krema, Tuz, Sodyum Fosfat, Enzimler), Doğal Aroma, Deniz Tuzu, Kültürlenmiş Kereviz Tozu, Baharatlar, Sığır Kollajen Kılıfı';
  check('Kültürlenmiş kereviz tozu + tavuk → işlenmiş et (ad tanınmasa da)', ids(wicked).includes('processed_meat'));
  check('Snack stick adı → işlenmiş et', isProcessedMeatProduct('Wicked Cutz Buffalo chicken snack stick', 'chicken, salt'));
  check('Sebze çorbası + kereviz tozu → değil', !ids('Eau, carottes, poireaux, céleri en poudre, sel et poivre').includes('processed_meat'));
  check('Kültürlenmiş kereviz + "sel et poivre" (et yok) → değil', !ids('légumes, cultured celery powder, sel et poivre').includes('processed_meat'));
  const net = applyHarmfulSafetyNet(pirates, [], 'tr', '', 'Pirates Pork sausages');
  check('Güvenlik ağı: Türkçe ad + kanıt', net.length === 1 && net[0].name === 'İşlenmiş Et (IARC Grup 1)' && net[0].level === 'regulatory');
  check('Picnic: etikette olmayan, yapay zekânın eklediği fosfat gösterilmez', !applyHarmfulSafetyNet('Şeker, Palm Yağı, Emülgatörler (Soya Lesitini, E476, E471), Asitlik Düzenleyiciler (Sodyum Bikarbonat, Sitrik Asit)', [{ name: 'Fosfatlar (E450)', risk: '-' }], 'tr', 'sugar, palm oil, e476, e471, e500ii, e330').some((h) => h.evidence_id === 'phosphate'));
  check('Etikette olan, yapay zekânın bildirdiği katkı korunur', applyHarmfulSafetyNet('Su, şeker, aspartam', [{ name: 'Aspartam (E951)', risk: '-' }], 'tr').some((h) => h.evidence_id === 'aspartame'));
  check('Güvenlik ağı yeniden çalışınca korunur', applyHarmfulSafetyNet(pirates, net, 'tr').length === 1);
  check('AI "processed meat" iddiası tek başına gösterilmez', applyHarmfulSafetyNet('Patates, ayçiçek yağı, tuz', [{ name: 'Processed meat' }], 'tr').length === 0);
  const score = computePureScanScore({ ingredientsText: pirates, nutriscoreGrade: 'b', language: 'tr', productName: 'Pirates Pork sausages' });
  check('Puan: işlenmiş et −10', score.factors.some((f) => f.kind === 'additive' && f.points === 10 && f.name === 'İşlenmiş Et (IARC Grup 1)'));
}

// ── 4p) Ondalık virgül düzeltmesi ───────────────────────────────────────
{
  check('Organik dipnotu: "*Organic" silinir', fixSplitDecimals('Water, oats* 10%, sea salt. *Organic') === 'Water, oats* 10%, sea salt');
  check('Organik dipnotu: çevrilmiş "Organik Bileşen" silinir', fixSplitDecimals('Su, Yulaf %10, Deniz Tuzu, Organik Bileşen') === 'Su, Yulaf %10, Deniz Tuzu');
  check('Organik dipnotu: Fransızca uzun dipnot silinir', fixSplitDecimals("Eau, avoine* 10%, sel. * = issu de l'agriculture biologique") === 'Eau, avoine* 10%, sel');
  check('Organik dipnotu: Almanca dipnot silinir', fixSplitDecimals('Wasser, Hafer* 10%, Salz. *aus kontrolliert ökologischem Anbau') === 'Wasser, Hafer* 10%, Salz');
  check('Organik malzeme kalır', fixSplitDecimals('Su, organik yulaf, tuz') === 'Su, organik yulaf, tuz');
  check('Son malzeme "organik yulaf" kalır', fixSplitDecimals('Su, tuz, organik yulaf') === 'Su, tuz, organik yulaf');
  check('Biyotin silinmez', fixSplitDecimals('Su, şeker, biotin') === 'Su, şeker, biotin');
  check('Çeviri: "Ham Şeker Kamışı" → "Ham Kamış Şekeri"', fixSplitDecimals('Tam Süt, Ham Şeker Kamışı, Yumurta') === 'Tam Süt, Ham Kamış Şekeri, Yumurta');
  check('Çeviri: "Zayıf Kakao Tozu" → "Yağı Azaltılmış Kakao Tozu"', fixSplitDecimals('Bisküvi, Zayıf Kakao Tozu %1') === 'Bisküvi, Yağı Azaltılmış Kakao Tozu %1');
  check('Çeviri: "Kahve Hazırlığı" → "Kahve Karışımı"', fixSplitDecimals('Kahve Hazırlığı %16 (Su)') === 'Kahve Karışımı %16 (Su)');
  check('Çeviri: "Yenilenebilir Manyok Nişastası" → "Manyok Nişastası"', fixSplitDecimals('Pirinç, Bitkisel Yağ, Yenilenebilir Manyok Nişastası, Yenilenebilir Aroma') === 'Pirinç, Bitkisel Yağ, Manyok Nişastası, Aroma');
  check('Çeviri: "Büyük Sarı Pirinç" → "Sarı Darı"', fixSplitDecimals('Buğday, Büyük Sarı Pirinç') === 'Buğday, Sarı Darı');
  check('Çeviri: "Yenilenebilir Glukoz" → "Glukoz"', fixSplitDecimals('Şeker, Maltodekstrin, Tuz, Yenilenebilir Glukoz') === 'Şeker, Maltodekstrin, Tuz, Glukoz');
  check('Çeviri: "Asit Tedavi Edilmiş Nişasta" → "Asitle İşlenmiş Nişasta"', fixSplitDecimals('Sirke Tozu (Maltodekstrin, Asit Tedavi Edilmiş Nişasta)') === 'Sirke Tozu (Maltodekstrin, Asitle İşlenmiş Nişasta)');
  check('Çeviri: "Bir Aroma" → "Aroma"', fixSplitDecimals('Pektin, Sitrik Asit, Bir Aroma], Yulaf Unu') === 'Pektin, Sitrik Asit, Aroma], Yulaf Unu');
  check('"birleşik" gibi kelimeler değişmez', fixSplitDecimals('Su, birleşik tatlandırıcı') === 'Su, birleşik tatlandırıcı');
  check('Çeviri: "Güneşçiçeği Lesitini" → "Ayçiçeği Lesitini"', fixSplitDecimals('Emülgatör (Güneşçiçeği Lesitini)') === 'Emülgatör (Ayçiçeği Lesitini)');
  check('Çeviri: "Kompleks Ekleme" / "Kompleks Gıda Katkısı" → karışım', fixSplitDecimals('Kompleks Gıda Katkısı "Premiks", Kompleks Ekleme "Bulyon Baharatı"') === 'Gıda Katkı Karışımı "Premiks", Karışım "Bulyon Baharatı"');
  check('Çeviri (Rusça): Picnic terimleri düzelir', fixSplitDecimals('Hava Pirinci (Pirinç Unu), Kuru Süt Whey, Rendelenmiş Kakao, Kakao Tozu, Asitlik Düzenleyiciler (Limon Asidi)') === 'Patlamış Pirinç (Pirinç Unu), Peynir Altı Suyu Tozu, Kakao Kitlesi, Kakao Tozu, Asitlik Düzenleyiciler (Sitrik Asit)', fixSplitDecimals('Hava Pirinci (Pirinç Unu), Kuru Süt Whey, Rendelenmiş Kakao, Kakao Tozu, Asitlik Düzenleyiciler (Limon Asidi)'));
  check('Çeviri: "Arıtılmış Artesian Su" → "Arıtılmış Artezyen Suyu"', fixSplitDecimals('Doğal Aroma, Arıtılmış Artesian Su') === 'Doğal Aroma, Arıtılmış Artezyen Suyu');
  check('"Yenilenebilir ambalaj" gibi ifadeler değişmez', fixSplitDecimals('Yenilenebilir ambalaj') === 'Yenilenebilir ambalaj');
  check('Şeker önce: "Ham kamış şekeri"', firstIngredientIsSugar('Ham kamış şekeri, kakao'));
  check('CP Wonton: "(E500i, 45 Li)" → "(E500i, E451i)"', fixSplitDecimals('Asitlik Düzenleyici (E500i, 45 Li), Tuz') === 'Asitlik Düzenleyici (E500i, E451i), Tuz', fixSplitDecimals('Asitlik Düzenleyici (E500i, 45 Li), Tuz'));
  check('CP Wonton: "Aroma Arttırıcı (627, 631)" → E-numaraları', fixSplitDecimals('Aroma Arttırıcı (627, 631)') === 'Aroma Arttırıcı (E627, E631)', fixSplitDecimals('Aroma Arttırıcı (627, 631)'));
  check('CP Wonton: "Topaklanmayı Önleyici Madde (551)" → E551', fixSplitDecimals('Topaklanmayı Önleyici Madde (551)') === 'Topaklanmayı Önleyici Madde (E551)', fixSplitDecimals('Topaklanmayı Önleyici Madde (551)'));
  check('CP Wonton: E451i fosfat olarak yakalanır', detectHarmfulMatches(fixSplitDecimals('Kıvam Artırıcı (E1420), Asitlik Düzenleyici (E500i, 45 Li)')).some((m) => /phosph/.test(m.id)), JSON.stringify(detectHarmfulMatches(fixSplitDecimals('Asitlik Düzenleyici (E500i, 45 Li)')).map((m) => m.id)));
  check('Parantezde E-numarası yoksa sayılar değişmez', fixSplitDecimals('Karides (Litopenaeus, 450 g)') === 'Karides (Litopenaeus, 450 g)');
  check('Ondalık: "%3, 4" → "%3,4"', fixSplitDecimals('Kakao Tozu (%3, 4), Asitlik') === 'Kakao Tozu (%3,4), Asitlik');
  check('Ondalık: "(1, 3%)" → "(1,3%)"', fixSplitDecimals('Yağ (1, 3%)') === 'Yağ (1,3%)');
  check('Ondalık: "%O, 3" (harf O) → "%0,3"', fixSplitDecimals('Fleur De Sel %O, 3, Aroma') === 'Fleur De Sel %0,3, Aroma');
  check('Ondalık: "O,5%" (harf O) → "0,5%"', fixSplitDecimals('Tuz (O,5%)') === 'Tuz (0,5%)');
  check('Ondalık: kelime içindeki O bozulmaz', fixSplitDecimals('Cacao, 3 noix, OGM, 5%') === 'Cacao, 3 noix, OGM, 5%');
  const star = 'Kıvam Artırıcı: Modifiye Nişasta, Şeker, Stabilizatör: E415, Asitlik Düzenleyiciler 334, E300, Kapsiküm Özü, Koruyucular (211), (E202) Ve Renklendiriciler (E1500, E120)';
  const starFixed = fixSplitDecimals(star);
  check('Çıplak E-no: "Koruyucular (211)" → E211', starFixed.includes('Koruyucular (E211)'));
  check('Çıplak E-no: "Asitlik Düzenleyiciler 334" → E334', starFixed.includes('Asitlik Düzenleyiciler E334'));
  check('Çıplak E-no: Star sos benzoat + C vitamini yakalanır', detectHarmfulMatches(starFixed).some((m) => m.id === 'benzoate_ascorbate'));
  check('Çıplak E-no: "Preservatives: 202, 211" → E202, E211', fixSplitDecimals('Preservatives: 202, 211; salt') === 'Preservatives: E202, E211; salt');
  check('Çıplak E-no: gramaj ve yüzde dokunulmaz', fixSplitDecimals('Renklendirici 150 g, Koruyucu %211') === 'Renklendirici 150 g, Koruyucu %211');
  check('Çıplak E-no: sınıf adı yoksa dokunulmaz', fixSplitDecimals('Su, şeker 211, tuz') === 'Su, şeker 211, tuz');
  check('OCR E-no: "(ESOO)" → "(E500)"', fixSplitDecimals('Sodyum Bikarbonat (ESOO); Kakao') === 'Sodyum Bikarbonat (E500); Kakao');
  check('OCR E-no: "E2SO" → "E250"', fixSplitDecimals('koruyucu: E2SO, tuz') === 'koruyucu: E250, tuz');
  check('OCR E-no: gerçek kelimeler bozulmaz', fixSplitDecimals('ESSO, EOS, ESSI aroma, E330') === 'ESSO, EOS, ESSI aroma, E330');
  check('Ondalık: liste virgülleri bozulmaz', fixSplitDecimals('Vitaminler (B1, B2, B6), şeker 3, tuz') === 'Vitaminler (B1, B2, B6), şeker 3, tuz');
}

// ── 4q) "Hidrojene edilmemiş" / "non hydrogénée" uyarı tetiklemez ─────────
{
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('TR: "Kanola Yağı, Hidrojene Edilmemiş" uyarı yok', !ids('Buğday Unu (%32), Kanola Yağı, Hidrojene Edilmemiş, Şeker').includes('hydrogenated_unspecified'));
  check('FR: "huile de colza non hydrogénée" uyarı yok', !ids('farine de blé, huile de colza non hydrogénée, sucre').includes('hydrogenated_unspecified'));
  check('EN: "non-hydrogenated vegetable oil" uyarı yok', !ids('sugar, non-hydrogenated vegetable oil').includes('hydrogenated_unspecified'));
  check('DE: "ungehärtet" uyarı yok', !ids('Zucker, Palmfett ungehärtet').includes('hydrogenated_unspecified'));
  check('TR: "Hidrojene Nişasta Hidrolizatı" (şeker alkolü) yağ değil', !ids('Sorbitol, Sakız Bazı, Gliserol, Hidrojene Nişasta Hidrolizatı, Aspartam').includes('hydrogenated_unspecified'));
  check('EN: "hydrogenated starch hydrolysate" yağ değil', !ids('sorbitol, gum base, hydrogenated starch hydrolysate, mannitol').includes('hydrogenated_unspecified'));
  check('FR: "sirop de glucose hydrogéné" yağ değil', !ids('édulcorants: sorbitol, sirop de glucose hydrogéné').includes('hydrogenated_unspecified'));
  check('Nişasta hidrolizatı + hidrojene bitkisel yağ → yine uyarı', ids('Hidrojene nişasta hidrolizatı, hidrojene bitkisel yağ').includes('hydrogenated_unspecified'));
  check('TR çeviri "Sertleştirilmiş Palm Çekirdeği Yağı" → hidrojene yağ uyarısı', ids('Şeker, Sertleştirilmiş Palm Çekirdeği Yağı, Buğday Nişastası').includes('hydrogenated_unspecified'));
  check('NL "gehard palmpitvet" → hidrojene yağ uyarısı', ids('suiker, gehard palmpitvet, tarwezetmeel').includes('hydrogenated_unspecified'));
  check('NL "ongehard" → uyarı yok', !ids('suiker, plantaardig vet (palm, ongehard)').includes('hydrogenated_unspecified'));
  check('NL "volledig gehard" → uyarı yok', !ids('suiker, volledig gehard palmpitvet').includes('hydrogenated_unspecified'));
  check('NL "gedeeltelijk gehard" → trans yağ', ids('gedeeltelijk gehard plantaardig vet').includes('trans_fat'));
  check('"Mısır Şurubu Katı Maddeleri" (corn syrup solids) NBŞ değil', !ids('Şeker, Süt İçermeyen Krema [Mısır Şurubu Katı Maddeleri, Hindistancevizi Yağı]').includes('hfcs'));
  check('"corn syrup solids" NBŞ değil', !ids('sugar, corn syrup solids, coconut oil').includes('hfcs'));
  check('"high fructose corn syrup" yine NBŞ', ids('water, high fructose corn syrup, citric acid').includes('hfcs'));
  check('TR "mısır şurubu" yine NBŞ', ids('Şeker, Mısır Şurubu, Kakao').includes('hfcs'));
  check('Hidrojene yağ (tür yok) yine uyarı verir', ids('Hidrojene Bitkisel Yağ (Palm)').includes('hydrogenated_unspecified'));
}

// ── 4r) İçindekiler yerine yalnızca iddia ("Gluten Freee") ────────────────
{
  check('Sadece "Gluten Freee" içindekiler sayılmaz', isPlaceholderIngredients('İçindekiler Listesi: Gluten Freee'));
  check('Sadece "Sans gluten, 100% naturel" içindekiler sayılmaz', isPlaceholderIngredients('Ingrédients : sans gluten, 100% naturel'));
  check('Gerçek liste + "glutensiz" ibaresi geçerli', !isPlaceholderIngredients('Pirinç unu, şeker, ayçiçek yağı, tuz. Glutensiz.'));
  check('"Gluten Freee" gluten sayılmaz', !textContainsAllergy('gluten', 'Gluten Freee'));
}

// ── 4s) Denetim 18: Orta/Kuzey Avrupa dilleri (CZ/SK/HU/HR/DA/NO/FI) ────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('CZ Coca-Cola: "fruktózo-glukózový sirup", "kyselina fosforečná"', ['hfcs', 'phosphate'].every((id) => ids('voda, fruktózo-glukózový sirup, oxid uhličitý, barvivo: E 150d kyselina: kyselina fosforečná').includes(id)));
  check('CZ "stabilizátor: trifosforečnany" → fosfat', ids('stabilizátor: trifosforečnany; cukr').includes('phosphate'));
  check('HU "szteviol-glikozidok" → steviol', ids('édesítőszer (sztéviából származó szteviol-glikozidok)').includes('steviol'));
  check('HR Podravka: "palmino ulje", "mononatrijev glutaminat"', ['palm_oil', 'msg'].every((id) => ids('pšenično brašno, palmino ulje, pojačivač okusa (mononatrijev glutaminat)').includes(id)));
  check('NO "Palme Olje" → palm yağı', ids('Hvetemel, Palme Olje, Salt').includes('palm_oil'));
  check('Etiket yazım hatası "hydrohenated coconut" → hidrojene yağ', ids('vegetable fat (hydrohenated coconut)').includes('hydrogenated_unspecified'));
  check('CZ "částečně ztužený tuk" → trans yağ', ids('rostlinný tuk částečně ztužený').includes('trans_fat'));
  check('HU "foszfatidok" fosfat sayılmaz', !ids('emulgeálószer (ammónium-foszfatidok)').includes('phosphate'));
  check('CZ "Vepřové maso 85 %" kesin haram', halal('Moravská klobása', 'Vepřové maso 85 %, hovězí maso 9 %, vepřové sádlo').length > 0);
  check('HU "Bécsi sertésvirsli" kesin haram', halal('Bécsi sertésvirsli', 'sertéshús, sertésbőr, só').length > 0);
  check('DA "svinekød" / FI "porsaanliha" kesin haram', halal('salami', 'svinekød 90%, salt').length > 0 && halal('kinkku', 'Suomalainen porsaanliha 95%, vesi').length > 0);
  check('HU "marhahús" (sığır) kesin haram değil', halal('Virsli', 'marhahús, víz, só').length === 0);
}

// ── 4t) Denetim 19: E-numarası kayması, Vietnamca sınıf adları, kesin kanıtsız "haram" ──────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const maggi = 'vegetable oil (antioxidant (319)), mineral salts (508, 451, 501, 500), vegetable gum (412), flavour enhancers (621, 635), vegetable fat (antioxidant (320)), onion powder';
  const drifted = 'bitkisel yağ (antioksidan (E319)), mineral tuzlar (E508, E451, E501, E500), bitkisel sakız (E412), tat artırıcılar (E621, E635), bitkisel yağ (antioksidan (E321)), soğan tozu';
  const repaired = repairENumberDrift(drifted, maggi);
  check('Maggi: çeviride E321 (BHT) → kaynaktaki E320 (BHA)', repaired.includes('(E320)') && !repaired.includes('E321'));
  check('Maggi: düzeltilmiş metinde BHT yok, BHA var', !ids(repaired).includes('bht') && ids(repaired).includes('bha_bht'));
  check('"mineral salts (508…)" E-numarası sayılır', extractENumbers(maggi).includes('e508') && extractENumbers(maggi).includes('e451'));
  check('Doğru çeviriye dokunulmaz', repairENumberDrift('tuz, renklendirici (E150d)', 'salt, colour (E150d)') === 'tuz, renklendirici (E150d)');
  check('Kaynakta çıplak rakam varsa numara değiştirilmez', repairENumberDrift('tuz (E508), aroma (E621)', 'salt (508), flavour (E627)') === 'tuz (E508), aroma (E621)');
  check('VN "chất điều vị (621)" → MSG', ids('BỘT GIA VỊ (CHẤT ĐIỀU VỊ (621), MUỐI, CHẤT CHỐNG ĐÔNG VÓN (551))').includes('msg'));
  check('"Acids (Phosphoric c Lac Acid)" (bozuk OCR) → fosfat', ids('Acids (Phosphoric c Lac Acid)').includes('phosphate'));
  check('"sodium poly phosphate" → fosfat', ids('emulsifier (sodium poly phosphate, glycerol mono stearate)').includes('phosphate'));
  check('Riboflavin fosfat, fosfat katkısı sayılmaz', !ids('vitamin B2 (riboflavin 5 phosphate)').includes('phosphate'));
  check('Bonito suyu balık alerjenidir', textContainsAllergy('fish', 'Soy Sauce, Bonito Stock, Kelp Stock'));
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('VN "thịt heo" kesin haram', halal('Mì cay', 'Bột mì, thịt heo, muối').length > 0);
  check('VN "lon" (kutu) haram değil', halal('Nước ngọt', 'nước, đường, lon 330ml').length === 0);
  check('"porcine gelatin" kesin haram', halal('Gummies', 'sugar, porcine gelatin').length > 0);
  check('Karmin + sığır jelatini kesin kanıt değil', !hasDefiniteHalalEvidence('Pascual yogurt', 'yoğurt, şeker, sığır jelatini, karmin (E120)', ['sığır jelatini', 'karmin (E120)']));
  check('"bekon aroması" kesin kanıt değil', !hasDefiniteHalalEvidence('Chipsy o smaku bekonowym', 'ziemniaki, olej, aromat', ['bekon aroması']));
  check('"çikolata likörü" kesin kanıt değil, kakao kitlesidir', isCocoaLiquor('çikolata likörü') && !hasDefiniteHalalEvidence('Tony\'s', 'şeker, kakao kitlesi', ['çikolata likörü']));
  check('Kaygıda "domuz eti tozu" kesin kanıttır', hasDefiniteHalalEvidence('Spicy noodles', 'bột mì, gia vị', ['domuz eti tozu']));
  check('Kaygıda "kan plazması" kesin kanıttır', hasDefiniteHalalEvidence('Sosis', 'et, tuz', ['kan plazması']));
  check('Etikette "Vepřové maso" kesin kanıttır', hasDefiniteHalalEvidence('Klobása', 'Vepřové maso 85 %', ['et']));
}

// ── 4u) Denetim 20: Portekizce "branca", "não contém glúten", mayonez aromalı cips ─────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  check('PT "pimenta branca" gluten değil', !scanAllergenKeywords('CARNE SUINA, PIMENTA BRANCA, ALHO').has('gluten'));
  check('"bran flakes" yine gluten', scanAllergenKeywords('wheat bran, sugar').has('gluten') && scanAllergenKeywords('oat bran').has('gluten'));
  check('"NÃO CONTÉM GLÚTEN" gluten değil', !textContainsAllergy('gluten', 'Carne suína, sal. NÃO CONTÉM GLÚTEN.') && !scanAllergenKeywords('Carne suína, sal. NÃO CONTÉM GLÚTEN.').has('gluten'));
  check('"GLÜTENSİZ" gluten değil', !scanAllergenKeywords('Domuz eti, tuz, GLÜTENSİZ').has('gluten'));
  check('Gerçek gluten yine bulunur', textContainsAllergy('gluten', 'farinha de trigo, CONTÉM GLÚTEN'));
  const doritosTr = 'Mısır, palm yağı, mayonez ve acı limon aromalı atıştırmalık hazırlığı (maltodekstrin, tuz, süt tozu)';
  check('"mayonez ... aromalı" yumurta değil', !scanAllergenKeywords(doritosTr).has('eggs') && !textContainsAllergy('eggs', doritosTr));
  check('"sabor maionese" / "mayonnaise flavour" yumurta değil', !scanAllergenKeywords('salgadinho sabor maionese e limão').has('eggs') && !textContainsAllergy('eggs', 'Mayonnaise flavour seasoning'));
  check('Gerçek mayonez yine yumurta', scanAllergenKeywords('Sandviç: ekmek, mayonez, marul').has('eggs') && textContainsAllergy('eggs', 'bread, mayonnaise (egg yolk), lettuce'));
  check('"benzoate sodium" (ters sıra) → benzoat', ids('preservatives (potassium sorbate potassium, benzoate sodium)').includes('benzoate'));
  check('"monocalciumphosphate" → fosfat', ids('wheat flour, monocalciumphosphate').includes('phosphate'));
}

// ── 4v) Denetim 21: "hiçbirinde domuz yağı yoktur", ginger ale, tamamen hidrojene, Fransızca "et" ──
{
  const ids = (t, ctx) => detectHarmfulMatches(t, ctx).map((m) => m.id);
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('Nestlé 1927: "hiçbirinde domuz yağı ve katkıları yoktur" kesin haram değil', halal('Nestlé 1927 Sütlü Çikolata', 'Şeker, kakao yağı. Urünlerimizin hicbirinde domuz yaği ve katkilan yoktur.').length === 0);
  check('"Ginger Ale" bira değil', halal('schweppes Ginger Ale', 'carbonated water, sugar, citric acid').length === 0 && halal('A&W Root Beer', 'water, sugar').length === 0);
  check('Gerçek "pale ale" yine alkol', halal('Pale Ale', 'water, barley malt, hops').length > 0);
  check('Japonca "豚エキス" / "ポーク" kesin haram', halal('ラーメン', '小麦粉、豚エキス、食塩').length > 0 && halal('Sausage', 'ポーク、食塩').length > 0);
  check('"Palmöl (ganz gehärtet)" tamamen hidrojene: belirsiz hidrojene uyarısı yok', !ids('Palmöl (ganz gehärtet), Aroma').includes('hydrogenated_unspecified'));
  const ctx = harmfulProductContext({ name: 'Rillettes de saumon', categories_tags: ['en:prepared-meats'] });
  check('Somon rillettes: Fransızca "et" (ve) et sayılmaz', !ids('Saumon 40% et saumon fumé au bois de hêtre 15%, crème fraîche, oignons', ctx).includes('processed_meat'));
  check('Türkçe "et" yine et sayılır', ids('Kırmızı et (%80), tuz, baharat', harmfulProductContext({ name: 'Sucuk', categories_tags: [] })).includes('processed_meat'));
  check('PT "carregenina", "oleína de palma"; ES "caramelo clase III"; ID "natrium benzoat"', ids('estabilizadores (carregenina)').includes('carrageenan') && ids('gordura de oleína de palma').includes('palm_oil') && ids('colorante caramelo clase III').includes('caramel_iv') && ids('pengawet natrium benzoat').includes('benzoate'));
  check('Endonezce "udang" kabuklu, "ikan" balık, "susu" süt, "kedelai" soya', textContainsAllergy('shellfish', 'kedelai, udang, susu') && textContainsAllergy('fish', 'Katsuobushi (mengandung ikan)') && textContainsAllergy('dairy', 'kedelai, udang, susu') && textContainsAllergy('soy', 'kedelai, udang'));
  check('Türkçe "susuz" süt değil', !textContainsAllergy('dairy', 'susuz kuru meyve'));
  check('Endonezce kalıntılar çevrilmemiş sayılır', findUntranslatedSnippets('Tepung terigu, bitkisel yağ, garam, udang').length > 0);
}

// ── 4w) Denetim 22: numarayla çelişen ad, "sulphite", Weinessig → "şarap" ────────────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const src = 'Farine de blé, sucre, pyrophosphate de sodium SIN 450 (ii) - Conservateur alimentaire SIN 223 - Sel - Emulsifiant: lécithine SIN 322';
  const tr = 'Buğday unu, şeker, sodyum pirofosfat (SIN 450), Gıda koruyucusu: sodyum benzoat (SIN 223), Tuz, Emülgatör: lesitin (SIN 322)';
  const fixed = repairNameCodeConflicts(tr, src);
  check('Bimo: "sodyum benzoat (SIN 223)" → E223 sülfit, benzoat kartı yok', ids(fixed).includes('sulfite') && !ids(fixed).includes('benzoate') && fixed.includes('SIN 223'));
  check('Ad ve numara aynı katkıysa dokunulmaz', repairNameCodeConflicts('koruyucu: sodyum benzoat (E211)', 'preservative: sodium benzoate (E211)') === 'koruyucu: sodyum benzoat (E211)');
  check('Kaynakta ad da geçiyorsa dokunulmaz', repairNameCodeConflicts('sodyum benzoat (E223)', 'sodium benzoate, E223') === 'sodyum benzoat (E223)');
  check('"Preservative (223 : Sulphite)" → sülfit', ids('Preservative (223 : Sulphite)').includes('sulfite'));
  check('Endonezce "Minyak Olein Kelapa Sawit" → palm yağı', ids('Kentang (65%), Minyak Olein Kelapa Sawit, Bumbu').includes('palm_oil'));
  check('Weinessig: kaygıda yalnızca "şarap" kesin kanıt değil', !hasDefiniteHalalEvidence('Heinz BBQ Soße', 'Tomaten, Zucker, Weinessig, Honig', ['şarap']));
  check('Etikette "Rotwein" kesin kanıt', hasDefiniteHalalEvidence('Sauce', 'Tomaten, Rotwein, Salz', ['şarap']));
  check('Kaygıda domuz kelimesi yine kesin kanıt', hasDefiniteHalalEvidence('Noodles', 'bột mì, gia vị', ['domuz eti tozu']));
}

// ── 4x) Denetim 23: Tay adresindeki "หมู่" (mahalle), İskandinav "alkoholfri" ─────────────
{
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('Tay adresi "25 หมู่ 3" domuz değil (Coke Zero Tayland)', halal('Coke zero', 'ผลิตโดย บริษัท หาดทิพย์ จำกัด (มหาชน) 25 หมู่ 3 ต.ท่าโรงช้าง').length === 0);
  check('Tayca "เนื้อหมู" / "หมูสับ" / "มันหมู" yine domuz', halal('x', 'เนื้อหมู 80%, เกลือ').length > 0 && halal('x', 'หมูสับ, น้ำตาล').length > 0 && halal('x', 'แป้ง, มันหมู').length > 0);
  check('İsveççe "alkoholfri" cider alkolsüz sayılır', isAlcoholFreeDrink('Herrljunga Cider Alkoholfri', 'äpple- och päronjuice, kolsyra'));
  check('Lehçe "bezalkoholowe" / Rusça "безалкогольный" alkolsüz', isAlcoholFreeDrink('Piwo bezalkoholowe', 'woda, słód jęczmienny') && isAlcoholFreeDrink('Пиво безалкогольное', 'вода, солод'));
}

// ── 4y) Denetim 24: "ham kamış şekeri", guar unu, "lesitinler (ayçiçeği)", Norveç ─────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('"ham kamış şekeri" (raw cane sugar) domuz değil', halal("Green & Black's 70%", 'Kakao kitlesi, ham kamış şekeri, kakao yağı, vanilya özü').length === 0);
  check('"ham çikolata", "ham tuz" domuz değil; "smoked ham" yine domuz', halal('x', 'ham çikolata, ham tuz').length === 0 && halal('x', 'smoked ham, water, salt').length > 0);
  check('Norveççe "skinke" kesin haram', halal('Kokt skinke', 'Skinke 80%, vann, salt').length > 0);
  check('"guar unu" gluten değil', !scanAllergenKeywords('kıvam artırıcı (guar gum/guar unu, ksantan)').has('gluten'));
  check('"lesitinler (ayçiçeği)" soya değil', isAllergenContradictedByText('soy', 'emülgatör: lesitinler (ayçiçeği); tarçın'));
  check('Norveççe "fløte" süt', textContainsAllergy('dairy', 'Vann, rapsolje, FLØTE, eddik'));
  check('"glukosefruktosesirup", Sırpça "visoko fruktozni sirup" → HFCS', ids('salt, glukosefruktosesirup').includes('hfcs') && ids('voda, visoko fruktozni sirup').includes('hfcs'));
}

// ── 4z) Denetim 25: vegan jambon, Slovak "Br. mäso", uydurma "hidrojene" ────────────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('"Veganer Schinken" (içinde et yok) kesin haram değil', halal('Rügenwalder Mühle Veganer Schinken Spicker', 'Trinkwasser, Rapsöl, Paprika, Bambusfasern').length === 0);
  check('Vegan adlı üründe içindekilerdeki domuz yine kesin', halal('Vegan-friendly Snack', 'potato, pork rinds').length > 0);
  check('Vegan adlı bira yine alkol', halal('Vegan Craft Beer', 'water, barley malt, hops').length > 0);
  check('Slovakça "Br. mäso" (bravčové = domuz) kesin haram', halal('Zbojnícke klobásy', 'Br. mäso 70%, hov. mäso 13%, pítna voda').length > 0);
  check('"hov. mäso" (sığır) kesin haram değil', halal('Klobása', 'hov. mäso 90%, soľ').length === 0);
  check('Endonezce "pengental" hidrojenizasyon değil; gerçek hidrojene kökleri tanınır',
    !sourceMentionsHydrogenation('pengawet (kalium sorbat dan natrium benzoat dan pengental (xanthan gum))')
    && ['partially hydrogenated soybean oil', 'huile végétale hydrogénée', 'teilweise gehärtet', 'minyak nabati terhidrogenasi', 'delvis härdad', 'kısmen hidrojenize', 'частично гидрогенизированный'].every(sourceMentionsHydrogenation));
  check('"palm fruit", "mésocarpe fruit de palme" → palm yağı; Slovakça "disiričitan" → sülfit', ids('vegetable fats (palm fruit, shea)').includes('palm_oil') && ids('Huile végétale (Mésocarpe fruit de palme)').includes('palm_oil') && ids('antioxidant: disiričitan draselný').includes('sulfite'));
}

// ── 4za) Denetim 26: "karamel III" (Türkçe çeviri), Brezilya "corante ponceau" ──────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  check('Türkçe "renklendiriciler: paprika ve karamel III" → karamel IV/III kartı', ids('renklendiriciler: paprika ve karamel III, malik asit').includes('caramel_iv'));
  check('"karamel" tek başına (E150a) karamel IV kartı değil', !ids('renklendirici: karamel, şeker').includes('caramel_iv'));
  check('Brezilya "corante ponceau" → Ponceau 4R', ids('sorbitol, fosfato, corante ponceau, aromas').includes('ponceau_4r'));
}

// ── 4zb) Denetim 27: "ham petrol" (Korece 원유 = çiğ süt), Fransızca sınıf adlı çıplak numaralar ──
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('"Ham petrol" / "ham süt" kesin kanıt değil', !hasDefiniteHalalEvidence('Danone', 'Ham süt, şeker', ['Ham petrol (Güney Kore)']) && halal('x', 'ham süt, şeker').length === 0);
  check('İngilizce "ham and cheese", "ham hock", "Ham, water" yine domuz', halal('x', 'ham and cheese').length > 0 && halal('x', 'smoked ham hock').length > 0 && halal('x', 'Ham, water, salt').length > 0 && halal('x', 'cooked ham (pork)').length > 0);
  const src = 'MAÏS, HUILES VÉGÉTALES (SOJA), RENFORCATEURS DE GOUT (621, 631, 627), OIGNON EN POUDRE, COLORANTS (110, 150D)';
  check('Fransızca "COLORANTS (110, 150D)", "RENFORCATEURS DE GOUT (621…)" E-numarası sayılır', ['e621', 'e110', 'e150d'].every((c) => extractENumbers(src).includes(c)));
  const fixed = repairENumberDrift('Mısır, bitkisel yağlar (soya), tat artırıcılar (E621, E631, E627), soğan tozu, renklendiriciler (E102, E150d)', src);
  check('Doritos AU: çeviride E102 (tartrazin) → kaynaktaki E110 (gün batımı sarısı)', fixed.includes('E110') && !fixed.includes('E102') && !ids(fixed).includes('tartrazine'));
  check('Meksika "jarabe de alta fructuosa" → HFCS', ids('azúcar y jarabe de alta fructuosa').includes('hfcs'));
}

// ── 4zc) Denetim 28: "sukraloz (E959)", "L-glutamat", "fındık unu" ─────────────────────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const src = 'Apă, sirop de fructoză-glucoză, acidifiant acid citric, acesulfam-K, aspartam, E 959, benzoat de sodiu, arome';
  const fixed = repairNameCodeConflicts('su, fruktoz-glukoz şurubu, sitrik asit, Acesulfam‑K, aspartam (E951), sukraloz (E959), sodyum benzoat, aroma', src);
  check('Sprite RO: "sukraloz (E959)" → E959 (neohesperidin DC), sukraloz kartı yok', !ids(fixed).includes('sucralose') && fixed.includes('E959') && ids(fixed).includes('aspartame'));
  check('Doğru "sukraloz (E955)" korunur', repairNameCodeConflicts('tatlandırıcı: sukraloz (E955)', 'sweetener: sucralose (E955)') === 'tatlandırıcı: sukraloz (E955)');
  check('"monosodyum L-glutamat" / "monosodium L-glutamate" → MSG', ids('tat artırıcı (monosodyum L-glutamat)').includes('msg') && ids('flavour enhancer (monosodium L-glutamate)').includes('msg'));
  check('"fındık unu", "nohut unu" gluten değil; "buğday unu", "tam buğday unu", "kek unu" gluten', !scanAllergenKeywords('fındık unu, nohut unu, şeker').has('gluten') && scanAllergenKeywords('tam buğday unu, şeker').has('gluten') && scanAllergenKeywords('kek unu, şeker').has('gluten') && textContainsAllergy('gluten', 'buğday unu, tuz'));
}

// ── 4zd) Denetim 29: AI'nin birleşik kartı diğer katkıları yutmasın ────────────────────────
{
  const tr = 'Şeker, Buğday Unu, Fraksiyonlanmış ve Hidrojene Palm çekirdeği yağı (Antiosidan (BHT)), Palm yağı, Süt tozu';
  const ai = [{ name: 'Fraksiyonlanmış ve Hidrojene Palm Çekirdeği Yağı (BHT içerir)', found_in: [] }];
  const shown = applyHarmfulSafetyNet(tr, ai, 'tr', '').map((h) => h.evidence_id);
  check('Nestlé Super 8: birleşik "Hidrojene palm çekirdeği yağı (BHT)" kartı BHT ve hidrojene yağ kartlarını yutmaz', ['palm_kernel_oil', 'bht', 'hydrogenated_unspecified'].every((id) => shown.includes(id)));
  const dup = applyHarmfulSafetyNet('koruyucu: sodyum benzoat (E211)', [{ name: 'Sodyum benzoat (E211)', found_in: [] }], 'tr', '');
  check('Aynı katkı yine tek kart', dup.filter((h) => h.evidence_id === 'benzoate').length === 1);
}

// ── 4ze) Ürün denetimi 7: Türkçe "karragenan", "kükürt dioksit", OCR "E4511" ──────────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  check('Türkçe "karragenan" / "karrajen" → karagenan', ids('stabilizör (karragenan)').includes('carrageenan') && ids('kıvam artırıcı (karrajen)').includes('carrageenan'));
  check('Türkçe "kükürt dioksit" → sülfit', ids('koruyucu (kükürt dioksit)').includes('sulfite'));
  check('İspanyolca "jarabe de glucosa-fructosa" → HFCS', ids('azúcar, jarabe de glucosa-fructosa').includes('hfcs'));
  check('OCR "E4511" (= E451i) → fosfat; "E1442" yine 4 hane', ids('stabilizatör (E4511)').includes('phosphate') && !ids('E1442').includes('phosphate'));
}

// ── 4zf) Denetim 30: Macarca birleşik domuz kelimeleri, "borecet", "pálmaétolaj" ────────────
{
  const ids = (t) => detectHarmfulMatches(t).map((m) => m.id);
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('Macarca "sertéscomb", "sertéskaraj" kesin haram', halal('Herz Gála csemege sonka', 'Sertéscomb 95%, víz, só').length > 0 && halal('x', 'sertéskaraj, só').length > 0);
  check('Almanca "Schweineschmalz", "Schweinsbraten" kesin haram; "Schweizer Käse" değil', halal('x', 'Schweineschmalz, Mehl').length > 0 && halal('x', 'Schweinsbraten').length > 0 && halal('Schweizer Käse', 'Milch, Salz').length === 0);
  check('Macarca "borecet" (şarap sirkesi) alkol sayılmaz', !neutraliseVinegarForHalal('csicseri, borecet, só').includes('borecet'));
  check('Macarca "pálmaétolaj" → palm yağı; Azerice "Palm Günəbaxan" → palm yağı', ids('búzaliszt, pálmaétolaj, keményítő').includes('palm_oil') && ids('Margali Yağ Palm Gunabaan').includes('palm_oil'));
}

// ── 5) Nutri-Score tahmini (2017 algoritması) ve puan sınırları ───────────
{
  const cola = estimateNutriScore({ 'energy-kcal_100g': 42, sugars_100g: 10.6, 'saturated-fat_100g': 0, salt_100g: 0 }, ['en:beverages']);
  check('Tahmin: şekerli kola içecek → E', cola?.grade === 'e', JSON.stringify(cola));
  const oats = estimateNutriScore({ 'energy-kcal_100g': 372, sugars_100g: 1, 'saturated-fat_100g': 1.2, salt_100g: 0.01, fiber_100g: 10, proteins_100g: 13 }, ['en:cereals']);
  check('Tahmin: yulaf → A', oats?.grade === 'a', JSON.stringify(oats));
  const noodles = estimateNutriScore({ 'energy-kcal_100g': 460, sugars_100g: 3, 'saturated-fat_100g': 9, salt_100g: 4.8, proteins_100g: 9 }, ['en:instant-noodles']);
  check('Tahmin: hazır noodle → D/E', noodles?.grade === 'd' || noodles?.grade === 'e', JSON.stringify(noodles));
  check('Tahmin: eksik değer → yok', estimateNutriScore({ sugars_100g: 3 }, []) === null);
  check('Tahmin: su → yok', estimateNutriScore({ 'energy-kcal_100g': 0, sugars_100g: 0, 'saturated-fat_100g': 0, salt_100g: 0 }, ['en:beverages', 'en:waters']) === null);

  const noodleScore = computePureScanScore({
    ingredientsText: 'Buğday Unu, Tuz, Kıvam Arttırıcı, Yapay Tavuk Aroması',
    nutriments: { 'energy-kcal_100g': 460, sugars_100g: 3, 'saturated-fat_100g': 9, salt_100g: 4.8, proteins_100g: 9 },
    categoriesTags: ['en:instant-noodles'],
    canonicalText: 'wheat flour, palm oil, salt, monosodium glutamate, e621',
    language: 'tr',
  });
  check('Puan: Indomie benzeri ürün "Mükemmel" olamaz', !!noodleScore && noodleScore.score < 50, JSON.stringify(noodleScore));
  check('Puan: tahmini Nutri-Score işaretli', !!noodleScore?.factors.some((f) => f.kind === 'nutriscore' && f.estimated));
  check('Puan: OFF/AI kodlarındaki palm yağı ve MSG sayılır', !!noodleScore?.factors.some((f) => f.kind === 'additive'));

  const d = computePureScanScore({ ingredientsText: 'Su, şeker', nutriscoreGrade: 'd' });
  check('Puan: Nutri-Score D en fazla 49', !!d && d.score <= 49);
  const c = computePureScanScore({ ingredientsText: 'Su, şeker', nutriscoreGrade: 'c' });
  check('Puan: Nutri-Score C "Mükemmel" olamaz', !!c && c.score <= 74);
  const a = computePureScanScore({ ingredientsText: 'Yulaf ezmesi', nutriscoreGrade: 'a' });
  check('Puan: temiz Nutri-Score A yüksek', !!a && a.score >= 90);
}

{
  // Gece denetimi 10. tur (Fas, Cezayir, Tunus, Tayland, Endonezya, Romanya)
  const ids = (text, ctx) => detectHarmfulMatches(text, ctx).map((m) => m.id);
  check('Bölünmez tireli "Non‑hydrogenated" hidrojene sayılmaz', !ids('Non‑hydrogenated Vegetable Oil (Sunflower)').includes('hydrogenated_unspecified'));
  check('"Hidrojene Olmamış Bitkisel Yağ" hidrojene sayılmaz', !ids('Hidrojene Olmamış Bitkisel Yağ (Ayçiçeği)').includes('hydrogenated_unspecified'));
  check('Gerçek hidrojene yağ yine işaretlenir', ids('hydrogenated palm oil').includes('hydrogenated_unspecified'));
  check('Rumence "grăsime palmier" palm yağı', ids('Zahăr, grăsime palmier, unt').includes('palm_oil'));
  check('Rumence yağ listesi "(palmier, shea)" palm yağı', ids('grăsime vegetală (palmier, shea - în proporții variabile)').includes('palm_oil'));
  check('Fransızca "graisse végétale palme" palm yağı', ids('sucre, graisse végétale palme, poudre de cacao').includes('palm_oil'));
  check('Tayca palm yağı', ids('แป้งสาลี 55.52% น้ำมันปาล์ม 16.47%').includes('palm_oil'));
  check('Arapça palm yağı', ids('دقيق القمح،سكر،دهون نباتية(زيت النخيل غير مهدرج)').includes('palm_oil'));
  check('Tayca tatlandırıcılar', ['aspartame', 'acesulfame', 'sucralose'].every((id) => ids('(แอสปาแตม, อะซีซัลเฟม โพแทสเซียม, ซูคราโลส)').includes(id)));
  check('Tayca MSG', ids('โมโนโซเดียมกลูตาเมต').includes('msg'));
  check('OCR hatalı "Monosodium Glutamae" MSG', ids('Centains Monosodium Glutamae').includes('msg'));
  check('Arapça sülfit', ids('ميثا ثنائي سولفيت البوتاسيوم').includes('sulfite'));
  check('Balık sosisi işlenmiş et değil', !ids('Balık eti %70, baharat karışımı %20, su %10', 'CP MORE en:sausages').includes('processed_meat'));
  check('Tavuk sosisi işlenmiş et', ids('Tavuk eti %70, su, tuz', 'Tavuk sosis en:sausages').includes('processed_meat'));
  check('"lecithins" (çoğul) lesitinle aynı sayılır', textContainsAllergy('soy', 'emulsifier, lecithins, salt') === textContainsAllergy('soy', 'emulsifier (lecithin)'));
  check('Çeviride kalan İngilizce malzemeler bulunur', findUntranslatedSnippets('su, mustard seeds, vinegar, salt, koruyucu madde').length > 0);
  check('Türkçe liste yabancı sayılmaz', findUntranslatedSnippets('Su, hardal tohumu, sirke, tuz, sitrik asit, koruyucu (potasyum metabisülfit)').length === 0);
}

{
  // Gece denetimi 11. tur (Ukrayna, Yunanistan, İsveç, Arjantin, Kolombiya, Şili)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('"Branntweinessig" (damıtılmış sirke) gluten değil', !scanAllergenKeywords('Wasser, Senfkörner, Branntweinessig, Speisesalz').has('gluten'));
  check('"bran" (kepek) yine gluten', scanAllergenKeywords('wheat bran, oats').has('gluten'));
  check('"alkollü sirke" helalde sirke sayılır', !/alkol/i.test(neutraliseVinegarForHalal('Domates, şeker, alkollü sirke, tuz')));
  check('İspanyolca "monoglutamato de sodio" MSG', ids('monoglutamato de sodio (potenciador de sabor)').includes('msg'));
  check('Ukraynaca palm yağı', ids('олії та жири рослинні (пальмові)').includes('palm_oil'));
  check('Ukraynaca kısmen hidrojene yağ', ids('олія кокосова частково гідрогенізована').includes('trans_fat'));
  check('Ukraynaca fosfat', ids('стабілізатор (орто-фосфат калію 3-заміщений)').includes('phosphate'));
  check('"cellulose gum" CMC (E466)', ids('xanthan gum, cellulose gum').includes('cmc'));
  check('Etiket yazım hatası "Carboxymethyl Cellulese" (Pakistan ketçabı) CMC', ids('Stabilizer (Xanthan Gum & Carboxymethyl Cellulese), Preservative (Sodium Benzoate)').includes('cmc'));
  // Gece denetimi #262 (19 Kasım 2026)
  check('Danca "acesulfan-K" (cult energy drink) acesulfam', ids('sødestoffer (E952, acesulfan-K, E954), koffein').includes('acesulfame'));
  check('Norveççe "BENZOSYRE" (Monster Ultra) benzoat', ids('KONSERVERINGSMIDLER (SORBINSYRE, BENZOSYRE, SØTSTOFFER (SUKRALOSE)').includes('benzoate'));
  check('Türkçe "fruktoz şurubu" (hidra iso çevirisi) HFCS', ids('Su, fruktoz şurubu*, konsantre meyve suları').includes('hfcs'));
  check('Vietnamca çıplak INS listesi E koduna çevrilir',
    expandBareInsLists('CHẤT ĐIỀU VỊ (621, 951, 631, 627), CHẤT ỔN ĐỊNH (1450)') === 'CHẤT ĐIỀU VỊ (E621, E951, E631, E627), CHẤT ỔN ĐỊNH (E1450)',
    expandBareInsLists('CHẤT ĐIỀU VỊ (621, 951, 631, 627), CHẤT ỔN ĐỊNH (1450)'));
  check('Çıplak INS dönüşümü yıl, yüzde ve miktarı bozmaz',
    expandBareInsLists('Patates (60%), su (500 ml), 330 ml (330), üretim (2024), şeker (50)') === 'Patates (60%), su (500 ml), 330 ml (330), üretim (2024), şeker (50)');
  check('Orion (Vietnam) çıplak 951 aspartam olarak görülür', ids(expandBareInsLists('CHẤT ĐIỀU VỊ (621, 951, 631, 627)')).includes('aspartame'));
  check('Parantez içindeki "may contain" listeyi yutmaz: "(sulfite)" sonraki içerik olarak kalır',
    ids('vegetable fat (may contain one or more of the following: coconut, palm), desiccated coconut (sulfite), cornstarch').includes('sulfite'));
  check('Parantezli "may contain" cümle sonunu iz saymaz (splitTraceText main)',
    splitTraceText('Wheat flour, vegetable fat (may contain palm), milk powder, soy lecithin').main.includes('milk powder'),
    splitTraceText('Wheat flour, vegetable fat (may contain palm), milk powder, soy lecithin').main);
  check('Parantezsiz "may contain" eskisi gibi sonuna kadar iz', !splitTraceText('Flour, sugar. May contain milk, soy').main.includes('milk'));
  check('Danca besin tablosu "heraf" süt sayılmaz (salami)', !scanAllergenKeywords('Fedt heraf mættede Kulhydrat heraf sukkerarter').has('dairy'));
  check('Fince "hera" ve "heraproteiini" süt', scanAllergenKeywords('sokeri, hera').has('dairy') && scanAllergenKeywords('vesi, heraproteiini').has('dairy'));
  // Gece denetimi #268 / #269 (20-21 Kasım 2026)
  check('"caramel iii" (Tim Tams) karamel kartı', ids('food colours (caramel iii, beet red, cochineal, annatto)').includes('caramel_iv'));
  check('Endonezce "KARAMEL (KELAS IV)" (Coca-Cola) karamel IV', ids('PEWARNA ALAMI KARAMEL (KELAS IV), PENGATUR KEASAMAN').includes('caramel_iv'));
  check('Romence "caramel cu sulfit de amoniu" (Pepsi Max) karamel IV', ids('colorant (caramel cu sulfit de amoniu), îndulcitori (aspartam').includes('caramel_iv'));
  check('Endonezce "sirup fruktosa" (Floridina) HFCS', ids('Air, gula, sirup fruktosa, konsentrat jeruk').includes('hfcs'));
  check('"Caramel (150 d)" boşluklu harf (Chupa Chups) karamel IV', ids(expandBareInsLists('Natural Colour : Beet Red (162), Caramel (150 d), Anthocyanins (163v)')).includes('caramel_iv'),
    expandBareInsLists('Natural Colour : Beet Red (162), Caramel (150 d)'));
  check('Boşluklu harf dönüşümü miktarı bozmaz', expandBareInsLists('Su (500 g), Şeker (60 d)') === 'Su (500 g), Şeker (60 d)');
  check('Saffola "Anlioxidant (320)" (OCR hatası) çıplak 320 → BHA', ids(expandBareInsLists('Flavour Enhancers NS 627,631), Anlioxidant (320)')).includes('bha_bht'));
  check('"hindistancevizi cevizi" (nutmeg çevirisi, Wai Wai) ağaç kuruyemişi değil', !scanAllergenKeywords('karanfil, defne yaprağı, hindistancevizi cevizi, kakule, muskat').has('tree_nuts'));
  check('Romence "țelină" kereviz', scanAllergenKeywords('Produsul poate conține urme de țelină').has('celery') && textContainsAllergy('celery', 'țelină'));
  // Gece denetimi #271 / #272 (21-22 Kasım 2026)
  check('Yazım hatası "carregenan" (Sadia) karagenan', ids('thickening agent (carregenan, tara gum)').includes('carrageenan'));
  check('OCR "Palmfete" (Haribo) palm yağı', ids('Dextrose, Palmfete Kokosraspeln').includes('palm_oil'));
  check('Sırpça "ortofosforna kis." (Pepsi) fosfat', ids('boja: karamel; ortofosforna kis. max 700 mg/l').includes('phosphate'));
  check('Sırpça "delimično hidrogenizovano" (Dobra) trans yağ', ids('delimično hidrogenizovano sojino ulje').includes('trans_fat'));
  check('"delimično hidrogenizovano" sunucu süzgecinde hidrojenasyon sayılır (\\b hatası)', sourceMentionsHydrogenation('delimično hidrogenizovano sojino ulje'));
  check('Olumsuzlama "no hydrogenated" hâlâ hidrojenasyon sayılmaz', !sourceMentionsHydrogenation('contains no hydrogenated oils'));
  check('Macarca "szulfitos ammóniás karamell" (Ginger Ale) sülfit alerjeni değil', !scanAllergenKeywords('színezék: szulfitos ammóniás karamell, természetes aromák').has('sulfites'));
  check('Gerçek "szulfit" hâlâ sülfit alerjeni', scanAllergenKeywords('tartósítószer: kálium-szulfit').has('sulfites') || scanAllergenKeywords('szulfitot tartalmaz').has('sulfites'));
  check('"Manufacturado en una planta que también procesa productos con sulfitos" (Alpina) iz, katkı değil',
    !splitTraceText('Leche entera, azúcar. Contiene leche. Manufacturado en una planta que también procesa productos con sulfitos').main.includes('sulfitos')
    && !ids(splitTraceText('Leche entera, azúcar. Contiene leche. Manufacturado en una planta que también procesa productos con sulfitos').main).includes('sulfite'));
  check('"produced in a kitchen that also processes nuts" iz sayılır, ardından gelen "contains soya" içerik kalır',
    !splitTraceText('Rice, Starch. PRODUCED IN A KITCHEN THAT ALSO PROCESSES NUTS').main.toLowerCase().includes('nuts')
    && splitTraceText('Rice, Starch. PRODUCED IN KITCHEN THAT ALSO PROCESSES NUTS CONTAINS SOYA & WHEAT').main.toLowerCase().includes('soya'));
  check('Menşe cümlesi "Produced in India" iz sayılmaz', splitTraceText('Rice, salt. Produced in India by Acme').main.includes('Produced in India'));
  check('Romence "poate conține urme de țelină" iz sayılır (Rollton)',
    isTraceOnlyAllergen('celery', 'Fidea 90%: făină de grâu, acid citric, Produsul poate conține urme de țelină, ouă și derivate din lapte, Fără OMG') && !scanAllergenKeywords(splitTraceText('Fidea 90%: făină de grâu, acid citric, Produsul poate conține urme de țelină, ouă și derivate din lapte').main).has('celery'));
  check('Yunanca "κόμμι κυτταρίνης" CMC', ids('ΚΟΜΜΙ ΚΥΤΤΑΡΙΝΗΣ, ΞΑΝΘΑΝΗ').includes('cmc'));
  check('OCR "sodyum nitri" nitrit', ids('koruyucu madde (sodyum laktat, sodyum nitri)').includes('nitrite'));
}

{
  // Gece denetimi 12. tur (İtalya, İngiltere, Rusya, Polonya, Brezilya, Benelüks, İsviçre, Avusturya)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('"MSG eklenmemiş" MSG değil', !ids('%94 et, fosfat eklenmemiş, monosodyum glutamat eklenmemiş').includes('msg'));
  check('"fosfat eklenmemiş" fosfat değil', !ids('%94 et, fosfat eklenmemiş, monosodyum glutamat eklenmemiş').includes('phosphate'));
  check('Hırvatça "Bez dodanog mononatrijevog glutaminata" MSG değil', !ids('Bez dodanih fosfata • Bez dodanog mononatrijevog glutaminata').includes('msg'));
  check('"no added MSG" MSG değil, sonraki madde sayılır', (() => { const r = ids('no added MSG, sodium benzoate'); return !r.includes('msg') && r.includes('benzoate'); })());
  check('Gerçek MSG yine işaretlenir', ids('tuz, monosodyum glutamat, şeker').includes('msg'));
  check('Rumence "sirop de fructoză-glucoză" NBŞ', ids('Apă, sirop de fructoză-glucoză, dioxid de carbon').includes('hfcs'));
  check('İtalyanca "ciclammato di sodio" siklamat', ids('edulcoranti ciclammato di sodio, acesulfame K').includes('cyclamate'));
  check('Rusça "сахаринат натрия" sakarin', ids('подсластители (цикламат натрия, сахаринат натрия)').includes('saccharin'));
  check('Rusça "цикламат натрия" siklamat', ids('подсластители (цикламат натрия, сахаринат натрия)').includes('cyclamate'));
  check('Portekizce "óleo composto de palma" palm yağı', ids('Milho, óleo composto de palma e soja').includes('palm_oil'));
  check('Portekizce "carboximetilcelulose sódica" CMC', ids('ESPESSANTES CARBOXIMETILCELULOSE SÓDICA E GOMA XANTANA').includes('cmc'));
  check('OCR "SODIUM NITRAITE" nitrit', ids('PORK, BEEF, SALT, SODIUM NITRAITE, BHA').includes('nitrite'));
  check('"sert kabuklu yemişler" kuruyemiş', scanAllergenKeywords('süt, sert kabuklu yemişler').has('tree_nuts') && textContainsAllergy('tree_nuts', 'sert kabuklu yemişler'));
  check('Hırvatça "svinjskog" domuz', findDefiniteReligiousViolations('halal', '', 'Dimljene hrenovke od mesa svinjskog buta').length > 0);
}

{
  // Gece denetimi 13. tur (Portekiz, Meksika, Kanada, Avustralya, Hindistan, Japonya, Kore, Suudi Arabistan, BAE)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('Hindistan "Colour (122)" = E122 karmoisin', ids('Emulsifier (322), Colour (122), Allergen Information').includes('carmoisine'));
  check('"Colour (122)" tartrazin değil', !ids('Emulsifier (322), Colour (122)').includes('tartrazine'));
  check('"Colours (110, 129)" iki boya', (() => { const r = ids('Colours (110, 129)'); return r.includes('sunset_yellow') && r.includes('allura_red'); })());
  check('"(100%)" gibi oranlar E-kodu sayılmaz', ids('Colour (100%) paprika').length === 0);
  check('Korece tatlandırıcılar', ['aspartame', 'acesulfame', 'sucralose'].every((id) => ids('아스파탐(감미료), 아세설팜칼륨(감미료), 수크랄로스(감미료)').includes(id)));
  check('Japonca tatlandırıcılar', ['aspartame', 'acesulfame', 'sucralose'].every((id) => ids('甘味料(アスパルテーム・L-フェニルアラニン化合物、アセスルファムK、スクラロース)').includes(id)));
  check('Çince palm yağı ve MSG', (() => { const r = ids('小麥粉、棕櫚油、食鹽、谷氨酸钠'); return r.includes('palm_oil') && r.includes('msg'); })());
  check('OCR "palm kemel" palm çekirdek yağı', ids('non hydrogenated vegetable oil (palm,palm kemel)').includes('palm_kernel_oil'));
}

{
  // Gece denetimi 14. tur (Mısır, Fas, Cezayir, Tunus, Endonezya, Malezya, Tayland, Romanya, Ukrayna)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('"karob tohumu unu" (E410) gluten değil', !textContainsAllergy('gluten', 'kıvam artırıcı: karob tohumu unu, doğal aroma') && !scanAllergenKeywords('kıvam artırıcı: karob tohumu unu').has('gluten'));
  check('"farine de graines de caroube" gluten değil', !scanAllergenKeywords('épaississant : farine de graines de caroube').has('gluten'));
  check('Endonezce "tepung terigu" gluten', scanAllergenKeywords('Tepung terigu, minyak nabati').has('gluten'));
  check('Endonezce kalıntı çevrilmemiş sayılır', findUntranslatedSnippets('Tepung terigu, minyak nabati, tepung tapioka').length > 0);
  check('Endonezce "mononatrium L-glutamat" MSG', ids('penguat rasa (mononatrium L-glutamat, dinatrium 5\'-guanilat)').includes('msg'));
  check('Rumence "fosforic acid" fosfat', ids('aspartam, acesulfam de potasiu, fosforic acid, citric acid').includes('phosphate'));
  check('Rumence "grăsimi vegetale din palmier" palm yağı', ids('grăsimi vegetale din palmier, pudră de roșcove').includes('palm_oil'));
  check('Bulgarca "натриев кисел пирофосфат" fosfat', ids('набухватели: амониев бикарбонат, натриев кисел пирофосфат').includes('phosphate'));
  check('Ukraynaca "кукурудзяний сироп" NBŞ', ids('вода газована, кукурудзяний сироп з високим вмістом фруктози').includes('hfcs'));
}

{
  // Gece denetimi 15. tur (Yunanistan, İsveç, Arjantin, Kolombiya, Şili, Almanya, Fransa, İspanya, İtalya)
  const ids = (text, ctx) => detectHarmfulMatches(text, ctx).map((m) => m.id);
  const lays = "Soya içerebilir. Urünlerimizin hiçbir çeşidinde domuz yağı ve donat edilmiş hiçbir katkı maddesi yoktur. None of our products contains lard or additives derived from pork Does not contain trans fat.";
  check('Lay\'s "hiçbir çeşidinde domuz yağı yoktur" kesin haram değil', findDefiniteReligiousViolations('halal', "Lay's", lays).length === 0);
  check('"None of our products contains lard or additives derived from pork" kesin haram değil', findDefiniteReligiousViolations('halal', '', 'None of our products contains lard or additives derived from pork.').length === 0);
  check('Gerçek domuz yağı yine kesin haram', findDefiniteReligiousViolations('halal', '', 'un, domuz yağı, şeker').length > 0);
  check('"Does not contain trans fat" trans yağ değil', !ids(lays).includes('trans_fat'));
  check('"sülfür dioksit içerebilir" (iz) sülfit katkısı değil', !ids('Domuz omzu, tuz, sodyum nitrit (E250), sarımsak, Soya, süt, yumurta, gluten ve sülfür dioksit içerebilir').includes('sulfite'));
  check('"Puede contener … sulfitos" sülfit katkısı değil', !ids('carne de cerdo, sal, nitrito de sodio, ajo. Puede contener soya, leche, huevo, gluten y sulfitos.').includes('sulfite'));
  check('Ana listede sülfit yine işaretlenir', ids('ananas, şeker, antioksidan: sülfür dioksit. Fındık içerebilir.').includes('sulfite'));
  check('İz cümlesi öncesindeki nitrit yine işaretlenir', ids('carne de cerdo, sal, nitrito de sodio, ajo. Puede contener soya.').includes('nitrite'));
  check('Hollandaca "zwaveldioxide" sülfit', ids('ananas, suiker, antioxidant: zwaveldioxide').includes('sulfite'));
  check('İspanyolca "caragenina" karagenan', ids('retenedor de humedad (caragenina)').includes('carrageenan'));
  check('İspanyolca "quinoleina" kinolin sarısı', ids('tartrazina (colorante), amarillo de quinoleina (colorante)').includes('quinoline_yellow'));
  check('"carboximetil celulosa sódica" CMC', ids('ácido láctico, carboximetil celulosa sódica, ácido sórbico').includes('cmc'));
  check('Almanca "Ammoniak-Zuckerkulör" E150c/d', ids('Farbstoff (Ammoniak-Zuckerkulör)').includes('caramel_iv'));
  check('"Amarilo # 6" gün batımı sarısı', ids('Colorate Artificiales (Amaranto. Tairázina, Amarilo # 6)').includes('sunset_yellow'));
  check('İsveççe OCR "Newiumnitrit" nitrit', ids('Konserveringsmedel (Newiumnitrit)').includes('nitrite'));
  check('"nitritsiz" nitrit sayılmaz', !ids('Nitritsiz dana sucuk: dana eti, tuz, baharat').includes('nitrite'));
}

{
  // Gece denetimi 16. tur (İngiltere, Rusya, Polonya, Brezilya, Benelüks, İsviçre, Avusturya, Portekiz)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('"kola cevizi özü" kuruyemiş değil', !textContainsAllergy('tree_nuts', 'gazlı su, şeker, kafein, kola cevizi özü') && !scanAllergenKeywords('gazlı su, kafein, kola cevizi özü').has('tree_nuts'));
  check('"extrato de noz de cola" kuruyemiş değil', !scanAllergenKeywords('água gaseificada, cafeína, extrato de noz de cola').has('tree_nuts'));
  check('Gerçek ceviz yine kuruyemiş', scanAllergenKeywords('un, şeker, ceviz').has('tree_nuts'));
  check('İspanyolca kalıntı ("jarabe de glucosa, manteca de cacao") çevrilmemiş sayılır', findUntranslatedSnippets('Şeker, pasta de cacao, jarabe de glucosa, manteca de cacao').length > 0);
  check('"lecitina de girasol" kaynak metinde soyayı çürütür', isAllergenContradictedByText('soy', 'Azúcar, pasta de cacao, emulgente (lecitina de girasol)'));
  check('Almanca "Ölpalme" palm yağı', ids('pflanzliche Fette (Ölpalme, Sonnenblume)').includes('palm_oil'));
  check('OCR "Natriumsccharin" sakarin', ids('Süßungsmittel Natriumcyclamat, Acesulfam K, Natriumsccharin').includes('saccharin'));
}

{
  // Gece denetimi 17. tur (Azerbaycan, Kazakistan, Özbekistan, Pakistan, İran, Irak, Ürdün, Lübnan, Kuveyt)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  const gf = 'Millet flour, rice flour, cornflour, Pistachio, coconut sugar, coconut oil melted, orange blossom water, sea salt.';
  check('Darı / pirinç / mısır unu (cornflour) gluten değil', !textContainsAllergy('gluten', gf) && !scanAllergenKeywords(gf).has('gluten'));
  check('Türkçe "Millet unu, pirinç unu, mısır unu" gluten değil', !scanAllergenKeywords('Millet unu, pirinç unu, mısır unu, Antep fıstığı').has('gluten'));
  check('Buğday unu yine gluten', scanAllergenKeywords('Buğday unu, şeker').has('gluten'));
  check('"Tertiary Butyl Hydroquinone" TBHQ', ids('Antioxidant (Tertiary Butyl Hydroquinone)').includes('tbhq'));
  check('"Partial Hydrogenated Vegetable Oil" trans yağ', ids('Hazelnut Cream 24% [Partial Hydrogenated Vegetable Oil (Coconut, Palm)]').includes('trans_fat'));
}

{
  // Gece denetimi 105 (Vietnam, İsveç/Danimarka)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  const fanta = 'chất điều chỉnh độ acid (330, 331(iii), 452()), chất tạo ngọt tổng hợp (955, 950), chất bảo quản (211), màu tổng hợp (129, 133)';
  const f = ids(fanta);
  check('Vietnamca iç içe parantez "331(iii), 452()" fosfat bulunur', f.includes('phosphate'));
  check('Vietnamca "chất tạo ngọt tổng hợp (955, 950)" sukraloz + asesülfam', f.includes('sucralose') && f.includes('acesulfame'));
  check('Vietnamca "màu tổng hợp (129)" allura red', f.includes('allura_red'));
  check('"tricalcium orthoposphate" (yazım hatası) fosfat', ids('anti-caking agents (tricalcium orthoposphate)').includes('phosphate'));
  const pork = (t) => findDefiniteReligiousViolations('halal', 'Falukorv', t).length > 0;
  check('İsveççe "Gris- och nötkött" domuz', pork('Gris- och nötkött 70%, vatten'));
  check('Fransızca "sel gris" domuz değil', !pork('sel gris, farine'));
}

{
  // Gece denetimi 121 (Kolombiya sosis: tablo satırı + kesik "Nitrito de S…")
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('Besin tablosu "Grasa Trans 0g" trans yağ kartı çıkarmaz', !ids('Pollo, soya, gluten. Grasa Total 4 g Grasa Saturada 1 g Grasa Trans 0g Colesterol 25 mg').includes('trans_fat'));
  check('Çevrilmiş tablo "Trans Yağ 0 g" kart çıkarmaz', !ids('sodyum nitrit, soya. Toplam Yağ 4 g Doymuş Yağ 1 g Trans Yağ 0 g Kolesterol 25 mg').includes('trans_fat'));
  check('İngilizce "Trans Fat 0g" tablo satırı kart çıkarmaz', !ids('Sugar, salt. Trans Fat 0g, Sodium 120mg').includes('trans_fat'));
  check('Gerçek "partially hydrogenated" yine trans yağ', ids('Sugar, partially hydrogenated soybean oil. Trans Fat 0g').includes('trans_fat'));
  check('Kesik OCR "Nitrito de S" nitrit sayılır', ids('Pollo, Espesante Nitrito de S SOYA').includes('nitrite'));
  check('"sin nitritos añadidos" / "sem nitrito" / "libre de nitritos" nitrit sayılmaz', !['sin nitritos añadidos', 'sem nitrito', 'libre de nitritos', 'nitrite free'].some((t) => ids(`Pollo, sal, ${t}`).includes('nitrite')));
  check('"nitrito de sodio" yine nitrit', ids('Pollo, sal, nitrito de sodio').includes('nitrite'));
  check('Nitrit içermeyen metin nitrit çıkarmaz', !ids('Pollo, sal, especias').includes('nitrite'));
}

{
  // Gece denetimi 123 (Coca-Cola ABD karamel sınıfı, Macarca CMC ve alerjen kelimeleri)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  const src = 'carbonated water, high fructose corn syrup, caramel color, phosphoric acid, natural flavors, caffeine.';
  const tr = 'karbonatlı su, yüksek fruktozlu mısır şurubu, karamel renk (E150d), fosforik asit (E338), doğal aromalar, kafein';
  const fixed = stripUnsupportedCaramelClass(tr, src);
  check('Kaynakta karamel sınıfı yoksa çevirideki "(E150d)" atılır', !/150/.test(fixed) && fixed.includes('karamel renk') && fixed.includes('(E338)'));
  check('Sınıfı atılan karamel IV kartı üretmez', !ids(fixed).includes('caramel_iv'));
  check('Kaynakta "E150d" varsa çeviriye dokunulmaz', stripUnsupportedCaramelClass(tr, 'caramel colour E150d, water') === tr);
  check('Kaynakta "caramel colour (class IV)" varsa dokunulmaz', stripUnsupportedCaramelClass(tr, 'water, caramel colour (class IV)') === tr);
  check('Kaynakta "ammonia caramel" varsa dokunulmaz', stripUnsupportedCaramelClass(tr, 'water, ammonia caramel') === tr);
  check('Macarca "karboxi-metil-celluloz" CMC', ids('stabilizátorok (karboxi-metil-celluloz, gumiarábikum)').includes('cmc'));
  const nissin = 'Tészta 91,0% [BÚZALISZT, pálmaolaj, aromák (tartalmaz BÜZÁT, SZÓJÁT)], Nyomokban rákfélét, halat, tejet, puhatestűeket, mustárt és szezámmagot.';
  const found = scanAllergenKeywords(nissin);
  check('Macarca búza / szója / tej / hal / mustár / szezám bulunur', ['gluten', 'soy', 'dairy', 'fish', 'shellfish', 'mustard', 'sesame'].every((a) => found.has(a)));
  check('Macarca "Nyomokban …" cümlesi iz (trace) bölümüne ayrılır', splitTraceText(nissin).traces.includes('halat') && !splitTraceText(nissin).main.includes('halat'));
  check('Macarca "tartalmazhat" iz bölümü', splitTraceText('Víz, cukor. Tejet tartalmazhat.').traces.includes('tartalmazhat'));
  check('Macarca "joghurt (tej)" süt', scanAllergenKeywords('Joghurt (tej), málna').has('dairy'));
  check('Macarca "földimogyoró" yer fıstığı, "mogyoró" fındık', scanAllergenKeywords('földimogyoró').has('peanuts') && scanAllergenKeywords('mogyoró').has('tree_nuts'));
  check('"dioxid / dioxide" ceviz sayılmaz', !scanAllergenKeywords('titanium dioxide, kén-dioxid').has('tree_nuts'));
}

{
  // Gece denetimi 125 (Danca domuz sosisi bağlamı, Kuzey Avrupa alerjen kelimeleri)
  const ids = (text, ctx) => detectHarmfulMatches(text, ctx).map((m) => m.id);
  const sausage = harmfulProductContext({ name: 'Velsmag Julemedister', categories_tags: ['en:prepared-meats', 'en:sausages'] });
  const da = '64 % hakket grisekød, vand, modificeret kartoffelstivelse, salt, tarm af gris, stabilisator (E 331), krydderier';
  check('Danca "grisekød" ile sosis işlenmiş et sayılır', ids(da, sausage).includes('processed_meat'));
  check('İsveççe "fläskkött", Norveççe "svinekjøtt" ile sosis işlenmiş et', ids('Fläskkött 70%, vatten', sausage).includes('processed_meat') && ids('Svinekjøtt 70 %, vann', sausage).includes('processed_meat'));
  check('Et sözcüğü olmayan Danca liste işlenmiş et sayılmaz', !ids('vand, salt, krydderier', sausage).includes('processed_meat'));
  check('Vegan sosis (Danca) işlenmiş et sayılmaz', !ids('kartoffelstivelse, vand, soja', harmfulProductContext({ name: 'Vegansk pølse', categories_tags: ['en:sausages', 'en:plant-based'] })).includes('processed_meat'));
  const has = (text, a) => scanAllergenKeywords(text).has(a);
  check('Fince vehnä / ohramallas gluten', has('vehnäjauho, sokeri', 'gluten') && has('Täysjyväriisi, ohramallas, suola', 'gluten'));
  check('Fince maito / muna / soija / kala', has('Maitojauhe, suola', 'dairy') && has('kananmuna, suola', 'eggs') && has('soijalesitiini', 'soy') && has('kalaöljy, suola', 'fish'));
  check('Fince "maapähkinä" yer fıstığı, "pähkinät" kuruyemiş', has('maapähkinä', 'peanuts') && has('pähkinät', 'tree_nuts'));
  check('Norveççe hvete / melk / egg / soya / fisk', has('hvete, byggmalt', 'gluten') && has('skummet melk', 'dairy') && has('egg, soya', 'eggs') && has('fisk', 'fish'));
  check('Danca hvede / mælk / æg / soja / jordnødder / nødder', has('hvede', 'gluten') && has('sødmælk, smør, fløde', 'dairy') && has('æg', 'eggs') && has('soja', 'soy') && has('jordnødder', 'peanuts') && has('hasselnødder', 'tree_nuts'));
  check('İsveççe vete / mjölk / ägg / jordnötter / senap / sesam', has('vete, havre', 'gluten') && has('mjölkpulver, grädde', 'dairy') && has('ägg', 'eggs') && has('jordnötter', 'peanuts') && has('senap', 'mustard') && has('sesamfrö', 'sesame'));
  check('Skandinav "svovldioxid / svaveldioxid" sülfit', has('svovldioxid', 'sulfites') && has('svaveldioxid', 'sulfites'));
  check('Alerjen kelimeleri sıradan metinde yanlış alarm vermez', scanAllergenKeywords('water, sugar, citric acid, salt, natural flavour, rice, tomato').size === 0);
}

{
  // Gece denetimi 127 (Yeni Zelanda sosis E407a, Slovak Coca-Cola "fruktózovo-glukózový sirup")
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('"thickeners (1442, 1412, 407a, 508, 415)" karagenan (E407a)', ids('thickeners (1442, 1412, 407a, 508, 415)').includes('carrageenan'));
  check('"E407a" ve "processed eucheuma seaweed" karagenan', ids('stabiliser (E407a)').includes('carrageenan') && ids('processed eucheuma seaweed').includes('carrageenan'));
  check('E407 hâlâ karagenan, E4070 değil', ids('thickener (E407)').includes('carrageenan') && !ids('thickener (E4070)').includes('carrageenan'));
  check('Slovakça "fruktózovo-glukózový sirup" mısır şurubu', ids('voda, fruktózovo-glukózový sirup, oxid uhličitý').includes('hfcs'));
  check('Slovakça "glukózovo-fruktózový sirup" mısır şurubu', ids('voda, glukózovo-fruktózový sirup').includes('hfcs'));
  check('Sade "fruktóza" (meyve şekeri) mısır şurubu sayılmaz', !ids('voda, fruktóza, kyselina citrónová').includes('hfcs'));
}

{
  // Gece denetimi 129 (Brezilya Club Social: çevirinin atladığı "CONTÉM TRIGO, SOJA E LEITE" kaynaktan eklenir)
  const src = (t) => [...allergensInSourceText(t)].sort().join(',');
  check('Portekizce "CONTEM DERIVADOS DE TRIGO, SOJA E LEITE" → gluten, süt, soya', src('sal. ALERGICOS: CONTEM DERIVADOS DE TRIGO, SOJA E LEITE. PODE CONTER CENTEIO, CEVADA E AVEIA. CONTEM GLUTEN.') === 'dairy,gluten,soy');
  check('Kaynakta "pode conter" kısmı ana alerjen sayılmaz', !allergensInSourceText('açúcar, sal. PODE CONTER LEITE E AMENDOIM.').has('peanuts') && !allergensInSourceText('açúcar, sal. PODE CONTER LEITE E AMENDOIM.').has('dairy'));
  check('Almanca "Haferflocken" / Portekizce "aveia" gluten', src('Haferflocken, Zucker, Salz') === 'gluten' && src('aveia, açúcar, sal') === 'gluten');
  check('Sade içerik (su, şeker, sitrik asit, tuz, pirinç, domates) alerjen çıkarmaz', src('water, sugar, citric acid, salt, natural flavour, rice, tomato') === '');
  check('Ayçiçek lesitini soya sayılmaz (kaynak)', !allergensInSourceText('Wasser, Zucker, Sonnenblumenlecithin, Salz').has('soy'));
  check('Hindistan cevizi sütü süt alerjeni değil (kaynak)', !allergensInSourceText('Coconut milk, sugar, salt').has('dairy'));
  const pl = (t, a) => allergensInSourceText(t).has(a);
  check('Lehçe mleko / jaja / orzeszki ziemne / ryba / sezam / seler', pl('mleko w proszku', 'dairy') && pl('jaja', 'eggs') && pl('orzeszki ziemne', 'peanuts') && pl('ryba', 'fish') && pl('sezam', 'sesame') && pl('seler', 'celery'));
  check('Çekçe vejce / arašídy / hořčice / oxid siřičitý', pl('vejce', 'eggs') && pl('arašídy', 'peanuts') && pl('hořčice', 'mustard') && pl('oxid siřičitý', 'sulfites'));
  check('Portekizce avelãs / nozes kuruyemiş', pl('avelãs, nozes', 'tree_nuts'));
}

{
  // Gece denetimi 131 (Meksika "Rojo No. 40", Tostitos uydurma titanyum dioksit, Cadbury "Rum & Raisin", Hindistan "Sulphites")
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  const dyes = ids('Colorantes (amarillo No, 6, cúrcuma, rojo No, 40, rojo No,3, azul No, 1)');
  check('"amarillo No, 6 / rojo No, 40 / rojo No,3" boyaları bulunur', ['sunset_yellow', 'allura_red', 'erythrosine'].every((i) => dyes.includes(i)));
  check('"Red No. 40" ve "Yellow No.5" (noktalı) bulunur', ids('colour (Red No. 40, Yellow No.5)').includes('allura_red') && ids('colour (Red No. 40, Yellow No.5)').includes('tartrazine'));
  const tio = ['dioxyde de titane', 'Titandioxid', 'dióxido de titanio', 'biossido di titanio', 'диоксид титана', '二酸化チタン', '二氧化钛', '이산화티타늄', 'dwutlenek tytanu', 'oxid titaničitý'];
  check('Titanyum dioksit çok dilli adlar', tio.every((t) => ids(`colour: ${t}`).includes('titanium_dioxide')));
  check('Kaynakta titan kökü varsa titanyum kartı korunur', ['dioxyde de titane', 'Titandioxid (E171)', 'colorante E 171', 'диоксид титана', '二氧化钛', 'titanium dioxit'].every((t) => sourceMentionsTitanium(`sugar, ${t}`)));
  check('Tostitos kaynağında titan yok → kart çeviri hatası', !sourceMentionsTitanium('DIÓXIDO DE SILICIO, GOMA ARÁBIGA, AMARILLO OCASO FCF, SACAROSA, FLSFATO DE POTASIO'));
  check('"Allergen Information: Contains Milk, Sulphites" sülfit', ids('Sugar, Cocoa Butter. Allergen Information: Contains Milk, Sulphites. May Contain Tree Nuts and Soy.').includes('sulfite'));
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  const rumRaisin = 'Sugar, Cocoa Butter, Raisins (18%*), Milk Solids, Flavours (Natural, Nature Identical and Artificial (Rum, Raisin, Vanilla) Flavouring Substances).';
  check('"Rum & Raisin" adı ve "(Rum, Raisin, Vanilla) Flavouring" kesin haram üretmez', halal('Cadbury Temptations Rum & Raisin Chocolate Bar', rumRaisin).length === 0);
  check('"rum flavour / rum flavoured" kesin haram üretmez', halal('Cake', 'Sugar, rum flavour, cocoa').length === 0 && halal('Ice cream', 'Milk, rum flavoured raisins').length === 0);
  check('Gerçek "dark rum 2%" ve "rum extract" yine alkol', halal('Cake', 'Sugar, dark rum 2%, cocoa').includes('rum') && halal('Cake', 'Sugar, rum extract, cocoa').includes('rum'));
}

{
  // Gece denetimi 134 (Arjantin Coca-Cola "COL 150 d, ACI 338": sınıf kısaltması + INS numarası)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  const coke = 'Agua carbonatada, azúcar o JMAF, COL 150 d, ACI 338, ARO, EDUSUCRALOSA (4,3 MG/100 ml.). Cafeína.';
  check('"COL 150 d" karamel IV, "ACI 338" fosforik asit', ids(coke).includes('caramel_iv') && ids(coke).includes('phosphate'));
  check('"EDU 955 / EDU 950 / CONS 211" tatlandırıcı ve benzoat', ['sucralose', 'acesulfame', 'benzoate'].every((i) => ids('EDU 955, EDU 950, CONS 211').includes(i)));
  check('"col 200 g" (lahana) ve "cons 2024" E-kodu sayılmaz', extractENumbers('col 200 g, sal').length === 0 && extractENumbers('cons 2024 sal').length === 0);
  check('Sınıf kısaltması olmayan "150 d" yine E-kodu değil', !ids('porción 150 d').includes('caramel_iv'));
}

{
  // Product audit #8: iz ifadeleri, OFF alerjen etiketleri, glukoz-fruktoz, nitrit tuzu, fosfat, tanınmayan E-kodları
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  const traced = (t) => splitTraceText(t).traces.length > 0;
  check('Fransızca "Traces éventuelles de soja" / "Pourrait contenir" iz', traced('Sucre, farine. Traces éventuelles de soja, lait.') && traced('Sucre. Pourrait contenir du lait'));
  check('Fransızca "Produit dans un atelier qui utilise du soja" iz', traced('Sucre, farine. Produit dans un atelier qui utilise du soja'));
  check('Almanca "Kann Soja enthalten" / "In einem Betrieb hergestellt" iz', traced('Zucker. Kann Soja enthalten') && traced('Zucker. In einem Betrieb hergestellt, der Soja verarbeitet'));
  check('Felemenkçe "Kan soja bevatten" / "Bevat mogelijk melk" iz', traced('Suiker. Kan soja bevatten') && traced('Suiker. Bevat mogelijk melk'));
  check('İspanyolca/İtalyanca/Çekçe "elaborado en una fábrica", "prodotto in uno stabilimento", "může obsahovat" iz', traced('Azúcar. Elaborado en una fábrica que utiliza leche') && traced('Zucchero. Prodotto in uno stabilimento che lavora latte') && traced('Cukr. Může obsahovat mléko'));
  check('Sıradan içerik cümlesi iz sayılmaz ("kan" tek başına)', !traced('Sugar, flour, salt. Vitamin mix kan niet') && !traced('Zucker, Mehl, Salz'));
  const al = (t) => canonicalizeAllergen(t);
  check('OFF etiketi "sütü" / "Speisequark" / "Butterreinfett" süt', al('sütü') === 'dairy' && al('Speisequark') === 'dairy' && al('Butterreinfett') === 'dairy');
  check('OFF etiketi "Antepfıstığı İçerebilir" / "fındıklı" kuruyemiş, "Yumurtası" yumurta', al('Antepfıstığı İçerebilir') === 'tree_nuts' && al('fındıklı') === 'tree_nuts' && al('Yumurtası') === 'eggs');
  check('"en:pork" / "en:orange" alerjen sayılmaz', al('en:pork') === null && al('en:orange') === null);
  check('Fransızca "sirop de glucose et fructose", İtalyanca "glucosio fruttosio", Portekizce "glucose-frutose"', ids('sirop de glucose et fructose').includes('hfcs') && ids('sciroppo di glucosio-fruttosio').includes('hfcs') && ids('xarope de glucose-frutose').includes('hfcs'));
  // Karar (gece denetimi #272): fruktoz ŞURUBU da eklenmiş serbest şekerdir (kartın dayandığı DSÖ önerisi); tutarlı olarak sayılır.
  // Düz (kristal) fruktoz ayrı bir içeriktir, sayılmaz.
  check('Sade "sirop de fructose" / "jarabe de fructosa" / "fructose syrup" / "fruktosesirup" mısır şurubu (serbest şeker) kartı',
    ['sirop de fructose', 'jarabe de fructosa', 'fructose syrup', 'fruktosesirup', 'sciroppo di fruttosio'].every((x) => ids(x).includes('hfcs')));
  check('Düz "fructose" / "fructosa" / "fruktoz" (şurup değil) mısır şurubu sayılmaz', !ids('sugar, fructose').includes('hfcs') && !ids('azúcar, fructosa').includes('hfcs') && !ids('şeker, fruktoz').includes('hfcs'));
  check('Light & Free (Fransızca "sirop de fructose") HFCS', ids('sirop de fructose (dans variété fraise), fructose').includes('hfcs'));
  check('Türkçe "nitrit tuzu" nitrit, "nitritsiz" değil', ids('et, nitrit tuzu').includes('nitrite') && !ids('et, tuz, nitritsiz').includes('nitrite'));
  check('Fransızca "phosphate de calcium / tricalcique", İtalyanca "fosfato di calcio" fosfat', ['phosphate de calcium', 'phosphate tricalcique', 'fosfato di calcio'].every((t) => ids(`agent: ${t}`).includes('phosphate')));
  check('Fosfatidilkolin (lesitin) fosfat sayılmaz', !ids('émulsifiant: phosphatidylcholine').includes('phosphate'));
  check('E235 / E282 / E428 / E492 / E517 / E959 tanınmayan kod sayılmaz', findUnknownECodes('natamycine E235, propionate E282, E428, E492, E517, E959', []).length === 0);
}

{
  // Gece denetimi 138 (Nutella B-Ready "yeast of beer", Maggi "amonia caramel")
  const halal = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('"yeast of beer" (bira mayası) alkol sayılmaz', halal('Nutella B-Ready', 'wheat flour 16%, yeast of beer, malt extract, salt, skimmed milk powder').length === 0);
  check('"yeast from beer" da alkol değil, gerçek "beer" yine alkol', halal('Snack', 'flour, yeast from beer, salt').length === 0 && halal('Sauce', 'water, beer, salt').includes('beer'));
  check('"dye (amonia caramel)" karamel IV', detectHarmfulMatches('flavor, dye ( amonia caramel), vegetable oil').some((m) => m.id === 'caramel_iv'));
}

{
  // Gece denetimi 140 (Sırbistan / Hırvatistan etiketleri, Fince nduja, "Vegetable Fat Palm")
  const ids = (text, ctx) => detectHarmfulMatches(text, ctx).map((m) => m.id);
  check('Sırpça "sadrži sumpor-dioksid" sülfit; Slovence "žveplov dioksid" sülfit', ids('dehidrisani komadići jabuke (sadrži sumpor-dioksid)').includes('sulfite') && ids('žveplov dioksid').includes('sulfite'));
  check('Sırpça/Hırvatça "natrijum-nitrit" / "natrijev nitrit" nitrit', ids('konzervans: natrijum-nitrit').includes('nitrite') && ids('natrijev nitrit').includes('nitrite'));
  check('Sırpça "mononatrijum-glutaminat" MSG', ids('pojačivač ukusa: mononatrijum-glutaminat').includes('msg'));
  check('"Vegetable Fat Palm" ve "biljno ulje (repičino, palmino)" palm yağı', ids('Vegetable Fat Palm, Honey').includes('palm_oil') && ids('biljno ulje (repičino, palmino)').includes('palm_oil'));
  const nduja = harmfulProductContext({ name: 'Montagna Nduja', categories_tags: ['en:prepared-meats', 'en:salami'] });
  check('Fince "sian kylkisilava" ile salam işlenmiş et', ids('Sian kylkisilava, sianrasva, chilipaprika (6%), suola', nduja).includes('processed_meat'));
  check('Fince vegan lehti "kasvis" işlenmiş et sayılmaz', !ids('kasvisproteiini, vesi, suola', harmfulProductContext({ name: 'Kasvismakkara', categories_tags: ['en:sausages', 'en:plant-based'] })).includes('processed_meat'));
  const traced = (t) => splitTraceText(t).traces.length > 0;
  check('Hırvatça/Sırpça/Slovence "Može sadržati tragove", "Može da sadrži", "Lahko vsebuje" iz', traced('Šećer, brašno. Može sadržati tragove kikirikija') && traced('Šećer. Može da sadrži tragove mleka') && traced('Sladkor. Lahko vsebuje sledi mleka'));
  check('Hırvatça kikiriki / jezgrasto voće alerjen', scanAllergenKeywords('kikiriki').has('peanuts') && scanAllergenKeywords('jezgrasto voće').has('tree_nuts'));
}

{
  // Gece denetimi 142 (Nissin köşeli parantezli E-kodları, OCR yazım hataları)
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  check('"antioxidants [307b, 320, 321]" köşeli parantez BHA/BHT bulunur', ids('palm oil (antioxidants [307b, 320, 321]), salt').includes('bha_bht'));
  check('"stabiliser [340]" köşeli parantez fosfat, "[1400)" karışık parantez E1400', ids('stabiliser [340]').includes('phosphate') && extractENumbers('stabiliser [1400)').includes('e1400'));
  check('Süslü parantez {…} de parantez gibi okunur', ids('colour {150c}').includes('caramel_iv'));
  check('OCR "palm oll" palm yağı, "sodium bezoate" benzoat', ids('sugar, palm oll, salt').includes('palm_oil') && ids('preservative (sodium bezoate)').includes('benzoate'));
}

{
  // Gece denetimi 144 ("GLUTEN İÇERMEZ", sülfitli amonyak karameli, "carragee")
  const ids = (text) => detectHarmfulMatches(text).map((m) => m.id);
  const src = (t) => [...allergensInSourceText(t)].sort().join(',');
  check('"Süt içermez" / "Gluten içermez" alerjen sayılmaz', src('Hindi eti, su, tuz. Süt içermez.') === '' && !scanAllergenKeywords('GLUTEN ICERMEZ, su, tuz').has('gluten'));
  check('"contains no milk or egg" / "does not contain soy" alerjen sayılmaz', src('Sugar, salt. Contains no milk or egg.') === '' && !scanAllergenKeywords('Rice, salt. Does not contain soy').has('soy'));
  check('Gerçek süt ("süt tozu, tuz") yine alerjen', src('şeker, süt tozu, tuz') === 'dairy');
  check('"lactose free" süt ürünü yine süt sayılır', scanAllergenKeywords('lactose free milk, vitamin D').has('dairy'));
  check('"sulphite ammonia caramel" ve "amonyak-sülfit karamel" sülfit kartı değil, karamel IV', ['colour: sulphite ammonia caramel', 'renklendirici: amonyak-sülfit karamel', 'karmel amoniakalno-siarczynowy'].every((t) => ids(t).includes('caramel_iv') && !ids(t).includes('sulfite')));
  check('Gerçek "sülfit içerir" ve "contains sulphites" yine sülfit', ids('Kuru üzüm (sülfit içerir)').includes('sulfite') && ids('caramel colour, sulphites').includes('sulfite'));
  check('"carragee difosfaten" karagenan', ids('stabilisatoren: carragee difosfaten').includes('carrageenan'));
  // Gece denetimi 147 (Palmkem OCR, Endonezce CMC)
  check('"Palmkem" palm çekirdeği yağı (palm yağı değil)', ids('pflanzliches Fett (Kokosnuss, Palmkem Kakaobutter').includes('palm_kernel_oil'));
  check('Endonezce "Karboksi Metil Selulosa" CMC', ids('Penstabil Nabati (Karboksi Metil Selulosa)').includes('cmc') && ids('Karboksimetil Selulosa').includes('cmc'));
  // Gece denetimi 150 (Romence palmier / ciclamați / OCR carboximitriceluloză, uydurma sakarin)
  check('Romence "ulei de palmier" palm yağı, "ciclamați" siklamat, OCR "carboximitriceluloză" CMC', ['ulei de palmier complet hidrogenat'].every((t) => ids(t).includes('palm_oil')) && ids('îndulcitori: ciclamați și acesulfam - K').includes('cyclamate') && ids('stabilizatori: carboximitriceluloză de sodiu').includes('cmc'));
  check('Kaynakta sakarin yoksa sakarin kartı çeviri hatası; gerçek sakarin/E954/zaharină korunur', !sourceMentionsSaccharin('gumă arabică, ciclamați, acesulfam') && ['Sodium saccharin', 'E954', 'zaharină', 'сахарин'].every(sourceMentionsSaccharin));
  // Gece denetimi 152 (Norveççe heleggmasse)
  check('Norveççe "heleggmasse / eggeplomme" yumurta alerjeni', ['Sukker, heleggmasse, hvetemel', 'eggeplomme, salt', 'eggepulver'].every((t) => scanAllergenKeywords(t).has('eggs')));
  // Gece denetimi 154 (Slovakça palmový, OCR cyclalamate)
  check('Slovakça "tuk rastlinný palmový" palm yağı, "sodium cyclalamate" siklamat', ids('tuk rastlinný palmový a kokosový').includes('palm_oil') && ids('sweeteners (sodium cyclalamate, sucrose)').includes('cyclamate'));
  // Gece denetimi 156 (Portekizce "NÃO CONTÉM ACESSULFAME", OCR Aspertam / Paim oil)
  check('"NÃO CONTÉM ACESSULFAME DE POTÁSSIO" asesülfam kartı değil; gerçek asesülfam kalır', !ids('EDULCORANTES: ASPARTAME E SODIO. NÃO CONTÉM ACESSULFAME DE POTÁSSIO (9,0 mg/100 ml), CONSERVADOR').includes('acesulfame') && ids('EDULCORANTES: ASPARTAME, ACESSULFAME DE POTÁSSIO').includes('acesulfame'));
  check('OCR "Aspertam" aspartam, "Paim oil" palm yağı', ids('Süßungsmittel (Aspertam, Acesulfam K)').includes('aspartame') && ids('Sugar Paim oil, Salt').includes('palm_oil'));
  // Gece denetimi 158 (Lehçe "kwas mlekowy" = laktik asit, süt değil)
  check('"kwas mlekowy" / "kyselina mléčná" / "maitohappo" süt alerjeni değil; gerçek süt kalır', ['kwas: kwas mlekowy, stabilizator', 'kyselina mléčná, sůl', 'maitohappo, suola'].every((t) => !scanAllergenKeywords(t).has('dairy')) && scanAllergenKeywords('mleko w proszku, kwas mlekowy').has('dairy'));
  // Gece denetimi 160 (Bernsteinsäure → "benzoinik asit" çeviri hatası)
  check('Kaynakta benzo kökü/E210-213 yoksa benzoat kartı çeviri hatası; gerçek benzoat korunur', !sourceMentionsBenzoate('Säureregulator (Bernsteinsäure), Verdickungsmittel (Guarkernmehl)') && ['Natriumbenzoat', 'sodium benzoate', 'E211', 'benzoato de sodio', 'bensoesyra', 'бензоат натрия'].every(sourceMentionsBenzoate));
  // Pop-Tarts ABD kaydı: OCR "velow 6" = Yellow 6
  check('OCR "velow 6" Yellow 6 (E110) olarak tanınır', ids('red 40, ión envase s (96g) 870 370 velow 6, blue 1').includes('sunset_yellow'));
  // Gece denetimi 164 (Bilz: azorrubina → "eritrosin" çeviri hatası; Cröken: "no hidrogenada" + "grasa trans insignificante")
  check('"azorrubina" karmoizin (E122), "amarillo crepusculo" Yellow 6', ids('AMARILLO CREPUSCULO, AZORRUBINA Y ACESULFAMO').includes('carmoisine') && ids('AMARILLO CREPUSCULO').includes('sunset_yellow'));
  // Gece denetimi 166 (Romence "grasimi de palmier", OCR "benzonat", OCR "maltodern")
  check('Romence "grasimi de palmier" palm yağı, OCR "benzonat de sodiu" benzoat', ids('zahar, grasimi de palmier, faina de grau').includes('palm_oil') && ids('conservant (benzonat de sodiu).').includes('benzoate'));
  check('OCR "maltodern/maltodexrin" malt (gluten) sayılmaz; gerçek malt kalır', !scanAllergenKeywords('sugars (corn maltodern, honey)').has('gluten') && !scanAllergenKeywords('maltodexrin, salt').has('gluten') && scanAllergenKeywords('barley malt extract').has('gluten'));
  // Gece denetimi 168 (Vietnamca dầu cọ, Lehçe/Fince maltodekstr*, rice bran, Fince juustokumina)
  check('Vietnamca "dau co" palm, "dau hat co" palm çekirdeği yağı', ids('shortening (dau co tinh che, stearin tu co tinh che)').includes('palm_oil') && ids('dau hat co, dau co').includes('palm_kernel_oil'));
  check('"maltodekstryna" / "maltodekstriini" ve "rice bran" gluten değil; gerçek malt/buğday kepeği kalır', ['olej, maltodekstryna, zioła', 'maltodekstriini, suola', 'Rice Bran Oil, Green Peas'].every((t) => !scanAllergenKeywords(t).has('gluten')) && scanAllergenKeywords('barley malt').has('gluten') && scanAllergenKeywords('wheat bran').has('gluten'));
  check('"juustokumina" (Fince kimyon) süt değil; gerçek "juusto" kalır', !scanAllergenKeywords('mausteet (kurkuma, juustokumina)').has('dairy') && scanAllergenKeywords('juusto, maito').has('dairy'));
  // Gece denetimi 170 (distarch phosphate fosfat katkısı değil, "gellan" → "jelatin sakızı" çeviri hatası, OCR "paim fruit")
  check('"acetylated distarch phosphate" (modifiye nişasta) fosfat katkı kartı üretmez; gerçek fosfat kalır', !ids('thickeners (acetylated distarch phosphate, pectins, agar)').includes('phosphate') && !ids('kıvam artırıcılar (asetillenmiş distarch fosfat, pektin)').includes('phosphate') && ids('raising agent (sodium phosphate), distarch phosphate').includes('phosphate'));
  // Ürün denetimi #9: OFF etiketlerinde tanınmayan yazılışlar
  check('OFF etiketi: nl:EIKLAR → eggs, nl:Sojasoßenpulver → soy, en:hazlenuts → tree_nuts', canonicalizeAllergen('nl:EIKLAR') === 'eggs' && canonicalizeAllergen('nl:Sojasoßenpulver') === 'soy' && canonicalizeAllergen('en:hazlenuts') === 'tree_nuts');
  // Gece denetimi #76 (Flying Power "Zuckerkulör, E150c/E150d" uydurması; Monster "Yellow #6"; Sondey "Ölplame"; "Acesuliam K"; "Lay&amp;#039;s")
  check('Çeviri "karamel renk (Zuckerkulör, E150c/E150d)" sınıf kodunu kaynakta yoksa atar; kaynakta varsa dokunmaz', stripUnsupportedCaramelClass('karamel renk (Zuckerkulör, E150c/E150d), riboflavin', 'Farbstoffe (Zuckerkulör, Riboflavin)') === 'karamel renk (Zuckerkulör), riboflavin' && stripUnsupportedCaramelClass('karamel (E150d)', 'colour (150d)') === 'karamel (E150d)');
  check('Karamel IV kartı yalnızca sınıf belirtilmişse: "Zuckerkulör"/"caramel color" hayır; "150d", "caramel cu sulfat de amoniu" evet', !caramelClassSupportedBySource('Farbstoffe (Zuckerkulör, Riboflavin)') && !caramelClassSupportedBySource('caramel color') && caramelClassSupportedBySource('colour (150d)') && caramelClassSupportedBySource('caramel cu sulfat de amoniu'));
  check('"YELLOW #6, BLUE #1" Yellow 6 (tartrazin değil); OCR "Ölplame" palm yağı; "Acesuliam K" asesülfam', ids('YELLOW #6, BLUE #1').includes('sunset_yellow') && !ids('YELLOW #6, BLUE #1').includes('tartrazine') && ids('pflanzliche Fette (Ölplame, Sonnenblume, Palmkern, Kokos').includes('palm_oil') && ids('Süßungsmittel Sucralose und Acesuliam K').includes('acesulfame'));
  check('OFF adlarında çift kodlanmış HTML varlıkları çözülür: "Lay&amp;#039;s", "Lindt&amp;Sprüngli"', decodeHtmlEntities('Lay&amp;#039;s') === "Lay's" && offProductName({ product_name: 'Lindt&amp;Sprüngli LINDOR' }) === 'Lindt&Sprüngli LINDOR' && decodeHtmlEntities('Ben & Jerry') === 'Ben & Jerry');
  // Gece denetimi #73 (Crazy Wolf "karmel amoniakalno-siarczynowy" sülfit alerjeni değil; Chipsy "ulja palminih koštica"; Bambi OCR "metabius")
  check('"karmel amoniakalno-siarczynowy" / "sulphite ammonia caramel" sülfit alerjeni değil; gerçek sülfit kalır', ['barwniki (karmel amoniakalno-siarczynowy, ryboflawiny)', 'colour: sulphite ammonia caramel'].every((t) => !scanAllergenKeywords(t).has('sulfites')) && scanAllergenKeywords('siarczyny, dwutlenek siarki').has('sulfites') && scanAllergenKeywords('colour: caramel, sulphites').has('sulfites'));
  check('Sırpça "ulja palminih koštica" palm çekirdeği yağı, OCR "potassium-metabius" sülfit', ids('masnih kiselina kokosovog i/ili ulja palminih koštica').includes('palm_kernel_oil') && ids('antioxidants potassium-metabius aroma').includes('sulfite'));
  // Gece denetimi #74 (Sparletta: "jaune brillant" → "(E110)" uydurması, "jaune de quinoline"; Paldo kesik "color (car"; Norveççe syklamat)
  check('AB uyarı etiketli boya kartı kaynakta yoksa atılır: "jaune brillant" E110 değil; "jaune de quinoline" E104; gerçek E110/"sunset yellow"/"Yellow 6" korunur', !dyeSupportedBySource('sunset_yellow', 'colorants (jaune de quinoline, caramel, bleu brillant, jaune brillant') && dyeSupportedBySource('quinoline_yellow', 'colorants (jaune de quinoline, caramel') && ['colour (E110)', 'sunset yellow', 'ARTIFICIAL COLOR (YELLOW 6)', 'colorant: INS 110'].every((x) => dyeSupportedBySource('sunset_yellow', x)));
  check('Karamel kartı kaynakta karamel/E150 yoksa atılır (kesik "color (car"); gerçek korunur', !sourceMentionsCaramel('flavor enhancer, sugar, color (car') && ['caramel color', 'colour (150d)', 'E150c', 'karamel renklendirici', 'caramelo', 'Zuckerkulör'].every(sourceMentionsCaramel));
  check('Norveççe "natriumsyklamater" siklamat; "Coconut Cream"/"Hindistan cevizi kreması" süt değil', ids('søtstoff (natriumsyklamater, acesulfam K)').includes('cyclamate') && !scanAllergenKeywords('Water, Onion, Coconut Cream, Vinegar').has('dairy') && !scanAllergenKeywords('Hindistan cevizi kreması, Sirke').has('dairy') && scanAllergenKeywords('Cream, sugar').has('dairy'));
  // Gece denetimi #70/#71 (Maggi "stabilisers 405, 415, 466", Selja " - " ayırıcı, Gårdschips Traubenzucker, malto - dextine, OCR "sodium glutamata")
  check('Sınıf adı + parantezsiz/boşluk ayraçlı çıplak INS numaraları: "stabilisers 405, 415, 466", "mineral salts (508 451, 501)"', ids('stabilisers 405, 415, 466) vegetable gum 1412').includes('cmc') && ids('mineral salts (508 451, 501, 500').includes('phosphate') && !ids('colour 150 g net').includes('caramel_iv'));
  check('Fransızca " - " bileşen ayırıcısı: "Huile de coprah hydrogénée - Sirop de glucose" hidrojene yağ; "hydrogenated glucose syrup" hâlâ yağ değil', ids('Sucre - Huile de coprah hydrogénée - Sirop de glucose').includes('hydrogenated_unspecified') && !ids('hydrogenated glucose syrup, sugar').includes('hydrogenated_unspecified'));
  check('Kaynakta şurup kökü yoksa mısır şurubu kartı çeviri hatası ("Traubenzucker"); gerçek şurup korunur', !sourceMentionsSyrup('Traubenzucker (Mais), Salz, Zwiebeln') && ['Glukosesirup', 'sirop de glucoza', 'jarabe de maíz', 'glukoz şurubu', 'corn syrup'].every(sourceMentionsSyrup));
  check('OCR "malto - dextine" malt (gluten) sayılmaz; OCR "sodium glutamata" MSG', !scanAllergenKeywords('caramel ordinaire ; malto - dextine de maïs').has('gluten') && ids('sodium glutamata, acid').includes('msg'));
  // Gece denetimi 181 (ØGO "Glutenfri havre": gluten içermediği belirtilmiş yulaf gluten değil)
  check('"Glutenfri havre" / "Glutenfrei Hafer" / "gluten free oats" / "Havre (glutenfri)" gluten sayılmaz', ['Glutenfri havre', 'Glutenfrei Hafer', 'gluteeniton kaura', 'Gluten-free rolled oats, salt', 'oats (gluten free)', 'Havre (glutenfri)'].every((t) => !scanAllergenKeywords(t).has('gluten')));
  check('Normal yulaf ve buğday yine gluten; "glutenfri" yanında buğday varsa gluten kalır', scanAllergenKeywords('Haferflocken').has('gluten') && scanAllergenKeywords('rolled oats, salt').has('gluten') && scanAllergenKeywords('glutenfri majsmel, hvedemel').has('gluten'));
  // Gece denetimi 178 (Tutti: "INS 331iii" sodyum sitrat → "trisodyum fosfat" çeviri hatası; OCR "Acelsufame", "Sucraiosa")
  check('Kaynakta fosfat kökü/E338-452 yoksa fosfat kartı çeviri hatası; gerçek fosfat korunur', !sourceMentionsPhosphate('ACI: INS 330, ESP: (INS 466, INS 415, INS 440), ACREG: INS 331iii, ANT: INS 300') && ['sodium phosphate', 'fosfato trisódico', 'E339', 'INS 452', 'acidulante ácido fosfórico', 'ACI 338'].every(sourceMentionsPhosphate));
  check('OCR "Acelsufame K" ve "Sucraiosa" tatlandırıcı olarak tanınır', ids('EDU: Sucraiosa (10 mg/100 ml) y Acelsufame K').includes('sucralose') && ids('EDU: Sucraiosa (10 mg/100 ml) y Acelsufame K').includes('acesulfame'));
  // Gece denetimi 176 (Milka Oreo Brownie OCR "grăsime de paimier"; büyük harfli "DOMUZ YAĞI İÇERMEZ")
  check('OCR Romence "grasime de paimier" palm yağı', detectHarmfulMatches('zahar, grasime de paimier, zer praf').some((m) => m.id === 'palm_oil'));
  const halalChk = (name, text) => findDefiniteReligiousViolations('halal', name, text);
  check('Büyük harfli "DOMUZ YAĞI İÇERMEZ / İÇERMEMEKTEDİR" domuz ihlali değil; gerçek "domuz yağı" kalır', halalChk('Mayonez', 'Ürünümüz DOMUZ YAĞI İÇERMEZ.').length === 0 && halalChk('Mayonez', 'Hiçbir ürünümüzde DOMUZ YAĞI İÇERMEMEKTEDİR').length === 0 && halalChk('Mayonez', 'sarımsak, DOMUZ YAĞI, tuz').length > 0);
  // Gece denetimi 174 (Salchichas Corona: "Azicar" → "Azodikarbonamid" çeviri hatası; OCR "metabisuffito")
  check('Kaynakta azodikarbon kökü/E927 yoksa azodikarbonamid kartı çeviri hatası; gerçek korunur', !sourceMentionsAzodicarbonamide('Carne de Ave, Agua, Fécula, Sal Yodatada, Condimentos, Azicar, Fosfatos') && ['azodicarbonamide', 'azodicarbonamida', 'Azodicarbonamid (E927a)', 'E 927', 'азодикарбонамид'].every(sourceMentionsAzodicarbonamide));
  check('OCR "metabisuffito" sülfit', ids('agente de tratamiento de la harina (metabisuffito sódico)').includes('sulfite'));
  // Ürün denetimi #9: Keskinoğlu "…aroma vericisi Alerjen Uyarısı: Hardal, susam, … içerebilir" (hardal "içerir" sanılıyordu)
  const keskin = 'Piliç eti, su, tuz, dana yağı, tulso aroma vericisi Alerjen Uyarısı: Hardal, susam, yumurta, gluten, kereviz, soya proteini ve süt ürünü içerebilir. Ürünlerimiz Islami usullere uygundur.';
  check('"Alerjen Uyarısı: Hardal, susam … içerebilir": ilk alerjen (hardal) de iz miktar sayılır', ['mustard', 'sesame', 'eggs', 'gluten', 'celery', 'soy', 'dairy'].every((id) => isTraceOnlyAllergen(id, keskin)) && !isTraceOnlyAllergen('mustard', 'Su, tuz, hardal, baharat. Susam içerebilir.'));
  check('Kaynakta gellan varsa "jelatin sakızı" çeviri hatası düzeltilir; gerçek jelatin korunur', repairGellanGelatin('pektin, agar, jelatin sakızı', 'pectins, agar, gellan gum') === 'pektin, agar, gellan zamkı' && repairGellanGelatin('jelatin sakızı', 'gellan gum, gelatin') === 'jelatin sakızı');
  check('OCR "paim fruit" palm yağı', ids('vegetable oil (paim fruit and/or maize germ)').includes('palm_oil'));
  check('Kaynakta eritrosin yoksa eritrosin kartı çeviri hatası; gerçek eritrosin korunur', !sourceMentionsErythrosine('AMARILLO CREPUSCULO, AZORRUBINA') && ['eritrosina', 'Erythrosin', 'E127', 'Red 3', 'rojo no. 3'].every(sourceMentionsErythrosine));
  check('"no hidrogenada" / "non-hydrogenated" / "sin grasas hidrogenadas" hidrojenasyon sayılmaz; gerçek hidrojene korunur', ['grasa vegetal no hidrogenada*, avena', 'non-hydrogenated vegetable fat', 'sem gordura hidrogenada'].every((t) => !sourceMentionsHydrogenation(t)) && ['aceite parcialmente hidrogenado', 'partially hydrogenated soybean oil', 'gehärtete Fette'].every(sourceMentionsHydrogenation));
  // Gece denetimi 78 (Postobón "rojo 5 y azul 1" → çeviri "tartrazin (E102)"; IKEA Letonca "palmu eļļa"; Romence "nehidrogenate")
  const postobon = 'Agua carbonatada, azúcar, sabor artficial acidulante (ácido citrico), conservante (benzoato de sodio) y colorantes artificiales (rojo 5 y azul 1).';
  check('Kaynak "rojo 5 y azul 1" ise tartrazin/E102 kartı çeviri uydurması sayılır', !dyeSupportedBySource('tartrazine', postobon));
  check('Letonca "palmu eļļa / palmu augļu sēklu tauki" palm yağı', ids('margarīns (augu tauki un eļļas [palmu, šī, palmu augļu sēklu, rapšu sēklu])').includes('palm_oil') || ids('palmu eļļa, cukurs').includes('palm_oil'));
  check('Romence "grăsimi vegetale nehidrogenate" hidrojenasyon sayılmaz', !sourceMentionsHydrogenation('grăsimi vegetale nehidrogenate, apă'));
  // Gece denetimi 85 (Rica Salchicha: OCR "Cerds Res y Polo" = "cerdos, res y pollo" domuz içerir)
  check('İspanyolca çoğul "cerdos" ve OCR "cerds" domuz sayılır (helal ve koşer); "cerdo" ile aynı kesin ihlal', ['Salchicha: carne de cerdos, res y pollo', 'Salchcha Mota Ce cerds Res y Polo'].every((x) => findDefiniteReligiousViolations('halal', '', x).length > 0 && findDefiniteReligiousViolations('kosher', '', x).length > 0));
  // Domuz kelimesi yalnızca tat adıysa kesin ihlal değil, "şüpheli" (Lay's Jamón Serrano; kullanıcı kararı)
  const hv = (n, x) => findDefiniteReligiousViolations('halal', n, x);
  check('Domuz kelimesi tat adıysa kesin haram değil: "sabor jamón serrano", "(jamón serrano)" aroma, "bacon flavour", "arôme jambon", "jambon aromalı", "Schinkengeschmack"', [
    ["Lay's Jamón Serrano", 'Papas fritas, aceite de girasol, sal, saborizante sabor jamón serrano, maltodextrina'],
    ["Lay's Jamón Serrano", 'Papas, aceite, sal, aromatizante idéntico al natural (jamón serrano), maltodextrina'],
    ['Chips', 'potatoes, oil, bacon flavour'],
    ['Chips', 'pommes de terre, huile, arôme jambon fumé'],
    ['Cips', 'patates, yağ, jambon aromalı çeşni'],
    ['Chips', 'Kartoffeln, Öl, Schinkengeschmack'],
    ['Smoky Bacon Flavour Crisps', 'potatoes, sunflower oil, smoky bacon flavour seasoning'],
  ].every(([n, x]) => hv(n, x).length === 0));
  check('Etin kendisi geçiyorsa kesin ihlal kalır: "jamón, sal", "bacon (pork)", ad "Jamón Serrano" + içindekilerde tat ifadesi yok, "pork flavour" yanında "pork fat"', [
    ['Jamón Serrano', 'Jamón, sal, conservador'],
    ['Crisps', 'potatoes, bacon (pork), salt'],
    ['Jamón Serrano', 'sal, azúcar, conservador'],
    ['Noodles', 'wheat flour, pork flavour, pork fat'],
    ['Cips', 'patates, domuz yağı, jambon aromalı çeşni'],
  ].every(([n, x]) => hv(n, x).length > 0));
  check('Yapay zekâ kaygısı "jamon serrano aromalı hazırlık" kesin kanıt sayılmaz; "domuz eti" kaygısı sayılır', !hasDefiniteHalalEvidence("Lay's Jamón Serrano", 'Papas, sal, saborizante sabor jamón serrano', ['jamon serrano aromalı hazırlık']) && hasDefiniteHalalEvidence('Chips', 'patates', ['domuz eti']));
  check('findPorkTasteMentions: tat ifadesini bulur; gerçek et ya da ilgisiz metinde boş döner', findPorkTasteMentions('Papas, sal, saborizante sabor jamón serrano, maltodextrina').length === 1 && findPorkTasteMentions('potatoes, oil, bacon flavour').length === 1 && findPorkTasteMentions('Jamón, sal, conservador').length === 0 && findPorkTasteMentions('su, şeker, doğal aroma, vanilya aroması').length === 0);
  // Gece denetimi 89 (Schär "soy bran" → gluten; Mutti Türkçe "arpacık soğan" → arpa; Kelly's "Sülfit içerebilir" izi; Fransızca SO2)
  check('"soy bran / soya kepeği / corn bran" ve "arpacık soğan" (şalot) gluten değildir; gerçek buğday/arpa kepeği ve arpa glutendir', ['soy protein, soy bran', 'soya kepeği, tuz', 'corn bran, salt', 'havuç, arpacık soğan, doğal aroma'].every((x) => !scanAllergenKeywords(x).has('gluten')) && ['wheat bran, salt', 'buğday kepeği', 'arpa maltı, su', 'barley, water'].every((x) => scanAllergenKeywords(x).has('gluten')));
  check('Fransızca/İtalyanca/İspanyolca/Portekizce/Hollandaca kükürt dioksit sülfit katkısı sayılır; "Sülfit ve türevleri içerebilir" izi katkı değil', ['dioxyde de soufre, sucre', 'anidride solforosa', 'diossido di zolfo', 'dióxido de azufre', 'dioxido de enxofre', 'zwaveldioxide'].every((x) => ids(x).includes('sulfite')) && !ids('Eser miktarda Soya, Kükürtdioksit, Sülfit ve türevleri içerebilir.').includes('sulfite'));
  // Gece denetimi 92 (Tomi Ketchup "oţet-din-vin"; Blue Demon "NO CONSUMIR CON ALCOHOL" uyarısı; Hacendado "mısır semolinası"; Santa Maria "kajun biberi")
  check('Rumence tireli "oţet-din-vin" (şarap sirkesi) helalde alkol sayılmaz; gerçek "vin"/"vino" içeriği hâlâ yakalanır', findDefiniteReligiousViolations('halal', '', 'Piure-de-roșii, zahăr, oţet-din-vin, sare').length === 0 && findDefiniteReligiousViolations('halal', '', 'Piure-de-roșii, vin roșu, sare').includes('vin'));
  check('"Alkolle tüketmeyin" uyarı cümleleri (İspanyolca/İngilizce/Almanca/Fransızca/Portekizce) kesin haram değildir; içerikteki alkol hâlâ yakalanır', ['SE SUGIERE NO CONSUMIR CON ALCOHOL MANTENER FUERA DEL ALCANCE DE LOS NINOS', 'Do not mix with alcohol.', 'Nicht mit Alkohol konsumieren', 'Ne pas consommer avec de l’alcool', 'Não consumir com álcool'].every((x) => findDefiniteReligiousViolations('halal', '', `agua, taurina, ${x}`).length === 0) && findDefiniteReligiousViolations('halal', '', 'agua, alcohol, taurina').includes('alcohol'));
  check('"mısır semolinası / sémola de maíz / corn semolina" gluten değildir; buğday irmiği (semolina) gluten kalır', ['mısır semolinası, ayçiçeği yağı', 'sémola de maíz, sal', 'corn semolina, salt'].every((x) => !scanAllergenKeywords(x).has('gluten')) && scanAllergenKeywords('semolina, su').has('gluten'));
  check('"kajun biberi / cajun" kuruyemiş (kaşu) değildir; gerçek kaşu fıstığı kuruyemiştir', ['soğan, kajun biberi, zerdeçal', 'cajun spice, salt'].every((x) => !scanAllergenKeywords(x).has('tree_nuts')) && scanAllergenKeywords('kaju fıstığı, tuz').has('tree_nuts'));
  // Gece denetimi 94 (Pepsi Vietnam bozuk etiket → "palm yağı CO"; Ledo/Mesterbakeren tam hidrojene yağ)
  check('Palm yağı kartı yalnızca kaynak palm kökünü gösteriyorsa korunur (bozuk Vietnamca etiket → atılır); gerçek palm yazımları ve Latin olmayan alfabeler korunur',
    !sourceMentionsPalm('Nudc báo hoa CO, dudng mia, duong HFCS, mau thuc phám (150d), chát diéu chinh do axit (338), caffein, chát on dinh (414). thon hdp hudng tu nhiên.')
    && ['Dầu cọ, đường', 'minyak sawit, gula', 'vegetable oil (palm), salt', 'Palmöl, Zucker', 'palmuöljy, sokeri', 'huile de palmiste', 'زيت النخيل، سكر', '棕榈油、白砂糖'].every((x) => sourceMentionsPalm(x)));
  check('Tam hidrojene yağ (Hırvatça "potpuno hidrogenirana", Norveççe "fullherdet", İsveççe "fullhärdat") trans yağ değildir: belirtilmemiş hidrojene yağ uyarısı yok; "hidrogenirana mast" tek başına hâlâ uyarır',
    ['Voda, potpuno hidrogenirana repičina mast, sol', 'vegetabilsk olje og fett (rapsolje, fullherdet raps, kokos), salt', 'palmolja, fullhärdat rapsfett'].every((x) => !ids(x).includes('hydrogenated_unspecified'))
    && ids('Voda, hidrogenirana repičina mast, sol').includes('hydrogenated_unspecified'));
  // Gece denetimi 95 (OCR yazım hataları: Lay's "glotamate", Pascual "acesufamé", Hamé "glutaman"; Slovakça "SOJU/VAJCIA"; Woolworths besin tablosu "Trans fat" başlığı)
  check('OCR bozuk MSG/asesülfam yazımları ve Slovakça "glutaman" katkıyı bulur', ids('flavour enhancers (monosodium glotamate, disodium 5-ribonucleotide)').includes('msg') && ids('zvýrazňovač chuti: glutaman 160g otnost: sodný').includes('msg') && ids('sweeteners: acesufamé k(E99), sucralose').includes('acesulfame'));
  check('Slovakça "Môže obsahovať SOJU, MLIEKO, VAJCIA" soya, süt ve yumurtayı bulur', ['soy', 'dairy', 'eggs'].every((a) => scanAllergenKeywords('Môže obsahovať SOJU, MLIEKO, VAJCIA.').has(a)));
  check('Besin tablosu başlığı "Trans fat Monounsaturated fat …" ya da "Trans fat <0,1 g" kısmen hidrojene yağ kartı değildir; "contains trans fat" ve gerçek kısmen hidrojene yağ hâlâ yakalanır', !ids('Total fat of which: Saturated fat Trans fat Monounsaturated fat Polyunsaturated fat Per 100 g').includes('trans_fat') && !ids('Trans fat &lt;0,1 g Monounsaturated fat 14,3 g').includes('trans_fat') && ids('partially hydrogenated soybean oil').includes('trans_fat') && ids('Contains trans fat, sugar').includes('trans_fat'));
  // Gece denetimi 96/97 (İspanyolca palma/MSG yazımları, Letonca karaginäns, İtalyanca maltodestrine, benzoat+C vitamini kaynak dilde)
  check('İspanyolca "manteca de palma", OCR "paimal" palm yağı; "glutamato de monosodio" MSG; Letonca "karaginäns" karagenan; OCR "asesolfam-k" asesülfam bulunur',
    ids('AZÚCAR, MANTECA DE PALMA FRACCIONADA, CHIPS').includes('palm_oil') && ids('aceite vegetal (de paimal, saborizantes naturales').includes('palm_oil')
    && ids('potenciadores del sabor (quanilato disódico, glutamato de monosodio)').includes('msg') && ids('guāra sveķi, karaginäns').includes('carrageenan') && ids('asp sukraloz, asesolfam-k ( 60 sakiz').includes('acesulfame'));
  check('İtalyanca "maltodestrine" ve OCR "maltodet" (maltodekstrin) gluten sayılmaz; arpa maltı hâlâ gluten',
    !scanAllergenKeywords('zucchero, maltodestrine, amido di riso').has('gluten') && !scanAllergenKeywords('aroma veric p12 maltodet bitkisel yag').has('gluten') && scanAllergenKeywords('barley malt, sugar').has('gluten'));
  check('Benzoat + C vitamini birleşik kartı kaynak dilde de çalışır (İspanyolca "benzoato de sodio" + "Acido ascórbico"); C vitamini yoksa yalnız benzoat',
    ids('0,03% de benzoato de sodio como conservador, vitaminas B1 (Tiamina) y C (Acido ascórbico)').includes('benzoate_ascorbate') && !ids('0,03% de benzoato de sodio como conservador, vitamina B1').includes('benzoate_ascorbate') && ids('0,03% de benzoato de sodio como conservador').includes('benzoate'));
  // Gece denetimi 99 (Gårdschips "Traubenzucker (Mais)" → "mısır şurubu"; Fanta Şili OCR "denzoato de sodio", "polifosia")
  check('Kaynakta Traubenzucker/dextrose varken çevirideki "mısır şurubu / corn syrup" dekstroza çevrilir; kaynakta gerçek şurup varsa dokunulmaz',
    repairDextroseSyrup('Mısır şurubu, Tuz, Soğan', 'Traubenzucker (Mais), Salz, Zwiebeln') === 'dekstroz, Tuz, Soğan'
    && repairDextroseSyrup('corn syrup, salt', 'dextrose, salt') === 'dekstroz, salt'
    && repairDextroseSyrup('Mısır şurubu, tuz', 'Glukosesirup, Salz') === 'Mısır şurubu, tuz'
    && repairDextroseSyrup('Mısır şurubu, tuz', 'Maissirup, Traubenzucker') === 'Mısır şurubu, tuz'
    && !ids('%66 Patates, Dekstroz, Tuz').includes('hfcs'));
  check('OCR "denzoato de sodio" benzoat, "polifosia" (polifosfat) fosfat kaynağı sayılır',
    sourceMentionsBenzoate('almidón modificads, denzoato de sodio, citrato') && ids('denzoato de sodio').includes('benzoate') && sourceMentionsPhosphate('ácido citrico, polifosia SO SECO'));
  // Gece denetimi 102 (Dulano Pepperoni: OCR "Sodium Ty Nitrite")
  check('"nitrite" kelimesi (OCR\'de "Sodium Ty Nitrite" gibi bozulmuş) nitrit kartı; "nitrite free / no nitrites added / without nitrite" kart değil',
    ids('Preservative: Sodium Ty Nitrite. Made with 127g of pork').includes('nitrite') && ids('Preservative: Sodium Nitrite (E250)').includes('nitrite')
    && ['No nitrites added, salt', 'without nitrite, salt', 'Free from nitrite', 'Nitrite free ham', 'sin nitritos añadidos'].every((x) => !ids(x).includes('nitrite')));
  // Haftalık ürün denetimi 12 (Lay's "glutamate", Felemenkçe "natriumglutamaat", İspanyolca "caramelo amoniacal", Türkçe "nitrit")
  check('Çıplak "glutamate/glutamat/glutamaat/glutamato" ve "natriumglutamaat" MSG kartı; "no added glutamate / ohne Glutamat / sin glutamato / MSG free" kart değil; glutamin ve glutamik asit kart değil',
    ['flavour enhancer: glutamate', "yogurt and herbs flavour [whey powder, glutamate, disodium 5'-ribonucleotides)", 'natriumglutamaat', 'Geschmacksverstärker: Glutamat', 'glutamato monosodico'].every((x) => ids(x).includes('msg'))
    && ['no added glutamate', 'MSG free, salt', 'glutamine, sugar', 'glutamic acid', 'sin glutamato', 'free from glutamate', 'kein Glutamat zugesetzt', 'ohne Glutamat'].every((x) => !ids(x).includes('msg')));
  check('"caramelo amoniacal / caramel ammoniacal" karamel IV kartı; sınıfı belirtilmeyen "color caramelo" kart değil',
    ['caramelo amoniacal', 'caramel ammoniacal', 'caramello ammoniacale'].every((x) => ids(x).includes('caramel_iv')) && ['color caramelo', 'caramel color', 'colorante caramelo'].every((x) => !ids(x).includes('caramel_iv')));
  check('Felemenkçe "maïssiroop" ve Rumence "sirop de porumb" mısır şurubu kartı',
    ids('maïssiroop, suiker').includes('hfcs') && ids('sirop de porumb, zahăr').includes('hfcs'));
  check('Çıplak Türkçe "nitrit" kartı; "nitrit içermez / nitritsiz / nitrit ilavesiz / nitrit katılmamıştır" kart değil',
    ids('nitrit, tuz').includes('nitrite') && ['nitrit içermez', 'nitritsiz', 'nitrit ilavesiz', 'nitrit katılmamıştır'].every((x) => !ids(x).includes('nitrite')));
  check('Norveççe/İsveççe "cellulosegummi" ve diğer dillerdeki selüloz gam adı CMC kartı',
    ['stabilisator (cellulosegummi)', 'cellulosagummi, salt', 'zellulosegummi', 'gomme de cellulose', 'goma de celulosa'].every((x) => ids(x).includes('cmc')));
  check('Kesilmiş "Ürünlerimizde domuz eti ve türevleri" (yoktur kırpılmış) kesin haram değil; olumlu cümle hâlâ yakalanır',
    findDefiniteReligiousViolations('halal', 'Hindi Salam', 'Hindi eti. Ürünlerimizde domuz eti ve türevleri').length === 0
    && findDefiniteReligiousViolations('halal', 'Salam', 'Domuz eti, tuz').length > 0);
  check('Brezilya Portekizcesi "garragena" karagenan; Endonezce "sukralosa" sukraloz; Fransızca "carboxyméthyle cellulose" CMC kartı',
    ids('glúten de trigo, garragena, água').includes('carrageenan') && ids('Pemanis Buatan (Asesulfam-K, Sukralosa)').includes('sucralose')
    && ids('acide citrique, carboxyméthyle cellulose stabilisant').includes('cmc'));
  check('Fransızca "mélangé avec de l\'alcool" uyarısı (enerji içeceği) kesin haram değil; gerçek alkol hâlâ yakalanır',
    findDefiniteReligiousViolations('halal', 'Energy', "Ne convient pas aux personnes mélangé avec de l'alcool. Ne convient pas aux sensibles à la caféine.").length === 0
    && findDefiniteReligiousViolations('halal', 'Liqueur', 'eau, alcool, sucre').length > 0);
  check('OFF alerjen etiketi "nl:sojaproteïnen" (soya proteinleri) soya olarak tanınır', canonicalizeAllergen('nl:sojaproteïnen') === 'soy' && canonicalizeAllergen('nl:sojaproteinen') === 'soy');
}

fs.rmSync(outDir, { recursive: true, force: true });

if (failures > 0) {
  console.error(`\nKatkı testleri: ${failures} başarısız, ${passed} başarılı.`);
  process.exit(1);
}
console.log(`Katkı testleri geçti: ${passed} kontrol, ${LABELS.length} gerçek etiket.`);
