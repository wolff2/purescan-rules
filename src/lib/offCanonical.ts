// Open Food Facts, içerik listesini 40+ dilde ayrıştırıp dilden bağımsız
// taksonomi kodlarına çevirir: "Fruktoz-Glukoz Şurubu", "sirop de glucose-fructose"
// ve "Glukose-Fruktose-Sirup" hepsi `en:glucose-fructose-syrup` olur; katkılar
// `additives_tags` içinde `en:e338` gibi E-kodlarıyla gelir.
// Bu yardımcı, bu kodları İngilizce düz metne çevirir; katkı tespiti etiketin
// dilinden ve yazılışından bağımsız olarak bu metin üzerinden de yapılır.

type OffLike = Record<string, unknown> | null | undefined;

function englishTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((tag): tag is string => typeof tag === 'string' && tag.startsWith('en:'))
    .map((tag) => tag.slice(3).replace(/-/g, ' ').trim())
    .filter((tag) => tag.length > 0 && tag.length <= 80);
}

/** OFF ürün nesnesindeki içerik ve katkı kodlarını virgülle ayrılmış İngilizce metne çevirir. */
export function offCanonicalText(product: OffLike): string {
  if (!product) return '';
  const parts = new Set<string>([
    ...englishTags(product.ingredients_tags),
    ...englishTags(product.additives_tags),
    ...englishTags(product.additives_original_tags),
  ]);
  return Array.from(parts).slice(0, 300).join(', ');
}

/** Ürün nesnesinden tespit için kullanılacak ek (dilden bağımsız) metin. */
export function canonicalIngredientText(product: OffLike): string {
  if (!product) return '';
  const fromAi = typeof product.ingredients_en === 'string' ? product.ingredients_en.slice(0, 5000) : '';
  return [offCanonicalText(product), fromAi].filter(Boolean).join('\n');
}

/**
 * OFF ürün adı: uygulama dilindeki ad → genel ad → İngilizce ad → herhangi bir
 * dildeki ad → genel tanım. Birçok ürünün adı yalnızca yerel dilde girilmiş
 * (ör. yalnızca product_name_tr); bulunamazsa marka adı kullanılır. Hiçbiri
 * yoksa boş döner (çağıran "Unknown Product" gösterir).
 */
/** OFF adları bazen çift kodlanmış gelir ("Lay&amp;#039;s", "Lindt&amp;Sprüngli"): en fazla üç geçişte çözülür. */
export function decodeHtmlEntities(value: string): string {
  let text = String(value || '');
  for (let pass = 0; pass < 3 && /&(?:amp|lt|gt|quot|apos|nbsp|#x?[0-9a-f]+);/i.test(text); pass += 1) {
    text = text
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(Number(dec)))
      .replace(/&nbsp;/gi, ' ').replace(/&quot;/gi, '"').replace(/&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
      .replace(/&amp;/gi, '&');
  }
  return text;
}

export function offProductName(product: OffLike, language?: string): string {
  if (!product) return '';
  const pick = (key: string): string => {
    const value = product[key];
    return typeof value === 'string' ? decodeHtmlEntities(value).trim() : '';
  };
  const lang = /^[a-z]{2}$/.test(String(language || '')) ? String(language) : '';
  const ordered = [
    lang ? `product_name_${lang}` : '', 'product_name', 'product_name_en',
    ...Object.keys(product).filter((key) => /^product_name_[a-z]{2}$/.test(key)),
    lang ? `generic_name_${lang}` : '', 'generic_name', 'generic_name_en',
  ].filter(Boolean);
  const names = ordered.map(pick).filter(Boolean);
  const brand = pick('brands').split(',')[0]?.trim() || '';
  // Latin alfabeli bir uygulama dilinde (tr, en, fr…) Arapça/Kiril/Çince ad yerine
  // Latin harfli bir ad (yoksa marka) tercih edilir: "شيزلي" yerine "Cheeslé".
  const latinUi = !['ar', 'ru', 'zh', 'fa', 'he', 'uk', 'el', 'ja', 'ko'].includes(lang);
  const isLatin = (value: string) => /[A-Za-zÀ-ɏ]/.test(value) && !/[\u0370-\u03ff\u0400-\u04ff\u0590-\u06ff\u3040-\u9fff\uac00-\ud7af]/.test(value);
  // Ad markayı içermiyorsa marka başa eklenir (aynı alfabedeyse): "Original" → "Weetabix Original".
  const fold = (value: string) => value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const withBrand = (name: string) => (
    brand && !fold(name).includes(fold(brand)) && isLatin(brand) === isLatin(name) ? `${brand} ${name}` : name
  ).slice(0, 200);
  if (latinUi) {
    const latinName = names.find(isLatin);
    if (latinName) return withBrand(latinName);
    if (brand && isLatin(brand)) return brand.slice(0, 200);
  }
  return names[0] ? withBrand(names[0]) : brand.slice(0, 200);
}

/**
 * Ürün görseli için sırayla denenecek adresler. Bazı ürünlerde küçük görsel (".200.jpg") oluşmamış ya da ana
 * dilde ön görsel yok; tek adrese bağlı kalınca görsel hiç görünmüyordu. Sonuç sayfası yüklenemeyen adreste
 * bir sonrakine geçer.
 */
export function offImageCandidates(offProduct: unknown, current?: unknown): string[] {
  const p = (offProduct && typeof offProduct === 'object' ? offProduct : {}) as Record<string, unknown>;
  const front = (p.selected_images as { front?: { small?: Record<string, unknown>; display?: Record<string, unknown> } } | undefined)?.front;
  const urls = [
    p.image_front_small_url, p.image_small_url, current, p.image_front_url, p.image_url,
    ...Object.values(front?.small || {}), ...Object.values(front?.display || {}),
  ];
  return Array.from(new Set(urls.filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u))));
}
