// Helal değerlendirmesinde sirke istisnası. Şarap sirkesi ve diğer sirkeler, alkol
// sirkeye dönüştüğü (istihale) için Diyanet dahil helal otoritelerinin çoğunluğunca
// helal kabul edilir. "Şarap Sirkesi" içindeki "şarap" kelimesi alkol sayılmasın diye
// sirke ifadeleri anahtar kelime aramasından önce nötr "vinegar" ile değiştirilir.
// (Koşer değerlendirmesinde şarap sirkesi koşer şarap gerektirir; orada kullanılmaz.)

const VINEGAR_PHRASES: RegExp[] = [
  /((kırmızı|kirmizi|beyaz|red|white)\s+)?(şarap|sarap|üzüm|uzum|wine|wein|wijn|vino|balsamik|balsamic|elma|apple|malt|cider|bira|beer)\s*(sirkesi|sirke|vinegar|essig|azijn)/giu,
  /(vinaigre|aceto|vinagre)(\s+balsamico)?(\s+(de|di|du))?\s+(vin|vino|xérès|xeres|jerez|cidre|sidra|mele|manzana)\b/giu,
  /(rot|weiß|weiss)?weinessig|wijnazijn|aceto\s+balsamico/giu,
  // Alkol / damıtılmış sirke ("spirit vinegar", "Alkol Sirke", "Branntweinessig", "vinaigre d'alcool"):
  // damıtılmış alkolden yapılan sirkedir; diğer sirkeler gibi alkol sayılmaz.
  /(alkollü|alkollu|alkol|alcohol|spirit|distilled|damıtılmış|damitilmis|white|beyaz|grain|tahıl|tahil)\s*-?\s*(sirkesi|sirke|vinegar)/giu,
  /branntweinessig|tafelessig|brandewijnazijn|vinaigre\s+d['’]?\s*alcool|vinagre\s+de\s+alcohol|aceto\s+di\s+alcoo?l|sirke\s*\((alkol|alcohol|spirit)[^)]*\)/giu,
  // Rusça, Lehçe, Portekizce, İtalyanca sirkeler ("спиртовой уксус", "ocet spirytusowy", "vinagre de vinho", "aceto di vino")
  /(спиртов\p{L}*|винн\p{L}*|виноградн\p{L}*|яблочн\p{L}*)\s+уксус\p{L}*|уксус\p{L}*\s+(спиртов\p{L}*|винн\p{L}*)/giu,
  /ocet\s+(spirytusowy|winny|jabłkowy)/giu,
  /vinagre\s+de\s+(vinho|álcool|alcool)|aceto\s+di\s+(vino|mele)/giu,
  // Rumence "oțet din alcool / de vin", Yunanca "ξύδι από κρασί"
  // Etiket verisinde sözcükler tireyle birleşik gelebilir: "oţet-din-vin" (Tomi Ketchup).
  /o[țţt]et[\s-]+(din|de)[\s-]+(alcool|vin|mere)/giu,
  // Macarca "borecet" (şarap sirkesi), "alkoholecet"; Çekçe/Slovakça "vinný ocet", "ocot"; Hırvatça "vinski ocat"; İskandinav "vineddike"
  /(bor|alkohol|szesz|alma)ecet\p{L}*|vinn[ýy]\s+oc[eo]t\p{L}*|vinski\s+ocat\p{L}*|(vin|sprit|alkohol)\s*(ed+ike|ättika|vinaigre)/giu,
  /ξ[ύυ]δι\s+(από\s+|απο\s+)?(κρασ[ίι]|οινόπνευμα|οινοπνευμα)/giu,
];

// Bira mayası (İtalyanca "lievito di birra" = sıradan ekmek mayası) içki değildir: maya Saccharomyces
// cerevisiae'dir, ürüne alkol katmaz. "birra / bière / bira" kelimesi kesin haram üretmesin.
const BREWERS_YEAST_RE = /(?<![\p{L}])(bira\s+maya\p{L}*|brewer['’]?s\s+yeast|beer\s+yeast|yeast\s+(?:of|from)\s+beer|levure\s+de\s+bi[èe]re|bierhefe|lievito\s+(naturale\s+)?di\s+birra|levadura\s+de\s+cerveza|levedura\s+de\s+cerveja|biergist|dro[żz]d[żz]e\s+piwne|пивные\s+др[оа]жж\p{L}*|drojdie\s+de\s+bere|μαγιά\s+μπύρας|맥주\s*효모|ビール酵母)/giu;

// "Cocoa liquor" / "licor de cacao" / "kakao likörü" kakao kitlesidir (öğütülmüş kakao çekirdeği), içki değil.
// (Fransızca "liqueur de cacao" gerçek bir likör olabildiği için burada yok.)
const COCOA_LIQUOR_RE = /(?<![\p{L}])((cocoa|cacao|chocolate|kakao)\s+liquor|licor\s+de\s+(cacao|cacau|chocolate)|liquor\s+de\s+cacau|(kakao|çikolata|cikolata)\s+lik[öo]r\p{L}*)/giu;
/** "Cocoa liquor" / "çikolata likörü" (kakao kitlesi) mi? Helal kaygısı değildir. */
export const isCocoaLiquor = (text: string): boolean => new RegExp(COCOA_LIQUOR_RE.source, 'iu').test(text);

// "Rum & Raisin", "rum flavour", "(Rum, Raisin, Vanilla) Flavouring Substances": alkol adı bir TAT adıdır, içkinin kendisi değil
// (Cadbury Temptations Rum & Raisin kesin haram sayılıyordu). Gerçek içki ("rum", "dark rum 2%") ve "extract/essence" bu kapsamda değildir.
const ALCOHOL_WORD = 'rum|wine|beer|whisk(?:e)?y|brandy|cognac|vodka|liqueur|sherry|champagne';
const ALCOHOL_FLAVOUR_PHRASES: RegExp[] = [
  new RegExp(`\\b(?:${ALCOHOL_WORD})\\s*(?:&|\\+|and|-)\\s*raisins?\\b`, 'giu'),
  new RegExp(`\\b(?:${ALCOHOL_WORD})[\\s-]+(?:flavou?r(?:ed|ing|ings)?|flavou?rs|aroma(?:s|tised|tized)?|arome)\\b`, 'giu'),
];
const FLAVOUR_PAREN_RE = /\(([^()]*)\)(\s*(?:natural\s+|artificial\s+|nature[\s-]identical\s+|and\s+)*flavou?r(?:ing)?s?(?:\s+substances?)?)/giu;
export function neutraliseAlcoholFlavour(text: string): string {
  const alcoholWord = new RegExp(`\\b(?:${ALCOHOL_WORD})\\b`, 'giu');
  const withParens = String(text || '').replace(FLAVOUR_PAREN_RE, (_m, inner: string, tail: string) => `(${inner.replace(alcoholWord, ' ')})${tail}`);
  return ALCOHOL_FLAVOUR_PHRASES.reduce((acc, re) => acc.replace(re, ' flavour '), withParens);
}

export function neutraliseVinegarForHalal(text: string): string {
  return VINEGAR_PHRASES.reduce((acc, re) => acc.replace(re, ' vinegar '), neutraliseAlcoholFlavour(String(text || '')))
    .replace(BREWERS_YEAST_RE, ' yeast ')
    .replace(COCOA_LIQUOR_RE, ' cocoa mass ');
}

// "Dana jambon", "hindi salam", "jambon de dinde", "turkey ham": jambon/salam/sosis gibi
// adlar domuz demek değildir; önündeki/arkasındaki hayvan adı domuz dışıysa bu ifade nötr
// "meat" yapılır. Böylece "jambon" anahtar kelimesi "kesin haram" üretmez; helal kesim
// belirsizliği (sertifika yoksa "şüpheli") yapay zekâ kontrolünde değerlendirilir.
const NON_PORK_ANIMAL = '(dana|s[ıi][gğ][ıi]r|beef|boeuf|bœuf|rind|rinder|manzo|ternera|vaca|res|hindi|turkey|dinde|pute|puten|tacchino|pavo|tavuk|pili[cç]|chicken|poulet|huhn|hähnchen|haehnchen|pollo|kuzu|lamb|agneau|lamm|agnello|cordero|ke[cç]i|goat|ch[eè]vre|halal|helal)';
const CURED_MEAT = '(jambon|jamb[oó]n|ham|salam|salami|sosis|sausage|saucisse|saucisson|wurst|salsiccia|salchicha|past[ıi]rma|sucuk|schinken|prosciutto|mortadella|pepperoni|chorizo|bacon|f[uü]me|smoked)';
const NON_PORK_MEAT_PHRASES: RegExp[] = [
  new RegExp(`(?<![\\p{L}])${NON_PORK_ANIMAL}(\\s+eti)?\\s*-?\\s*${CURED_MEAT}(?![\\p{L}])`, 'giu'),
  new RegExp(`(?<![\\p{L}])${CURED_MEAT}\\s*(\\(|de\\s+|di\\s+|d'|von\\s+|vom\\s+|aus\\s+)?\\s*${NON_PORK_ANIMAL}(?![\\p{L}])`, 'giu'),
];

// "Jambon aromalı", "bacon flavour", "saborizante sabor jamón", "arôme jambon": domuz kelimesi bir TAT adıdır, etin kendisi
// değil (Lay's Jamón Serrano cipsi kesin haram çıkıyordu). Aromanın kaynağı etikette yazmadığı için bu "kesin" değil
// "şüpheli"dir; karar yapay zekâ kontrolüne kalır. İçindekilerde etin kendisi de geçiyorsa ("pork", "jamón, sal") o eşleşme kalır.
const PORK_TASTE_WORD = '(?:bacon|bekon|ham|jam[oó]n|jambon|prosciutto|schinken|speck|pancetta|tocino|pork|domuz|porc|cerdo|schweine?\\p{L}*|maiale|suino)(?:\\s+(?:serrano|ib[eé]rico|cotto|crudo|fum[eé]|ahumado))?';
const TASTE_WORD = '(?:flavou?r\\p{L}*|arom\\p{L}*|ar[oô]me\\p{L}*|sabor\\p{L}*|saveur\\p{L}*|go[uû]t|gusto|geschmack\\p{L}*|smak\\p{L}*|[çc]e[şs]ni\\p{L}*|tad[ıi]nda|taste)';
const TASTE_FILLER = '(?:de|del|di|du|d\'|of|con|a|à|au|al|mit|z|o|sabor|tipo|type|style|id[eé]ntic[oa]|identical|identique|natural|naturel|naturale|artificial|artificiel|nature)';
const PORK_TASTE_PHRASES: RegExp[] = [
  // "bacon flavour", "jambon aromalı", "jamon serrano aromalı hazırlık", "Schinkengeschmack"
  new RegExp(`(?<![\\p{L}])${PORK_TASTE_WORD}(?:[\\s-]+[\\p{L}]+){0,1}?[\\s-]*${TASTE_WORD}`, 'giu'),
  // "saborizante sabor jamón serrano", "arôme de jambon", "aromatizante idéntico al natural (jamón serrano)", "o smaku bekonu"
  new RegExp(`${TASTE_WORD}(?:[\\s,]+${TASTE_FILLER})*\\s*[(:]?\\s*${PORK_TASTE_WORD}(?![\\p{L}])\\)?`, 'giu'),
];
const PORK_TASTE_NAME_RE = new RegExp(`(?<![\\p{L}])${PORK_TASTE_WORD}(?![\\p{L}])`, 'giu');

/** Tat adı olarak geçen domuz kelimelerini nötrler; `found`, metinde böyle bir tat ifadesi bulunup bulunmadığını söyler. */
export function neutralisePorkTastePhrases(text: string): { text: string; found: boolean } {
  let found = false;
  const out = PORK_TASTE_PHRASES.reduce((acc, re) => acc.replace(re, () => { found = true; return ' flavour '; }), String(text || ''));
  return { text: out, found };
}

/** Etikette tat adı olarak geçen domuz ifadeleri ("saborizante sabor jamón serrano"); kesin ihlal yoksa "şüpheli" gerekçesidir. */
export function findPorkTasteMentions(ingredientsText: string): string[] {
  const found: string[] = [];
  for (const re of PORK_TASTE_PHRASES) {
    for (const m of String(ingredientsText || '').matchAll(re)) {
      const phrase = m[0].replace(/\s+/g, ' ').trim();
      if (phrase && !found.some((f) => f.toLowerCase() === phrase.toLowerCase())) found.push(phrase);
    }
  }
  return found.slice(0, 3);
}

export function neutraliseNonPorkMeatForHalal(text: string): string {
  return NON_PORK_MEAT_PHRASES.reduce((acc, re) => acc.replace(re, ' meat '), String(text || ''));
}

// Domuz kelimesine benzeyen ama domuz OLMAYAN ifadeler (helal ve koşer anahtar kelime aramasından önce):
// Türkçe "ham" = çiğ/işlenmemiş ("Ham Kakao", "ham badem", "ham bal"); İspanyolca "manteca" =
// tereyağı/katı yağ ("manteca de cacao" kakao yağıdır, domuz yağı değil).
const NOT_PORK_PHRASES: RegExp[] = [
  /(?<![\p{L}])ham\s+(kakao|badem|f[ıi]nd[ıi]k|f[ıi]st[ıi]k|kaju|ceviz|bal|[şs]eker|yulaf|s[üu]t|pirin[cç]|kabak|ay[çc][ıi][çc]e[kğ]|susam|tah[ıi]l|madde|meyve|sebze|bu[gğ]day|zeytin|ya[gğ]|kahve|keten|chia|kinoa|maya|vanilya|hindistan|kam[ıi][şs]|[çc]ikolata|kuru|hurma|incir|kay[ıi]s[ıi]|nohut|mercimek|fasulye|m[ıi]s[ıi]r|krema|tereya[gğ]|pamuk|[şs]urup|pekmez|sirke|tuz|un(?!\p{L}))\p{L}*/giu,
  /(?<![\p{L}])manteca\s+(de\s+)?(cacao|karit[eé]|cacahuete|man[ií]|vegetal|de\s+karit[eé])/giu,
  // Türkçede "ham" + ad hep "çiğ / işlenmemiş"tir ("ham petrol", "ham süt", "ham kakao"): İngilizce "ham" (jambon) ise
  // listede tek başına ya da "ham and …", "ham hock", "cooked ham" gibi geçer. İngilizce devam kelimeleri hariç tutulur.
  /(?<![\p{L}])ham\s+(?!(?:steaks?|hocks?|slices?|chunks?|pieces?|bits|and|or|with|cured|cooked|smoked|fat|meat|stock|broth|bones?|shanks?|flavou?r\p{L}*|salad|spread|pork|from|made|contains?)(?![\p{L}]))\p{L}+/giu,
];

// "Domuz ürünü içermez", "no pork, no lard", "sans porc", "ohne Alkohol" gibi OLUMSUZ beyanlar ihlal değil,
// tersine güvence ifadesidir (ör. Lay's Klasik: OFF metninde "pork, lard" geçtiği için yanlışlıkla kesin
// haram çıkıyordu). Yalnızca olumsuzlanan domuz/alkol kelimeleri silinir; listenin geri kalanı taranır.
const NEG_TERM = String.raw`(?:pork|porcine|pigs?|swine|lard|bacon|ham|alcohol|ethanol|animal\s+fat|porc|saindoux|alcool|schweine?\p{L}*|schmalz|alkohol|cerdo|manteca\s+de\s+cerdo|maiale|suin[oi]|alcol|porco|su[ií]no|[aá]lcool|wieprzowin\p{L}*|smalc\p{L}*|alkohol\p{L}*|свинин\p{L}*|сала|сало|спирт\p{L}*|алкогол\p{L}*|domuz|alkol\p{L}*)(?:\s+(?:products?|derivatives?|fat|meat|ingredients?|eti|ya[gğ][ıi]|[üu]r[üu]n\p{L}*|t[üu]rev\p{L}*|kaynakl[ıi]\s+\p{L}+|katk[ıi]\p{L}*|et\s+derives?|d[ée]riv[ée]s?|derivados?))?`;
const NEG_JOIN = String.raw`\s*(?:,|/|&|(?<!\p{L})(?:or|and|nor|ou|et|oder|und|o|y|ni|ve|veya|ya\s+da|ili|и|или)(?!\p{L}))?\s*(?:(?:no|without|sans|ohne|sin|senza|sem|bez|без)\s+)?`;
// "additives derived from pork", "ingredients of animal origin from pigs" gibi uzun ifadeler de olumsuzlanan terimdir.
const NEG_DERIVED = String.raw`(?:(?:any\s+)?(?:additives?|ingredients?|products?|substances?)\s+(?:derived\s+from|made\s+from|from|of)\s+(?:pork|pigs?|swine|animal\s+fat|alcohol))`;
const NEG_ITEM = `(?:${NEG_DERIVED}|${NEG_TERM})`;
const NEG_LIST = `${NEG_ITEM}(?:${NEG_JOIN}${NEG_ITEM})*`;
const NEGATED_FORBIDDEN_PHRASES: RegExp[] = [
  // Önde olumsuzluk: "no pork", "free from pork and lard", "does not contain alcohol", "sans porc", "без свинины"
  new RegExp(`(?<![\\p{L}])(?:no|without|free\\s+(?:from|of)|contains?\\s+no|(?:does\\s+not|doesn'?t|do\\s+not)\\s+contain(?:\\s+any)?|not\\s+contain|sans|ne\\s+contient\\s+pas\\s+(?:de|d')?|ohne|enth[äa]lt\\s+kein\\p{L}*|sin|no\\s+contiene|senza|non\\s+contiene|sem|n[ãa]o\\s+cont[ée]m|bez|nie\\s+zawiera|без|не\\s+содержит)\\s+(?:any\\s+|added\\s+)?${NEG_LIST}`, 'giu'),
  // "None of our products contain(s) lard…", "Ürünlerimizin hiçbir çeşidinde domuz yağı … yoktur" (Lay's, Ülker)
  new RegExp(`(?<![\\p{L}])(?:none\\s+of\\s+(?:our|the|these)\\s+products?\\s+(?:contains?|uses?|includes?)(?:\\s+any)?|hi[çc]bir\\p{L}*\\s+(?:\\p{L}+\\s+){0,2}?)\\s*${NEG_LIST}`, 'giu'),
  // Sonda olumsuzluk: "domuz ürünü içermez", "alkol ve domuz türevi yoktur", "pork-free", "lard free"
  new RegExp(`(?<![\\p{L}])${NEG_LIST}\\s*(?:i[çc]ermez\\p{L}*|i[çc]ermemektedir|yoktur|bulunmaz\\p{L}*|bulunmamaktad[ıi]r|kullan[ıi]lmam[ıi][şs]t[ıi]r|kullan[ıi]lmamaktad[ıi]r|[\\s-]free)(?![\\p{L}])`, 'giu'),
];

// Etiket metni "…domuz eti ve türevleri" diye kesilmiş olabilir (OFF alanı kırpılır); "Ürünlerimizde domuz eti ve türevleri"
// kalıbı metnin sonunda fiilsiz kalıyorsa yoktur/bulunmaz beyanının kesilmiş hâlidir (Pınar Hindi Salam).
const TRUNCATED_NEGATION_RE = /(?<![\p{L}])[uü]r[uü]nlerimizde\s+(?:domuz|alkol)\s+(?:eti\s+)?(?:ve|veya)\s+t[uü]rev\p{L}*\s*[.,;]?\s*$/iu;

export function neutraliseNotPorkPhrases(text: string): string {
  // Büyük harfli Türkçe etiketler ("DOMUZ YAĞI İÇERMEZ"): noktalı büyük İ (U+0130) küçük i ile eşleşmez; önce i'ye çevrilir.
  return [...NOT_PORK_PHRASES, ...NEGATED_FORBIDDEN_PHRASES, TRUNCATED_NEGATION_RE].reduce((acc, re) => acc.replace(re, ' '), String(text || '').replace(/\u0130/g, 'i'));
}

// "Ginger ale", "root beer", "birch beer" alkolsüz gazlı içecek adlarıdır; "ale / beer" kelimeleri içki sayılmaz.
const SOFT_DRINK_NAME_RE = /(?<![\p{L}])(ginger[\s-]*ale|root[\s-]*beer|birch[\s-]*beer|zencefilli\s+gazoz)(?![\p{L}])/giu;
export const neutraliseSoftDrinkNames = (text: string): string => String(text || '').replace(SOFT_DRINK_NAME_RE, ' soft drink ');

// Alkolsüz (%0,0) bira / şarap: alkol mayalanmayla oluşup sonradan uzaklaştırılır ya da mayalanma
// durdurulur; eser miktarda (< %0,05–0,5) alkol kalabilir. Helal otoriteleri arasında görüş ayrılığı
// vardır (sarhoş etmediği için caiz diyenler de, üretim yöntemi ve bira taklidi olduğu için uygun
// görmeyenler de var): "kesin haram" değil "şüpheli" olarak değerlendirilir.
const ALCOHOL_FREE_RE = /(alkols[üu]z|alcohol[\s-]*free|non[\s-]*alcoholic|alkoholfrei|alkoholfri|alkoholiton|alkoholmentes|bezalkoholow\p{L}*|безалкогольн\p{L}*|sans\s+alcool|sin\s+alcohol|sem\s+[aá]lcool|senza\s+alcol|analcolic[ao]|alcoholvrij|zero\s+alcohol|(^|[^\d.,])0[.,]0\s*%?(?!\d)|%\s*0[.,]0(?!\d))/iu;
// İçindekilerde alkolün kendisi bileşen olarak yazılıysa (ör. "alkol", "ethanol") ürün alkolsüz sayılmaz.
const ALCOHOL_INGREDIENT_RE = /(?<![\p{L}])(alkol|alcohol|ethanol|etanol|äthanol)(?![\p{L}]|[\s-]*free|s[üu]z)/iu;

export function isAlcoholFreeDrink(productName: string, ingredientsText: string): boolean {
  const text = `${productName || ''} ${ingredientsText || ''}`;
  if (!ALCOHOL_FREE_RE.test(text)) return false;
  return !ALCOHOL_INGREDIENT_RE.test(String(ingredientsText || '').replace(ALCOHOL_FREE_RE, ' '));
}

// Bitkisel ya da hayvansal yağdan üretilebilen emülgatör ve yağ asidi türevleri (E476 PGPR hint yağından
// üretildiği için listede yok). Kaynağı etikette
// yazmıyorsa GİMDES / Helal Akreditasyon / JAKIM yaklaşımıyla helal açısından "şüpheli" (mushbooh)
// sayılır; yapay zekânın her seferinde farklı karar vermesi yerine sabit kural uygulanır.
const SOURCE_DEPENDENT_RE = /(?<![\p{L}\d])(e ?47[0-57][a-f]?|e ?48[12]|e ?49[1-5]|e ?570|e ?422|mono[\s-]*(ve|and|et|und|y|e)?[\s-]*di[\s-]*gli[sz]erit\p{L}*|mono[\s-]*(and|et|und)?[\s-]*di[\s-]*glyc[ée]rid\p{L}*|monogli[sz]erit\p{L}*|diglyceride?s?|stearoy?[iy]l[\s-]*(2[\s-]*)?la[ck]t[iy]lat\p{L}*|sorbitan\p{L}*|stearik asit|stearic acid|acide st[ée]arique|(magnezyum|kalsiyum|magnesium|calcium) stear(at|ate)\p{L}*|gli[sz]erol|gliserin|glycerol|glycerin\p{L}*|glyc[ée]rine)(?![\p{L}\d])/giu;
const PLANT_SOURCE_RE = /(bitkisel|vegetable|plant|v[ée]g[ée]tal|pflanzlich|vegetale?s?|soya|soy|ayçiçe|aycice|sunflower|tournesol|palm|kolza|rapeseed|canola|colza|helal|halal)/iu;

/** Kaynağı belirtilmemiş, hayvansal olabilecek emülgatörler (metinde geçtiği haliyle, tekrarsız). */
export function findUnsourcedEmulsifiers(text: string): string[] {
  const source = String(text || '');
  const found: string[] = [];
  for (const match of source.matchAll(SOURCE_DEPENDENT_RE)) {
    const at = match.index ?? 0;
    // Aynı öğedeki kaynak bilgisi: "Emülgatör (E471, bitkisel kaynaklı)", "E471 (ayçiçek)", "vegetable mono- and diglycerides".
    const window = source.slice(Math.max(0, at - 40), at + match[0].length + 40);
    if (PLANT_SOURCE_RE.test(window)) continue;
    const label = match[0].trim();
    if (!found.some((f) => f.toLowerCase() === label.toLowerCase())) found.push(label);
  }
  return found.slice(0, 4);
}

// ── Kesin helal/koşer ihlali (yapay zekâsız anahtar kelime kontrolü) ──
// Tam analiz sayfası ve yapay zekâ başarısız olduğunda açılan temel sonuç sayfası aynı kuralları kullanır.
export const RELIGIOUS_KEYWORDS_DEFINITE: Record<string, string[]> = {
  halal: [
    'pork','pig','swine','porcine','boar','sow','hog','lard','suet','bacon','ham','prosciutto','pancetta',
    'spareribs','pork rinds','crackling',
    // "sausage / salami / pepperoni / chorizo / mortadella / salam / sosis / pastırma" ürün türüdür,
    // et türü değil (dana sucuk, tavuk sosis, helal pepperoni var): kesin haram sayılmaz. Domuz içeriyorsa
    // içindekilerdeki "pork / domuz / porc …" yakalar; et türü belirsizse yapay zekâ kontrolü "şüpheli" der.
    'domuz','domuz yağı','khinzir','lahm khinzir',
    // "Manteca" tek başına Arjantin/Uruguay'da tereyağı demektir; domuz yağı "manteca de cerdo" ('cerdo' yakalar).
    'cerdo','cerdos','cerds','jamón','tocino','porc','jambon','lardons','saindoux','cochon',
    'schwein','schweinefleisch','speck','schmalz','schinken','maiale','lardo','svinina','babi','daging babi','słonina','шпик',
    // Ukraynaca, Bulgarca, Rumence, İsveççe, Yunanca, Tayca, Korece, Japonca
    'свиняче','свиняча','свинячий','смалець','свинско','свинска','свинско месо',
    'untură','slănină','fläsk','fläskkött','skinka','späck','skinke',
    'χοιρινό','χοιρινού','χοιρινά','λαρδί','หมู','มันหมู','돼지','돼지고기','라드','豚肉','豚脂','ラード','豚','ポーク','猪',
    // İtalyanca, Portekizce, Lehçe, Felemenkçe, Rusça, Arapça, Çince
    'suino','suina','suini','carne suina','porco','suíno','suína','carne de porco','toucinho','banha',
    'wieprzowina','wieprzowe','wieprzowy','wieprzowa','smalec','boczek','varkensvlees','varken',
    // Hırvatça / Sırpça / Boşnakça
    'svinjsko','svinjskog','svinjska','svinjski','svinjetina','svinjetine',
    // Slovence, Çekçe, Slovakça, Macarca, Danca, Norveççe, Fince (bileşik kelimelerin yaygın hâlleri)
    'svinjina','svinjine','vepřové','vepřový','vepřová','vepřového','vepřovina','vepřové maso','vepřové sádlo','vepřové střevo',
    'bravčové','bravčový','bravčová','bravčovina','bravčová masť',
    'sertés','sertéshús','sertéshúsból','sertészsír','sertésszalonna','sertésbőr','sertésbél','sertésmáj','sertésvirsli','disznó','disznózsír',
    // Slovakça / Çekçe etiket kısaltmaları: "Br. mäso" = bravčové (domuz), "vepř. maso" = vepřové.
    'br mäso','brav mäso','bravč mäso','vepř maso',
    // Macarca/Almanca birleşik kelimeler (sertéscomb, sertéskaraj, Schweineschmalz …) aşağıda önek olarak aranır.
    'svinekød','svinekod','griskött','griskott','grisekød','grisekod','grisekjøtt','grisekjott','gris och','gris og','fläskfett','flaskfett','flæskefedt','svinefedt','svinekjøtt','svinekjott','svinefett','svinesvål','flæsk','flaesk','flesk',
    // Vietnamca ("thịt heo / thịt lợn" = domuz eti, "mỡ heo / mỡ lợn" = domuz yağı); tek başına "lợn" = "lon" (kutu) ile karışır.
    'heo','thịt heo','mỡ heo','thịt lợn','mỡ lợn',
    'sianliha','sianlihaa','sianlihasta','sianrasva','porsaanliha','porsaanlihaa','porsaanlihasta','porsaan','porsas','sika',
    'свинина','свиной','свиная','свиное','свиные','сало','бекон','خنزير','猪肉','猪油',
    'alcohol','ethanol','ethyl alcohol','wine','red wine','white wine',
    'beer','lager','ale','stout','liquor','spirits','whiskey','whisky','vodka',
    'rum','gin','brandy','cognac','sake','mirin','champagne','cider','mead',
    'fermented alcohol',
    'alkol','şarap','bira','viski','votka','rakı','khamr','nabidh',
    'vino','cerveza','licor','alcool','vin','bière','spiritueux','alkohol','wein','bier','schnaps',
    'rotwein','weisswein','weißwein','rosewein',
    'rhum','birra','αλκοόλη','κρασί','μπύρα','แอลกอฮอล์','เบียร์','ไวน์','알코올','맥주',
    'alcol','álcool','cerveja','wino','piwo','wódka','spirytus','спирт','этиловый спирт','вино','пиво','водка',
    'коньяк','ликёр','ликер','كحول','نبيذ','酒精',
  ],
  kosher: [
    'pork','pig','swine','boar','lard','suet','bacon','ham','prosciutto','pancetta','domuz','cerdo','cerdos','cerds','jamón','porc','jambon','schwein','schinken','maiale',
    'shellfish','shrimp','prawn','crab','lobster','crayfish','crawfish','scampi','krill',
    'squid','calamari','octopus','cuttlefish','oyster','mussel','clam','scallop',
    'abalone','conch','whelk','periwinkle','sea urchin','roe (non-kosher)','surimi',
    'karides','yengeç','ıstakoz','kalamar','ahtapot','midye','istiridye','tarakbalığı',
    'camarón','cangrejo','langosta','calamar','mejillón','crevette','crabe','homard','calmar','moule',
    'garnele','krabbe','hummer','tintenfisch','muschel',
    'alcohol','wine','beer','spirits','whiskey','vodka','rum','brandy',
    'non-kosher wine','non-kosher gelatin',
  ],
};


export const RELIGIOUS_ALCOHOL_TERMS = new Set([
  'rhum', 'birra', 'αλκοόλη', 'κρασί', 'μπύρα', 'แอลกอฮอล์', 'เบียร์', 'ไวน์', '알코올', '맥주', 'alcol', 'álcool', 'cerveja', 'wino', 'piwo', 'wódka', 'spirytus', 'спирт', 'этиловый спирт', 'вино', 'пиво', 'водка',
  'коньяк', 'ликёр', 'ликер', 'كحول', 'نبيذ', '酒精',
  'alcohol', 'ethanol', 'ethyl alcohol', 'wine', 'red wine', 'white wine', 'wine vinegar', 'beer', 'lager', 'ale',
  'stout', 'liquor', 'spirits', 'whiskey', 'whisky', 'vodka', 'rum', 'gin', 'brandy', 'cognac', 'sake', 'mirin',
  'champagne', 'cider', 'mead', 'fermented alcohol', 'alkol', 'şarap', 'bira', 'viski', 'votka', 'rakı', 'khamr',
  'nabidh', 'vino', 'cerveza', 'licor', 'alcool', 'vin', 'bière', 'spiritueux', 'alkohol', 'wein', 'bier',
  'schnaps', 'non-kosher wine',
]);

const isBeerFormulaEvidence = (text: string): boolean => {
  const lower = text.toLocaleLowerCase('tr-TR');
  return (
    /\b(water|su)\b/i.test(lower) &&
    /(barley malt|malted barley|arpa malt[ıi]|malt)/i.test(lower) &&
    /(hops|hop extract|humulus|şerbetçi|serbetci|humus ekstresi|humulus ekstresi)/i.test(lower)
  );
};

// Karşılaştırma için katlama: küçük harf, noktalı/noktasız i aynı, aksanlar atılır ("WINE" = "wine",
// "jamón" = "jamon", "RAKI" = "rakı"). Kelimeler tüm alfabelerde (Kiril, Arap, Latin) harf dışı karakterden bölünür;
// önceki yalnızca Latin harfli bölme Rusça "свинина" gibi kelimeleri hiç göremiyordu.
const foldForMatch = (s: string): string => s.replace(/İ/g, 'i').toLowerCase().replace(/ı/g, 'i')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const WORD_SPLIT_PATTERN = /[^\p{L}\p{N}]+/u;
// Çince/Japonca kelimeler boşlukla ayrılmaz; bu yazılardaki anahtar kelimeler metin içinde aranır.
// Tayca ve Korece de (bileşik kelimeler, ünlü işaretleri) metin içinde aranır.
const CJK_RE = /[\u3040-\u30FF\u4E00-\u9FFF\u0E00-\u0E7F\uAC00-\uD7AF]/u;

// Tayca ünlü/ton işaretleri: anahtar kelimeden hemen sonra gelirse başka bir kelimedir. "หมู่" (mahalle; her Tay
// etiketindeki üretici adresinde "25 หมู่ 3") "หมู" (domuz) değildir; "หมูสับ" (kıyma domuz) gibi bileşikler eşleşir.
const THAI_MARK_RE = /^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/u;

// Birleşik domuz kelimeleri (Macarca "sertéscomb" = domuz budu, "sertéskaraj"; Almanca "Schweineschmalz", "Schweinsbraten"):
// belirteç bu önekle başlıyorsa domuzdur. "Schweizer" (İsviçreli) "schweine/schweins" ile başlamaz.
const PORK_COMPOUND_PREFIXES = ['sertes', 'schweine', 'schweins'];
const hasPorkCompound = (haystack: string): boolean => foldForMatch(haystack).split(WORD_SPLIT_PATTERN)
  .some((token) => PORK_COMPOUND_PREFIXES.some((prefix) => token.length > prefix.length + 2 && token.startsWith(prefix)));

function matchesAsWord(haystack: string, keyword: string): boolean {
  if (/[\u0E00-\u0E7F]/u.test(keyword)) {
    for (let at = haystack.indexOf(keyword); at >= 0; at = haystack.indexOf(keyword, at + 1)) {
      if (!THAI_MARK_RE.test(haystack.slice(at + keyword.length))) return true;
    }
    return false;
  }
  if (CJK_RE.test(keyword)) return haystack.includes(keyword);
  const haystackTokens = foldForMatch(haystack).split(WORD_SPLIT_PATTERN).filter(Boolean);
  const keywordTokens = foldForMatch(keyword).split(/\s+/).filter(Boolean);
  for (let i = 0; i <= haystackTokens.length - keywordTokens.length; i++) {
    if (keywordTokens.every((token, j) => haystackTokens[i + j] === token)) return true;
  }
  return false;
}

/**
 * Helalde "kesin uygun değil" için metinde kesin bir kanıt var mı: ad + içindekiler veya yapay zekânın kaygı listesindeki
 * bileşen adlarında domuz/alkol kelimesi ya da kan. Yoksa (karmin, sığır jelatini, "bekon aroması" gibi) karar "şüpheli"dir.
 */
export function hasDefiniteHalalEvidence(productName: string, ingredientsText: string, concernNames: string[]): boolean {
  if (findDefiniteReligiousViolations('halal', productName, ingredientsText).length > 0) return true;
  const names = concernNames.filter((n) => !isCocoaLiquor(n)).join(' ; ');
  // Kaygı adındaki domuz kelimesi kanıttır (etiket tanımadığımız bir dilde olabilir). Alkol kelimesi ise etikette de
  // geçmeli: "Weinessig" (şarap sirkesi, uygun) yapay zekânın kaygısında yalnızca "şarap" diye yazılabiliyor.
  const fromNames = findDefiniteReligiousViolations('halal', '', names)
    .filter((k) => !RELIGIOUS_ALCOHOL_TERMS.has(k.toLowerCase()));
  if (fromNames.length > 0) return true;
  return /(?<![\p{L}])(kan|blood|plazma|plasma|sang|sangre|blut|sangue)(?![\p{L}])|kan plazması|kan proteini/iu.test(names);
}

const VEGAN_NAME_RE = /(?<![\p{L}])(vegan\p{L}*|vegetari\p{L}*|vejetaryen|veggie|plant[\s-]*based|pflanzlich\p{L}*|bitki\s+bazl[ıi]|v[ée]g[ée]tal\p{L}*|meat[\s-]*free|fleischlos)(?![\p{L}])/iu;

/** Ad + içindekilerde kesin ihlal anahtar kelimeleri; bira formülü '__beer_formula__' olarak döner. */
// "Alkolle birlikte tüketmeyin" gibi uyarı cümleleri içerik değildir ("SE SUGIERE NO CONSUMIR CON ALCOHOL" enerji içeceği
// uyarısı kesin haram sayılmasın). Yalnızca "…tüketme/karıştırma + alkol ile" kalıbı silinir; içerikte geçen alkol aynen kalır.
const ALCOHOL_WARNING_RE = /(no\s+(?:consumir|mezclar|tomar|ingerir)|evitar\s+(?:consumir|mezclar)|(?:do\s+not|don['’]?t|never|avoid)\s+(?:consume|mix|drink|combine|take)|nicht\s+(?:zusammen\s+)?(?:konsumieren|einnehmen|mischen|trinken)|ne\s+pas\s+(?:consommer|m[ée]langer)|n[ãa]o\s+(?:consumir|misturar|ingerir)|non\s+(?:consumare|mescolare|assumere))(?:\s+\p{L}+){0,3}?\s+(?:con|with|mit|avec|com|alongside)\s+(?:de\s+l['’]?\s*|del\s+|el\s+|l['’])?(?:alcohol|alcool|alkohol|álcool|alcol)\p{L}*/giu;
// Almanca fiil sonda: "Nicht mit Alkohol konsumieren".
const ALCOHOL_WARNING_DE_RE = /nicht\s+(?:zusammen\s+)?mit\s+alkohol\p{L}*(?:\s+(?:konsumieren|einnehmen|mischen|trinken|verzehren))?/giu;
// Fransızca enerji içeceği uyarısı: "Ne convient pas aux personnes … mélangé avec de l'alcool".
const ALCOHOL_WARNING_FR_RE = /m[ée]lang[ée]e?s?\s+(?:avec|[àa])\s+(?:de\s+l['’]?\s*|du\s+|l['’])?alcool\p{L}*/giu;
export function neutraliseAlcoholWarnings(text: string): string {
  return String(text || '').replace(ALCOHOL_WARNING_RE, ' ').replace(ALCOHOL_WARNING_DE_RE, ' ').replace(ALCOHOL_WARNING_FR_RE, ' ');
}

export function findDefiniteReligiousViolations(diet: string, productName: string, ingredientsText: string): string[] {
  if (diet !== 'halal' && diet !== 'kosher') return [];
  // Helal: "şarap sirkesi" gibi sirkeler alkol sayılmaz; "dana jambon" gibi domuz olmayan etler domuz sayılmaz.
  // Adı vegan/vejetaryen olan üründe (Rügenwalder "Veganer Schinken") addaki et kelimesi ürünün taklit ettiği şeydir:
  // ad yalnızca alkol için taranır, domuz için içindekilere bakılır.
  const veganName = VEGAN_NAME_RE.test(productName || '');
  // Domuz kelimesi yalnızca bir tat adıysa ("jamón aromalı") kesin ihlal değildir. İçindekiler bunu gösteriyorsa ürün adındaki
  // aynı kelime de ("Lay's Jamón Serrano") tat adıdır; adı tat ifadesi içermeyen gerçek et ürünlerinde ad taranmaya devam eder.
  const taste = neutralisePorkTastePhrases(ingredientsText);
  const nameForScan = veganName ? '' : (taste.found ? String(productName || '').replace(PORK_TASTE_NAME_RE, ' ') : neutralisePorkTastePhrases(productName).text);
  const raw = neutraliseSoftDrinkNames(neutraliseNotPorkPhrases(neutraliseAlcoholWarnings(`${nameForScan} ${taste.text}`)));
  const evidence = diet === 'halal' ? neutraliseNonPorkMeatForHalal(neutraliseVinegarForHalal(raw)) : raw;
  // Alkolsüz (%0,0) bira/içecek: "beer / bira / lager" kelimeleri kesin haram üretmez; görüş ayrılığı
  // olduğu için yapay zekâ kontrolü "şüpheli" der. İçindekilerde alkolün kendisi varsa bu istisna yok.
  const alcoholFree = diet === 'halal' && isAlcoholFreeDrink(productName, ingredientsText);
  const found: string[] = [];
  const nameOnly = veganName ? neutraliseSoftDrinkNames(String(productName || '')) : '';
  for (const k of RELIGIOUS_KEYWORDS_DEFINITE[diet]) {
    const alcohol = RELIGIOUS_ALCOHOL_TERMS.has(k.toLowerCase());
    if (alcoholFree && alcohol) continue;
    if ((matchesAsWord(evidence, k) || (alcohol && nameOnly && matchesAsWord(nameOnly, k))) && !found.includes(k)) found.push(k);
  }
  if (hasPorkCompound(evidence) && !found.includes('sertés')) found.push('sertés');
  if (diet === 'halal' && !alcoholFree && isBeerFormulaEvidence(evidence)) found.push('__beer_formula__');
  return found;
}
