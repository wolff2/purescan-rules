// İçindekiler metni doğrulama + dile göre "okunamadı" yedek metni.

const PLACEHOLDER_PATTERNS: RegExp[] = [
  /deney[\s_-]*[iİıI][cç]indekiler/i,
  /[iİıI][cç]indekiler[\s_-]*(en|tr|de|fr|es|it|pt|ru|ar|zh)\s*$/i,
  /^\s*(test|dummy|placeholder|sample|example|lorem ipsum)\b[\s\S]{0,30}$/i,
  /^\s*ingredients?[\s_:-]*(en|tr|de|fr|es|it|pt|ru|ar|zh|text|data)?\s*$/i,
  /^\s*(n\/?a|none|null|undefined|unknown|-+|\?+|\.+)\s*$/i,
  /^\s*[a-z]{2}\s*:\s*$/i,
  // Herhangi bir dilde "test/deneme" öneki + "Ingredients-EN" kalıbı: "实验-Ingredients-EN",
  // "Test-Ingredients-FR", "Essai ingrédients". Kısa metin kontrolü aşağıda yapılır.
  /(^|[\s_-])(ingredients?|ingr[ée]dients?|zutaten|ingredientes|ingredienti|i̇?[cç]indekiler)[\s_-]*(en|tr|de|fr|es|it|pt|ru|ar|zh|nl|pl)\s*$/i,
  /^\s*(实验|試験|测试|テスト|test|deney|essai|prueba|versuch|prova|teste|тест|اختبار)[\s_-]*(ingredients?|ingr[ée]dients?|zutaten|ingredientes|ingredienti|i̇?[cç]indekiler)?\b/iu,
];

// İçindekiler yerine yalnızca bir pazarlama/etiket iddiası girilmiş kayıtlar:
// "İçindekiler Listesi: Gluten Freee", "Sans gluten", "100% natural", "Halal".
// Bunlar içerik listesi değildir; analiz edilirse "gluten içerir" gibi ters sonuçlar çıkar.
const HEADING_RE = /^\s*(içindekiler(\s+listesi)?|ingredients?(\s+list)?|ingr[ée]dients?|zutaten|ingredientes|ingredienti|ingredi[ëe]nten)\s*[:\-–]?\s*/iu;
const CLAIM_ONLY_RE = /^(?:[\s,.;:!*\-–/]|gluten\s*-?\s*fre+e?|gluten\s*frei|sans\s+gluten|glutensiz|senza\s+glutine|sin\s+gluten|glutenvrij|lactose\s*-?\s*fre+e?|laktozsuz|sans\s+lactose|halal|helal|bio|organic|organique|biologique|vegan|vegetarian|v[ée]g[ée]tarien|natural|naturel|nat[üu]rlich|do[ğg]al|100\s*%|%\s*100|no\s+additives?|katk[ıi]s[ıi]z|sans\s+additifs?)+$/iu;
function isOnlyClaims(text: string): boolean {
  // Türkçe büyük İ için tr-TR küçük harf; "Ingrédients" gibi Latin I ise ı → i ile düzeltilir.
  const body = text.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(HEADING_RE, '').trim();
  return body.length > 0 && body.length < 60 && CLAIM_ONLY_RE.test(body);
}

// OFF'ta içindekiler alanına bazen ambalajın başka bir bölümü girilir: üretici /
// dağıtıcı adresi, telefon, web sitesi ("www.nestlemaghreb.com", "53-05-13").
// Web adresi VE yüksek rakam oranı birlikte varsa metin içindekiler listesi sayılmaz.
// (Gerçek listelerin sonunda da adres olabilir ama rakam oranı düşüktür.)
function looksLikeContactInfo(text: string): boolean {
  if (!/(www\.|https?:\/\/|\.com\b|\.net\b|@[a-z0-9-]+\.)/i.test(text)) return false;
  const chars = text.replace(/\s+/g, '');
  if (chars.length === 0) return false;
  const digits = (chars.match(/[0-9]/g) || []).length;
  return digits / chars.length >= 0.1;
}

