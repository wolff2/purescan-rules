// Sunucu tarafı alerjen güvenlik ağının anahtar kelime taraması (api/groq).
// İstisnalar (allergyMatch NON_ALLERGEN_PHRASES) önce silinir, anahtar kelime bir
// kelimenin başında aranır; böylece "Maltitol", "Mısır Unu", "Hindistancevizi",
// "kakao yağı" gibi ifadeler alerjen sanılmaz.
import { isAllergenContradictedByText, normalizeAllergyText, splitTraceText, stripGlutenFreeQualifiedFlour, stripMayonnaiseFlavour, stripNonAllergenPhrases, stripNonSoyLecithin, textContainsAllergy } from '@/lib/allergyMatch';

export const ALLERGEN_KEYWORD_MAP: Record<string, string[]> = {
  // Macarca (aksansız): búza, árpa, rozs, zab, tönköly; tej, tojás, szója, földimogyoró, mogyoró (fındık), dió (ceviz), hal, rákfélék, szezám, mustár, zeller.
  // Danca / Norveççe / İsveççe / Fince (aksan ve ø/æ normalize edilerek aranır): hvede, hvete, vete, havre, rug, byg, vehnä, ohra, ruis, kaura.
  // Lehçe / Çekçe / Slovakça ve yulaf (aveia, hafer): orijinal etiket taramasında yapay zekânın atladığı alerjenleri yakalar.
  gluten: ["aveia", "hafer", "pszen", "zyto", "jeczmien", "owies", "orkisz", "psenic", "zito", "jecmen", "oves", "spalda", "lepek", "hvede", "hvete", "vete", "havre", "rug", "bygg", "byg", "dinkel", "vehn", "ohra", "ruis", "kaura", "gluteeni", "buza", "arpa", "rozs", "zab", "zabpehely", "zabliszt", "tonkoly", "gluten", "terigu", "gandum", "wheat", "buğday", "rye", "çavdar", "barley", "arpa", "oats", "yulaf", "spelt", "malt", "flour", "un ", "unu", "bran", "kepek", "triticale", "semolina", "irmik"],
  dairy: ["mleko", "mleka", "mleczn", "serwatk", "smietan", "masło", "ser", "mlieko", "mliecn", "syrovatk", "smetan", "maslo", "syr", "tvaroh", "maelk", "melk", "mjolk", "fløde", "flote", "gradde", "smør", "smör", "ost", "yoghurt", "vassle", "kasein", "laktose", "romme", "maito", "kerma", "heraproteiini", "herajauhe", "juusto", "jogurtti", "laktoosi", "kaseiini", "hera", "tej", "tejet", "tejbol", "tejpor", "tejszin", "tejsavo", "tejfol", "tejfeherje", "joghurt", "sajt", "vaj", "vajat", "milk", "susu", "süt", "dairy", "whey", "peyniraltı", "lactose", "laktoz", "casein", "kazein", "butter", "tereyağ", "cream", "krema", "cheese", "peynir", "yogurt", "yoğurt", "buttermilk", "ghee"],
  eggs: ["vajcia", "jaja", "jajka", "jajko", "jaje", "vejce", "vajec", "vajce", "aeg", "agg", "kananmuna", "munajauhe", "munankelt", "munanvalk", "tojas", "egg", "heleggmasse", "eggmasse", "eggeplomme", "eggehvite", "eggepulver", "telur", "yumurta", "albumen", "ovalbumin", "mayonnaise", "mayonez"],
  // Tek başına "fıstık" yer fıstığı da Antep fıstığı da olabilir: ikisine de eklenir.
  peanuts: ["kikiriki", "orzeszki ziemn", "orzeszek ziemn", "orzechy ziemn", "arasid", "podzemnic", "jordnød", "jordnöt", "peanøtt", "maapähkin", "foldimogyoro", "peanut", "yer fıstığı", "yerfıstığı", "arachis", "fıstık"],
  tree_nuts: ["jezgrast", "orah", "orasi", "ljesnjak", "lesnik", "avela", "nozes", "amendoa", "migdal", "orzech laskow", "orzechy laskow", "orzech wloski", "orzechy wloski", "nerkowc", "pistacj", "mandl", "liskov", "lieskov", "orechy", "orech", "pistaci", "nødder", "nötter", "nøtter", "mandel", "hasselnød", "hasselnöt", "hasselnøtt", "valnød", "valnöt", "valnøtt", "pähkinä", "manteli", "hasselpähkin", "saksanpähkin", "pistaasi", "mogyoro", "dio", "diot", "diofelek", "mandula", "kesudio", "pisztacia", "makadamia", "fıstık", "almond", "badem", "cashew", "kaju", "hazelnut", "fındık", "walnut", "ceviz", "pistachio", "antep fıstığı", "macadamia", "brazil nut", "pine nut", "çam fıstığı", "pecan", "sert kabuklu yemiş", "kabuklu yemiş"],
  soy: ["sojov", "soju", "sojou", "sojow", "soja", "soija", "szoja", "soy", "kedelai", "soya", "soybean", "lecithin", "lesitin"],
  fish: ["ryba", "ryby", "rybn", "rybi", "fisk", "kalaa", "kalan", "kalajauho", "kalaöljy", "halat", "halak", "halakat", "fish", "balık", "balik", "anchovy", "hamsi", "tuna", "ton", "salmon", "somon", "morina", "havyar", "uskumru", "sardalya", "levrek", "alabalık", "cod", "roe", "mackerel", "sardine", "cabillaud", "morue", "saumon", "anchois", "poisson", "tonno", "atún", "bacalao", "merluza", "bonito", "katsuobushi"],
  shellfish: ["skorupiak", "krewetk", "korys", "krevet", "korovc", "skaldyr", "skalddjur", "krebsdyr", "rejer", "räkor", "reker", "äyriäis", "katkarap", "rakfele", "garnelarak", "shellfish", "shrimp", "karides", "crab", "yengeç", "yengec", "lobster", "midye", "mussel", "oyster", "clam"],
  sesame: ["sezam", "sesam", "seesami", "szezam", "sesame", "susam", "tahini", "tahin"],
  mustard: ["gorczyc", "musztard", "horcic", "sennep", "senap", "sinappi", "mustar", "mustard", "hardal"],
  celery: ["seler", "celer", "selleri", "zeller", "celery", "kereviz", "telina"],
  lupin: ["csillagfurt", "lupin", "lupen", "acı bakla"],
  sulfites: ["dwutlenek siarki", "siarczyn", "oxid siricit", "svovldioxid", "svoveldioksid", "svaveldioxid", "sulfitt", "sulfiitti", "rikkidioksidi", "szulfit", "kendioxid", "ken dioxid", "sulfite", "sülfit", "sulphite", "e220", "e221", "e222", "e223", "e224", "e225", "e226", "e227", "e228"],
};

