// Tanınmayan E-kodu tespiti (saf fonksiyon; Supabase'e bağlı değil).
// Uygulama (unknownAdditives.ts) ve toplu ürün denetimi (scripts/audit-products.mjs) kullanır.

import { knownConcernECodes } from '@/lib/harmfulKeywords';

// Düzenleyici değerlendirmelerinde onaylı düzeylerde endişe bulunmayan, yaygın
// katkılar (renk, asit, antioksidan, kıvam, emülgatör, kabartıcı, gaz vb.).
const LOW_CONCERN_CODES = new Set([
  'e100', 'e101', 'e140', 'e141', 'e150a', 'e150b', 'e160a', 'e160c', 'e162', 'e163', 'e170', 'e172',
  'e260', 'e261', 'e262', 'e263', 'e270', 'e290', 'e296', 'e297',
  'e300', 'e301', 'e302', 'e304', 'e306', 'e307', 'e308', 'e309', 'e322', 'e325', 'e326', 'e327',
  'e330', 'e331', 'e332', 'e333', 'e334', 'e335', 'e336', 'e337', 'e350', 'e351', 'e352', 'e392',
  'e400', 'e401', 'e402', 'e403', 'e404', 'e406', 'e410', 'e412', 'e414', 'e415', 'e416', 'e417', 'e418',
  'e420', 'e421', 'e422', 'e440', 'e460', 'e461', 'e463', 'e464', 'e465', 'e471', 'e472a', 'e472b',
  'e472c', 'e472d', 'e472e', 'e472f', 'e473', 'e475', 'e476', 'e477', 'e481', 'e482', 'e491',
  'e500', 'e501', 'e503', 'e504', 'e508', 'e509', 'e516', 'e524', 'e570', 'e575', 'e577', 'e578',
  'e901', 'e902', 'e903', 'e904', 'e938', 'e939', 'e941', 'e942', 'e948', 'e949',
  // Denetimde sık görülen, düzenleyici değerlendirmelerde onaylı düzeyde endişe bulunmayanlar:
  // annatto, ribonükleotitler, polioller, sorbatlar, silika, polidekstroz vb.
  'e150', 'e160', 'e160b', 'e200', 'e202', 'e203', 'e210', 'e211', 'e442', 'e444', 'e445', 'e551',
  'e627', 'e631', 'e635', 'e900', 'e953', 'e965', 'e966', 'e967', 'e968', 'e1103', 'e1200', 'e142',
  // Eritorbatlar (antioksidan), glukonatlar, karmin (renk; vegan/helal bulgusu ayrıca işlenir).
  'e315', 'e316', 'e574', 'e576', 'e120',
  // Product audit #8: natamisin (yüzey koruyucu), kalsiyum propiyonat, sorbitan tristearat, amonyum sülfat, neohesperidin DC, jelatin (E428 yanlış kodu).
  'e235', 'e282', 'e428', 'e492', 'e517', 'e959',
  'e1100', 'e1400', 'e1404', 'e1410', 'e1412', 'e1413', 'e1414', 'e1420', 'e1422', 'e1440', 'e1442', 'e1450',
]);

export function normalizeCode(raw: string): string | null {
  const m = String(raw || '').toLowerCase().replace(/[\s-]/g, '').match(/^e(\d{3,4})([a-z]?)/);
  if (!m) return null;
  // 4 haneli E-kodları yalnızca 1 ile başlar: "E4511" = "E451i" (OCR'da i → 1).
  const digits = m[1].length === 4 && m[1][0] !== '1' ? m[1].slice(0, 3) : m[1];
  return `e${digits}${m[2]}`;
}

function isCovered(code: string, known: Set<string>): boolean {
  const base = code.replace(/[a-z]$/, '');
  return known.has(code) || known.has(base) || LOW_CONCERN_CODES.has(code) || LOW_CONCERN_CODES.has(base);
}

/** Etiket metni ve OFF katkı kodlarından tanınmayan E-kodlarını döner (en fazla 10). */
export function findUnknownECodes(ingredientsText: string, additivesTags?: unknown): string[] {
  const found = new Set<string>();
  const text = String(ingredientsText || '');
  for (const m of text.matchAll(/(?:^|[^a-z0-9])e\s?-?\s?(\d{3,4}[a-z]?)(?![a-z0-9])/gi)) {
    const code = normalizeCode(`e${m[1]}`);
    if (code) found.add(code);
  }
  if (Array.isArray(additivesTags)) {
    for (const tag of additivesTags) {
      const code = normalizeCode(String(tag || '').replace(/^en:/, ''));
      if (code) found.add(code);
    }
  }
  const known = knownConcernECodes();
  return Array.from(found).filter((code) => !isCovered(code, known)).slice(0, 10);
}