// OFF'ta içindekiler alanına bazen ürünün adı girilir:
// "Tr:Ülker Hanimeller Pastane Usulü Mahlepli Tuzlu Kurabiye". Ayraç (virgül, noktalı
// virgül, parantez) olmayan ve markayı içeren ya da kelimelerinin çoğu ürün adında geçen
// metin içerik listesi sayılmaz. Tek malzemeli ürünler ("Natürel sızma zeytinyağı")
// markayı içermediği ve dil öneki taşımadığı için etkilenmez.
const foldWords = (value: string): string[] => value
  .toLocaleLowerCase('tr-TR').replace(/ı/g, 'i')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .split(/[^\p{L}\p{N}]+/u)
  .filter((word) => word.length >= 3);

function looksLikeProductName(text: string, product?: { name?: string | null; brand?: string | null }): boolean {
  if (!product || /[,;()]/.test(text)) return false;
  const hasLangPrefix = /^\s*[a-z]{2}\s*:/i.test(text);
  const words = foldWords(text.replace(/^\s*[a-z]{2}\s*:/i, ''));
  if (words.length < 3) return false;
  const brandWords = foldWords(String(product.brand || '').split(',')[0] || '');
  if (brandWords.length > 0 && brandWords.every((word) => words.includes(word))) return true;
  const nameWords = new Set(foldWords(`${product.name || ''} ${product.brand || ''}`));
  if (!hasLangPrefix || nameWords.size === 0) return false;
  return words.filter((word) => nameWords.has(word)).length / words.length >= 0.7;
}

// OFF etiket listesinden (ingredients_tags) türetilmiş metin: "Oat Flakes, Cereal, Oat,
// Tr:Tam Buğday Unu, Tr:Palm, Dairy …". Üst kategoriler ve tanınmayan "tr:" kodları
// içerir; gerçek bir içindekiler listesi değildir.
function looksLikeTaxonomyDump(text: string): boolean {
  const prefixed = text.match(/(^|,)\s*[a-z]{2}:\s*\S/gi) || [];
  return prefixed.length >= 3;
}

/**
 * Boş, çok kısa, test/placeholder ya da içindekiler yerine iletişim bilgisi / iddia /
 * ürün adı olan metin mi? Ürün adı kontrolü için `product` (ad + marka) verilmelidir.
 */
export function isPlaceholderIngredients(value: unknown, product?: { name?: string | null; brand?: string | null }): boolean {
  const text = String(value ?? '').replace(/<[^>]*>/g, ' ').trim();
  if (text.length < 5) return true;
  if (!/[a-zA-ZÀ-ɏͰ-ϿЀ-ӿ؀-ۿ一-鿿]{3}/.test(text)) return true;
  if (looksLikeContactInfo(text)) return true;
  if (isOnlyClaims(text)) return true;
  if (looksLikeProductName(text, product)) return true;
  if (looksLikeTaxonomyDump(text)) return true;
  // Gerçek içerik listeleri uzundur; kalıplar yalnızca kısa metinlere uygulanır.
  if (text.length >= 60) return false;
  const folded = text.replace(/[İı]/g, "i").toLowerCase();
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(folded));
}

const UNREADABLE_BY_LANGUAGE: Record<string, string> = {
  turkish: 'İçindekiler bilgisi ambalajdan okunamadı.',
  english: 'Ingredient information could not be read from the packaging.',
  spanish: 'No se pudo leer la información de ingredientes del envase.',
  french: "Les informations sur les ingrédients n'ont pas pu être lues sur l'emballage.",
  german: 'Die Zutatenliste konnte von der Verpackung nicht gelesen werden.',
  arabic: 'تعذرت قراءة معلومات المكونات من العبوة.',
  italian: 'Non è stato possibile leggere le informazioni sugli ingredienti dalla confezione.',
  russian: 'Не удалось прочитать информацию о составе с упаковки.',
  portuguese: 'Não foi possível ler as informações de ingredientes da embalagem.',
  chinese: '无法从包装上读取成分信息。',
};

const SHORT_TO_NAME: Record<string, string> = {
  tr: 'turkish', en: 'english', es: 'spanish', fr: 'french', de: 'german',
  ar: 'arabic', it: 'italian', ru: 'russian', pt: 'portuguese', zh: 'chinese',
};

/** Hedef dil adına ("Turkish", "tr" vb.) göre yedek metin döner. */
export function ingredientsUnreadableText(language?: string): string {
  const key = String(language || 'english').toLowerCase();
  const name = SHORT_TO_NAME[key] || key;
  return UNREADABLE_BY_LANGUAGE[name] || UNREADABLE_BY_LANGUAGE.english;
}