/**
 * Orijinal (çevrilmemiş) etiketin ana kısmında bulunan alerjenler. Çevirinin tarama metni olarak yetmediği durumlar:
 * yapay zekâ "İÇERİR: BUĞDAY, SOYA VE SÜT" cümlesini çevirmeyip atlayabiliyor (Club Social, Brezilya). Eşleştirme,
 * istemcinin alerji eşleştirmesiyle aynı çok dilli motorla yapılır; "içerebilir" kısmı hariçtir, kaynakta
 * (ayçiçek lesitini gibi) çürütülen alerjen sayılmaz.
 */
export function allergensInSourceText(sourceText: string): Set<string> {
  const found = new Set<string>();
  const source = String(sourceText || '').trim();
  if (!source) return found;
  // "Gluten içermez", "contains no milk" gibi olumsuzlama ifadeleri alerjen sayılmaz.
  const main = stripFreeFromClaims(normalizeAllergyText(splitTraceText(source).main));
  for (const id of Object.keys(ALLERGEN_KEYWORD_MAP)) {
    if ((textContainsAllergy(id, main) || scanAllergenKeywords(main).has(id)) && !isAllergenContradictedByText(id, source)) found.add(id);
  }
  return found;
}

// "Süt içermez", "Gluten içermeyen", "contains no milk", "free from egg": alerjenin OLMADIĞINI söyleyen ifadeler alerjen sayılmaz.
// (Laktoz/süt "free" ürünleri sütten yapılır: "lactose free" ve "sem lactose" bilerek kapsam dışı.)
const FREE_FROM_RES: RegExp[] = [
  /(?:[a-z]+ ){0,3}(?:icermez|icermeyen|icermiyor)\b/g,
  /\b(?:contains? no|does not contain|free (?:from|of)|made without)\s+[a-z]+(?:\s+(?:or|and|nor)\s+[a-z]+){0,3}/g,
  /\b(?:gluten|dairy|egg|soy|nut|peanut|wheat)s?[ -]free\b/g,
  // "Glutenfri havre" (da/no/sv), "glutenfrei", "gluteeniton", "glutenvrij", "sans gluten", "sin gluten", "senza glutine", "sem gluten", "bez glutenu", "glutenmentes"
  /\b(?:glutenfri\w*|glutenfrei\w*|gluteeniton\w*|glutenvrij\w*|glutenmentes\w*|sans gluten|sin gluten|senza glutine|sem gluten|bez glutenu|bez lepku|bez glutena|fara gluten)\b/g,
];
export function stripFreeFromClaims(normalized: string): string {
  return FREE_FROM_RES.reduce((acc, re) => acc.replace(re, ' '), normalized);
}