/** Placeholder/boş ise yedek metni, değilse temizlenmiş metni döner. */
export function ingredientsOrFallback(value: unknown, language?: string): string {
  return isPlaceholderIngredients(value)
    ? ingredientsUnreadableText(language)
    : String(value).trim();
}

// Etikette yalnızca sınıf adıyla yazılan katkılar ("Tatlandırıcılar, Koruyucular",
// "sweeteners, preservatives, colours"): hangi madde olduğu bilinmediği için
// değerlendirilemez; kullanıcıya bu açıkça söylenir. Ardından parantez, iki nokta
// veya E-kodu geliyorsa ad belirtilmiş sayılır.
// Türkçede ad sınıftan önce gelebilir ("Beta Karoten Renklendirici", "Karamel Renklendirici"): sınıf
// kelimesinden önce aynı öğede bir madde adı varsa ad belirtilmiş sayılır. Yalnızca "yapay / doğal /
// artificial / natural" gibi niteleyiciler sınıfı adsız bırakır.
const UNNAMED_CLASS_RE = new RegExp(
  '(?<=(?:^|[,;:(\\[]|\\s(?:ve|and|et|und|y))\\s*(?:(?:yapay|doğal|sentetik|artificial|natural|added|permitted|naturels?|naturelles?|artificiels?|natürliche|künstliche|naturali|artificiali|naturales|artificiales)\\s+)?)(tatlandırıcı(?:lar)?|koruyucu(?:lar)?|renklendirici(?:ler)?|renk vericiler?'
  + '|sweeteners?|preservatives?|colou?rs|colou?rings?'
  + '|[ée]dulcorants?|conservateurs?|colorants?'
  + '|süßungsmittel|konservierungsstoffe?|farbstoffe?'
  + '|edulcoranti|conservanti|coloranti|edulcorantes|conservantes|colorantes)'
  + '(?=\\s*(?:[,.;]|$|\\s(?:ve|and|et|und|e|y)\\s))',
  'giu',
);

/** Adı belirtilmeden yazılmış katkı sınıfları (metinde geçtiği haliyle, tekrarsız). */
export function findUnnamedAdditiveClasses(text: unknown): string[] {
  const found = new Map<string, string>();
  for (const match of String(text ?? '').matchAll(UNNAMED_CLASS_RE)) {
    const key = match[1].toLocaleLowerCase('tr-TR');
    if (!found.has(key)) found.set(key, match[1]);
  }
  return Array.from(found.values()).slice(0, 4);
}

// Çeviri bazen ondalık virgülden sonra boşluk bırakıyor: "%3, 4" / "(1, 3%)".
// Yalnızca yüzde işaretine bitişik sayı çiftleri birleştirilir (liste virgülleri bozulmaz).
// Katkı sınıfından sonra "E" harfi olmadan yazılmış numaralar: "Koruyucular (211)",
// "Asitlik Düzenleyiciler 334", "Preservatives: 202, 211" → E211, E334, E202. Yalnızca sınıf adından
// hemen sonraki numaralar (100–1599) ve birim/yüzde almayanlar dönüştürülür.
const ADDITIVE_CLASS_RE = /(koruyucu\p{L}*|preservatives?|conservateurs?|konservierungsstoffe?|conservantes?|conservanti|renklendirici\p{L}*|colou?rs?|colorants?|farbstoffe?|coloranti|asitlik düzenleyici\p{L}*|asitlik duzenleyici\p{L}*|acidity regulators?|correcteurs? d'acidité|säureregulatoren?|sauerungsmittel|säuerungsmittel|stabilizör\p{L}*|stabilizor\p{L}*|stabili[sz]ers?|stabilisants?|stabilisatoren?|emülgatör\p{L}*|emulgator\p{L}*|emulsifiers?|émulsifiants?|emulgatoren?|antioksidan\p{L}*|antioxidants?|antioxydants?|antioxidationsmittel|tatlandırıcı\p{L}*|sweeteners?|édulcorants?|süßstoffe?|kıvam artırıcı\p{L}*|thickeners?|épaississants?|verdickungsmittel|aroma artırıcı\p{L}*|aroma arttırıcı\p{L}*|lezzet arttırıcı\p{L}*|lezzet artırıcı\p{L}*|topaklanma(?:yı)? önleyici(?: madde\p{L}*)?|anti-?caking agents?|antiagglomérants?|trennmittel|flavou?r enhancers?|exhausteurs? de goût|geschmacksverstärker|jelleştirici\p{L}*|gelling agents?|gélifiants?|kabartıcı\p{L}*|raising agents?|nem tutucu\p{L}*|humectants?)([^\p{L}]*?)(?=\p{L}|$)/giu;
export function prefixBareENumbers(text: string): string {
  return String(text || '').replace(ADDITIVE_CLASS_RE, (match: string, cls: string, tail: string, offset: number, full: string) => {
    // Numaradan sonraki birim ("150 g") eşleşmenin dışında kalır: kontrol için sonraki birkaç karakter eklenir.
    const after = full.slice(offset + match.length, offset + match.length + 5);
    const probe = tail + after;
    const fixed = probe.replace(
      /(?<![\d%]|\d[.,])(\d{3,4})(?![\d%]|[.,]\d)(?!\s?(g|mg|ml|kg|kcal|kj)(?!\p{L}))/giu,
      (num: string, _d: string, _u: string, at: number) => (at < tail.length && Number(num) >= 100 && Number(num) <= 1599 ? `E${num}` : num),
    );
    return cls + fixed.slice(0, fixed.length - after.length);
  });
}

// Organik ürünlerde listenin sonundaki dipnot ("oats*, sea salt. *Organic", "* = issu de l'agriculture
// biologique") bir içerik değildir; çevrildiğinde "Organik Bileşen" diye ayrı bir malzeme gibi görünüyordu.
const ORGANIC_WORD = String.raw`(?:organi[ck]\p{L}*|bio(?:logi\p{L}*)?|ökolog\p{L}*|okolog\p{L}*|ekolog\p{L}*|økolog\p{L}*|ecológ\p{L}*|ecolog\p{L}*|luomu\p{L}*)`;
const STARRED_ORGANIC_TAIL_RE = new RegExp(String.raw`[\s,;.]*\*+\s*=?\s*[^*,;]{0,60}?(?<!\p{L})${ORGANIC_WORD}[^*,;]{0,50}$`, 'iu');
const PLAIN_ORGANIC_TAIL_RE = new RegExp(String.raw`[,;.]\s*(?:certified\s+)?${ORGANIC_WORD}(?:\s+(?:ingredients?|ingrédients?|zutaten|ingredientes|ingredienti|ingrediënten|bileşen\p{L}*|bilesen\p{L}*|içerik\p{L}*|farming|agriculture|tarım\p{L}*|tarim\p{L}*))?\s*\.?\s*$`, 'iu');
export function stripOrganicFootnote(text: string): string {
  return String(text || '').replace(STARRED_ORGANIC_TAIL_RE, '').replace(PLAIN_ORGANIC_TAIL_RE, '').trim();
}

// Bilinen kelime kelime çeviri hataları: "Rohrohrzucker" → "Ham Şeker Kamışı" (bitki adı) değil "Ham Kamış Şekeri";
// "fettarmes Kakaopulver" → "Zayıf Kakao Tozu" değil "Yağı Azaltılmış Kakao Tozu"; "Kaffeezubereitung" → "Kahve Karışımı";
// Çince "大黄米" → "Büyük Sarı Pirinç" değil "Sarı Darı".
const MISTRANSLATION_FIXES: Array<[RegExp, string]> = [
  [/(?<!\p{L})ham\s+şeker\s+kamışı(?!\p{L})/giu, 'Ham Kamış Şekeri'],
  [/(?<!\p{L})zayıf\s+kakao/giu, 'Yağı Azaltılmış Kakao'],
  [/(?<!\p{L})kahve\s+hazırlığı(?!\p{L})/giu, 'Kahve Karışımı'],
  // Çince "食用" (yenilebilir / gıda tipi) "Yenilenebilir" diye çevriliyor: "Yenilenebilir Manyok Nişastası" → "Manyok Nişastası".
  // "edible glucose" → "Yenilenebilir Glukoz" de olur: içindekilerde "yenilenebilir" hiçbir zaman doğru değildir.
  [/(?<!\p{L})yenilenebilir\s+(?!(?:ambalaj|enerji|kaynak|malzeme|plastik|kağıt|kagit))/giu, ''],
  // "acid-treated starch" → "Asit Tedavi Edilmiş Nişasta": "treated" burada tedavi değil, işlemdir.
  [/(?<!\p{L})asit(?:le)?\s+tedavi\s+edilmiş/giu, 'Asitle İşlenmiş'],
  // "girasol" / "sunflower" kelime kelime "Güneşçiçeği" oluyor; Türkçe etiket terimi "Ayçiçeği".
  [/(?<!\p{L})güneş\s?çiçeği/giu, 'Ayçiçeği'],
  // Rusça "комплексная пищевая добавка" kelime kelime "Kompleks Ekleme" / "Kompleks Gıda Katkısı" oluyor: hazır karışımdır.
  [/(?<!\p{L})kompleks\s+gıda\s+katkısı(?!\p{L})/giu, 'Gıda Katkı Karışımı'],
  [/(?<!\p{L})kompleks\s+ekleme(?!\p{L})/giu, 'Karışım'],
  // Rusça etiket terimleri kelime kelime: "воздушный рис" → "Hava Pirinci", "тертое какао" → "Rendelenmiş Kakao",
  // "лимонная кислота" → "Limon Asidi", "сухая молочная сыворотка" → "Kuru Süt Whey".
  [/(?<!\p{L})hava\s+pirinci(?!\p{L})/giu, 'Patlamış Pirinç'],
  [/(?<!\p{L})rendelenmiş\s+kakao(?!\s+(?:tozu|çekirdeği))(?!\p{L})/giu, 'Kakao Kitlesi'],
  [/(?<!\p{L})limon\s+asidi(?!\p{L})/giu, 'Sitrik Asit'],
  [/(?<!\p{L})kuru\s+süt\s+whey(?!\p{L})/giu, 'Peynir Altı Suyu Tozu'],
  [/(?<!\p{L})artesian\s+su(?:yu)?(?!\p{L})/giu, 'Artezyen Suyu'],
  // "a flavouring" / "un arôme" / "ein Aroma" → "Bir Aroma": içindekiler maddesinin başındaki "bir" tanımlıktır.
  [/((?:^|[,;(\[:])\s*)bir\s+(?=\p{L})/giu, '$1'],
  [/(?<!\p{L})tedavi\s+edilmiş(?=\s+(?:nişasta|un|yağ|süt|peynir))/giu, 'İşlenmiş'],
  [/(?<!\p{L})büyük\s+sarı\s+pirinç(?!\p{L})/giu, 'Sarı Darı'],
  // "Cocoa liquor" / "licor de cacao" = kakao kitlesi (içki değil); "hydrogen carbonate" = bikarbonat (hidrojene yağ değil).
  [/(?<!\p{L})kakao\s+likör(?:ü|u)?(?!\p{L})/giu, 'Kakao Kitlesi'],
  [/(?<!\p{L})hidrojen(?:e|li)?\s+karbonat(?:ı|i)?(?!\p{L})/giu, 'Bikarbonat'],
];
function fixKnownMistranslations(text: string): string {
  return MISTRANSLATION_FIXES.reduce((out, [re, to]) => out.replace(re, to), text);
}

// Parantez içindeki katkı listesinde bir öğe E-numarasıysa yanındaki çıplak numaralar da E-numarasıdır:
// "Asitlik Düzenleyici (E500i, 451i)" → "(E500i, E451i)". OCR "451i"yi "45 Li" diye okuyabiliyor; o da düzeltilir.
function prefixSiblingENumbers(text: string): string {
  return text.replace(/\(([^()]*)\)/g, (group: string, inner: string) => {
    const items = inner.split(',');
    if (!items.some((item) => /^\s*E\s?\d{3,4}[a-z]{0,3}\s*$/i.test(item))) return group;
    const fixed = items.map((item) => {
      const repaired = item.replace(/^(\s*)(\d{2,3})\s?[Ll][iı](\s*)$/u, (_m, pre: string, digits: string, post: string) => `${pre}${digits}1i${post}`);
      return repaired.replace(/^(\s*)(\d{3,4}[a-z]{0,3})(\s*)$/i, (m, pre: string, code: string, post: string) => {
        const n = Number(code.match(/^\d+/)?.[0]);
        return n >= 100 && n <= 1599 ? `${pre}E${code}${post}` : m;
      });
    });
    return `(${fixed.join(',')})`;
  });
}

export function fixSplitDecimals(text: string): string {
  return prefixSiblingENumbers(prefixBareENumbers(fixKnownMistranslations(stripOrganicFootnote(String(text || '')))))
    // OCR/çeviri harf O'yu sıfır yerine yazabiliyor: "%O, 3" / "O,3%" → "%0, 3" / "0,3%".
    .replace(/%(\s?)[Oo](?=\s?[,.]\s?\d)/g, '%$10')
    .replace(/(?<![\p{L}\d])[Oo](?=[,.]\s?\d{1,2}\s?%)/gu, '0')
    .replace(/(%\s?\d{1,3}),\s(\d{1,2})(?!\d)/g, '$1,$2')
    .replace(/(?<![\d,])(\d{1,3}),\s(\d{1,2})\s?%/g, '$1,$2%')
    // OCR E-numarasındaki rakamları harf okuyabiliyor: "ESOO" → "E500", "E2SO" → "E250".
    .replace(/(?<![\p{L}\d])E([0-9OSI]{3})(?![\p{L}\d])/gu, (match, code: string) => {
      // En az bir gerçek rakam ya da "OO" sonu şart: "ESSO" gibi kelimeler değişmesin.
      if (!/[OSI]/.test(code) || !(/\d/.test(code) || code.endsWith('OO'))) return match;
      const digits = code.replace(/O/g, '0').replace(/S/g, '5').replace(/I/g, '1');
      const n = Number(digits);
      return n >= 100 && n <= 1599 ? `E${digits}` : match;
    });
}

// İçindekiler en çok bulunandan en aza sıralanır: ilk malzeme şeker/şurupsa ürünün
// en büyük bileşeni şekerdir. Besin değeri verisi olmadığında puan bunu hesaba katar.
const SUGAR_FIRST_RE = /^(toz\s+|kristal\s+|esmer\s+|beyaz\s+|cane\s+|brown\s+|white\s+|raw\s+|ham\s+|kamış\s+|kamis\s+){0,2}(şekeri?|sekeri?|sugar|sucre|zucker|azucar|azúcar|zucchero|acucar|açúcar|suiker|cukier|сахар|سكر|glukoz|glikoz|glucose|glucosa|fruktoz|fructose|dekstroz|dextrose|sirop\s+de\s+glucose|glukozsirup|glukoz\s+şurubu|glikoz\s+şurubu|glucose\s+syrup|sugar\s+syrup|invert\s+sugar|invert\s+şeker)\b/iu;
const LIST_HEADING_RE = /^\s*(içindekiler(\s+listesi)?|ingredients?|ingr[ée]dients?|zutaten|ingredientes|ingredienti|ingredi[ëe]nten|состав|المكونات)\s*[:\-–]\s*/iu;
export function firstIngredientIsSugar(text: unknown): boolean {
  const body = String(text ?? '').replace(/<[^>]*>/g, ' ').trim()
    .replace(/^\s*[a-z]{2}\s*:\s*/i, '')
    .replace(LIST_HEADING_RE, '');
  const first = body.split(/[,;(:]/)[0].trim().toLocaleLowerCase('tr-TR');
  if (!first || first.length > 40) return false;
  // "Şekersiz", "sugar-free" gibi ifadeler şeker değildir.
  if (/(şekersiz|sekersiz|sugar[\s-]*free|sans\s+sucre|zuckerfrei|sin\s+azúcar|senza\s+zucchero)/iu.test(first)) return false;
  return SUGAR_FIRST_RE.test(first);
}

// Open Food Facts'te bazen içindekiler yerine yalnızca alerjenler girilir ("Yumurta, Hamsi, Süt").
// Böyle bir liste katkı ve içerik değerlendirmesi için yetersizdir; kullanıcıya eksik olduğu söylenir.
const ALLERGEN_WORD_RE = /^(yumurta|egg|eggs|oeufs?|œufs?|eier?|huevos?|uova|uovo|süt|sut|milk|lait|milch|leche|latte|melk|balık|balik|fish|poisson|fisch|pescado|pesce|vis|hamsi|anchov(y|ies)|anchois|sardellen?|anchoas?|acciughe|gluten|buğday|bugday|wheat|blé|ble|weizen|trigo|frumento|tarwe|soya|soy|soja|yer fıstığı|yer fistigi|peanuts?|arachides?|erdnüsse|cacahuetes?|arachidi|fındık|findik|kuruyemiş|kuruyemis|nuts|tree nuts|fruits à coque|schalenfrüchte|frutos de cáscara|frutta a guscio|susam|sesame|sésame|sesam|sésamo|hardal|mustard|moutarde|senf|mostaza|senape|kereviz|celery|céleri|sellerie|apio|sedano|kabuklular|crustaceans?|crustacés|krebstiere|sülfit(ler)?|sulfit(ler)?|sulphites?|sulfites?|lupin|acı bakla|yumuşakçalar|molluscs?)$/iu;

export function isAllergenOnlyIngredientList(text: unknown): boolean {
  const items = String(text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/^\s*[a-z]{2}\s*:\s*/i, '')
    .replace(LIST_HEADING_RE, '')
    .split(/[,;]|\s+(?:ve|and|et|und|y|e)\s+/iu)
    .map((item) => item.replace(/[().*_\d%]+/g, ' ').trim().replace(/\s+/g, ' '))
    .filter(Boolean);
  return items.length >= 2 && items.length <= 6 && items.every((item) => ALLERGEN_WORD_RE.test(item));
}

// Aspartam (E951) ve aspartam-asesülfam tuzu (E962) fenilalanin kaynağıdır; fenilketonüri (PKU)
// hastaları için uygun değildir. AB mevzuatı (1169/2011 Ek III) etikette bu uyarıyı zorunlu tutar.
const PHENYLALANINE_SOURCE_RE = /aspart[aá]+m|(?<![\p{L}\d])e[\s-]?9(?:51|62)(?!\d)|fenilalanin|phenylalanin|ph[ée]nylalanine|fenilalanina|фенилаланин|苯丙氨酸|阿斯巴甜/iu;
const ASPARTAME_FREE_RE = /aspart[aá]+m[eo]?\s*-?\s*(free|frei|siz|sız|içermez|icermez)|(sans|sin|senza|sem|ohne|without|no)\s+aspart/iu;
export function containsPhenylalanineSource(...texts: unknown[]): boolean {
  const text = texts.map((v) => (Array.isArray(v) ? v.join(' ') : String(v ?? ''))).join(' ');
  return PHENYLALANINE_SOURCE_RE.test(text) && !ASPARTAME_FREE_RE.test(text);
}

// Open Food Facts'te liste bazen yarıda kesilmiş girilir: "…, EMÜLGATÖR (MONO-AND". Kapanmamış parantez
// ya da bağlaç / tire ile biten liste eksiktir ("vitamin E" gibi tek harfli sonlar bağlaç sayılmaz); geri kalan içerik ve katkılar değerlendirilemez.
const TRAILING_CONNECTOR_RE = /(?:[-–(\[{:,&/]|(?<!\p{L})(?:and|ve|et|und|or|veya|ile|with|of|von|mit|und\/oder))$/iu;
export function isTruncatedIngredientList(text: unknown): boolean {
  const body = String(text ?? '').replace(/<[^>]*>/g, ' ').replace(/[\s.…*_]+$/u, '').trim();
  if (body.length < 15) return false;
  const count = (re: RegExp) => (body.match(re) || []).length;
  // Kapanmamış parantez ancak liste kapanış işaretiyle bitmiyorsa yarımdır; ")))" ile biten listede
  // parantez dengesizliği etiket yazım hatasıdır (Reglero: "Emülgatör (Ayçiçeği Lesitini, …)))").
  if ((count(/\(/g) > count(/\)/g) || count(/\[/g) > count(/\]/g)) && !/[)\]]$/.test(body)) return true;
  return TRAILING_CONNECTOR_RE.test(body);
}

// Türkçe sonuçta çevrilmeden kalan parçalar: başka alfabeler (Kiril, Arap, Çin/Japon), Türkçede olmayan harfler
// (ä, ß, é, ñ, ł…) ve yabancı bağlaç/etiket kelimeleri ("May contain traces of", "Gewürz- und", "Contains:").
// Gece denetiminde ürünlerin ~%20'sinde görüldü; analiz bu parçaları bir kez daha çevirtir.
// Kiril, İbrani, Arap, Devanagari, Tay, Hangul, Japon ve Çin yazıları. Yunan harfi tek başına sayılmaz
// ("β-karoten", "α-tokoferol" Türkçede de böyle yazılır); en az iki Yunan harfi yan yana olmalı.
const GREEK_WORD_RE = /[Ͱ-Ͽἀ-῿]{2,}/u;
const FOREIGN_SCRIPT_RE = /[Ѐ-ӿ֐-׿؀-ۿऀ-ॿ฀-๿ᄀ-ᇿ가-힯぀-ヿ一-鿿]/u;
const FOREIGN_LETTER_RE = /[äßéèêëàáãåñóòõøúùíìïłśżźęąčřžőățș]/iu;
const FOREIGN_WORD_RE = /(?<![\p{L}])(and|with|from|of|contains?|may|traces|und|mit|aus|enthält|spuren|avec|sans|contient|peut|traces|con|contiene|puede|trazas|senza|contém|zawiera|содержит|y|del|los|las|della|delle|dei|des|der|die|das|och|med|cu|din|pentru|sau|oder|oraz|lub|και|salt|sugar|water|vinegar|seeds?|flour|wheat|milk|oil|acid|powder|extract|starch|flakes|flavou?rings?|additives|eau|sucre|sel|farine|huile|lait|zucchero|acqua|jarabe|manteca|aceite|harina|leche|azucar|azúcar|emulgente|humectante|tepung|terigu|minyak|nabati|gula|kedelai|susu|bawang|garam|udang|ikan|telur|kacang|penstabil|pewarna|pengawet|penguat|bumbu|rumput)(?![\p{L}])/iu;
export function findUntranslatedSnippets(text: unknown, max = 5): string[] {
  const source = String(text ?? '');
  const out: string[] = [];
  const seen = new Set<number>();
  for (const re of [FOREIGN_SCRIPT_RE, GREEK_WORD_RE, FOREIGN_LETTER_RE, FOREIGN_WORD_RE]) {
    const global = new RegExp(re.source, `${re.flags}g`);
    for (const match of source.matchAll(global)) {
      const at = match.index ?? 0;
      const bucket = Math.floor(at / 40);
      if (seen.has(bucket)) continue;
      seen.add(bucket);
      const start = Math.max(0, source.lastIndexOf(',', at) + 1);
      const endComma = source.indexOf(',', at + match[0].length);
      const end = endComma === -1 ? Math.min(source.length, at + 40) : Math.min(endComma, at + 60);
      out.push(source.slice(start, end).trim());
      if (out.length >= max) return out;
    }
  }
  return out;
}

// Kiril/Yunan kaynağın Latin harfleriyle "çevrilmesi" (transliterasyon): "zahar, nehidrogenerirani mazhini".
const TRANSLITERATION_RE = /(?<![\p{L}])\p{L}*(?:zh|kh|sh|shch|ts)\p{L}*(?![\p{L}])/giu;
/** Liste (neredeyse) hiç çevrilmeden mi döndü? Kaynak Türkçeyse hiçbir zaman true değildir. */
export function isMostlyUntranslated(translated: unknown, source: string, leftovers: string[]): boolean {
  const norm = (v: unknown) => String(v ?? '').toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]+/gu, '');
  const out = norm(translated);
  if (leftovers.length >= 4) return true;
  // Kaynak zaten Türkçeyse çevirinin kaynağa benzemesi normaldir; aşağıdaki kontroller yalnızca yabancı kaynakta.
  // Türkçe içerik listelerinde neredeyse her zaman ı, ğ veya İ bulunur; hiç yoksa ve metin uzunsa kaynak yabancıdır.
  const sourceIsForeign = /[^\u0000-\u024F\s\p{P}\p{N}]/u.test(source)
    || (source.length > 40 && !/[ğĞıİ]/u.test(source))
    || findUntranslatedSnippets(source, 20).length >= 3;
  if (!sourceIsForeign) return false;
  if (out.length > 20 && out === norm(source)) return true;
  // Çevirideki kelimelerin çoğu kaynak metinde aynen geçiyorsa liste çevrilmemiştir
  // (ör. büyük harfli İspanyolca "SEMOLA DE TRIGO, SAL YODADA …" ya da İngilizce liste olduğu gibi döndü).
  const words = (v: unknown) => String(v ?? '').toLocaleLowerCase('tr-TR').split(/[^\p{L}]+/u).filter((w) => w.length >= 4);
  const sourceWords = new Set(words(source));
  const outWords = words(translated);
  if (outWords.length >= 8 && outWords.filter((w) => sourceWords.has(w)).length / outWords.length >= 0.6) return true;
  const translitCount = String(translated ?? '').match(TRANSLITERATION_RE)?.length || 0;
  return /[\u0400-\u04FF]/u.test(source) && translitCount >= 3;
}