// "Gluten free oats", "Glutenfri havre", "oats (gluten free)": gluten içermediği etiketle belirtilmiş yulaf gluten sayılmaz.
const OATS_WORD = '(?:oats?|oatmeal|rolled oats|havre\\w*|haver\\w*|hafer\\w*|kaura\\w*|avena|avoine|aveia|owies|owsian\\w*|zab\\w*|ovs|yulaf\\w*)';
const GF_WORD = '(?:gluten[ -]?free|glutenfri\\w*|glutenfrei\\w*|gluteeniton\\w*|glutenvrij\\w*|glutenmentes\\w*|sans gluten|sin gluten|senza glutine|sem gluten|bez glutenu)';
const GF_OATS_RES = [
  new RegExp(`\\b${GF_WORD}[\\s,-]{0,3}(?:[a-z]+ ){0,2}${OATS_WORD}\\b`, 'g'),
  new RegExp(`\\b${OATS_WORD}\\s*[(\\[]?\\s*${GF_WORD}\\s*[)\\]]?`, 'g'),
];
export function stripGlutenFreeOats(normalized: string): string {
  return GF_OATS_RES.reduce((acc, re) => acc.replace(re, ' '), normalized);
}

export function scanAllergenKeywords(text: string): Set<string> {
  const found = new Set<string>();
  const normalized = stripFreeFromClaims(normalizeAllergyText(text));
  const glutenNormalized = stripFreeFromClaims(stripGlutenFreeOats(normalizeAllergyText(stripGlutenFreeQualifiedFlour(text))));
  for (const [category, keywords] of Object.entries(ALLERGEN_KEYWORD_MAP)) {
    // İstisnalar önce silinir ("Maltitol", "Mısır Unu", "Hindistancevizi", "kakao yağı");
    // soya için ayrıca soya dışı lesitinler. Anahtar kelime bir kelimenin başında aranır.
    let haystack = stripNonAllergenPhrases(category, category === 'gluten' ? glutenNormalized : normalized);
    if (category === 'soy') haystack = stripNonSoyLecithin(haystack);
    if (category === 'tree_nuts') haystack = haystack.replace(/hindistan ?ceviz[a-z]*(?: ceviz[a-z]*)?/g, ' ');
    if (category === 'eggs') haystack = stripMayonnaiseFlavour(haystack);
    const hit = keywords.some((keyword) => {
      const needle = normalizeAllergyText(keyword);
      if (!needle) return false;
      const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Kısa anahtarlar ("un", "ton", "soy", "egg") tam kelime olmalı: "unsweetened", "tonik" eşleşmesin.
      // "bran" (kepek) de: "brand", "branca" (Portekizce beyaz) eşleşmesin.
      // "hera" (Fince peyniraltı suyu) da tam kelime: Danca besin tablosundaki "heraf" (= "bunun") süt sanılmasın.
      const tail = needle.length <= 3 || needle === 'bran' || needle === 'hera' ? 's?([^a-z0-9]|$)' : '';
      return new RegExp(`(^|[^a-z0-9])${escaped}${tail}`).test(haystack);
    });
    if (hit) found.add(category);
  }
  return found;
}
