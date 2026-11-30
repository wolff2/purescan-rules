export type ProductFamilyId =
  | 'chewing_gum'
  | 'chocolate'
  | 'candy'
  | 'ice_cream'
  | 'chips'
  | 'cookies'
  | 'yogurt'
  | 'cheese'
  | 'milk'
  | 'soft_drink'
  | 'juice'
  | 'water'
  | 'coffee'
  | 'tea'
  | 'bread'
  | 'pasta'
  | 'cereal'
  | 'spread'
  | 'nut_butter'
  | 'jam'
  | 'canned_meat'
  | 'ready_meal'
  | 'leavening'
  | 'yeast'
  | 'meat_alternative'
  | 'plant_milk'
  | 'fat_spread'
  | 'salad';

type FamilyDef = {
  id: ProductFamilyId;
  tokens: string[];
  offTags: string[];
};

const FAMILIES: FamilyDef[] = [
  // Hazır salata kaseleri (Sodebo "Salade & Compagnie" vb.): hazır sıcak yemeklerle karışmasın.
  // "salata" kökü bilerek yok ("salatalık" = salatalık ile karışır).
  {
    id: 'salad',
    tokens: ['salade', 'salad bowl', 'mixed salad', 'pasta salad', 'insalata', 'ensalada', 'hazir salata', 'salata kasesi'],
    offTags: ['en:salads', 'en:mixed-salads', 'en:composed-salads', 'en:pasta-salads', 'en:meal-salads'],
  },
  // Bitkisel et alternatifleri ve bitkisel sütler: kendi türleriyle eşleşir
  // (vejetaryen dilime hazır yemek, bitkisel süte inek sütü önerilmez).
  {
    id: 'meat_alternative',
    tokens: [
      'meat alternative', 'meat alternatives', 'meat substitute', 'meat analogue', 'meat analog', 'vegetarian slices',
      'vegan slices', 'veggie slices', 'vegan deli', 'plant based slices', 'tranches vege', 'tranches vegetales',
      'vegan sausage', 'vegetarian sausage', 'veggie burger', 'vegan burger', 'vegetarian burger', 'tofu', 'seitan',
      'tempeh', 'vegan sucuk', 'vegan salam', 'bitkisel bazli et', 'vegan aufschnitt', 'vegetarischer aufschnitt',
    ],
    offTags: ['en:meat-analogues', 'en:meat-alternatives', 'en:plant-based-meat-alternatives', 'en:meat-substitutes', 'en:vegetarian-cold-cuts'],
  },
  {
    id: 'plant_milk',
    tokens: [
      'almond milk', 'badem sutu', 'oat milk', 'yulaf sutu', 'soy milk', 'soya milk', 'soya sutu', 'coconut milk',
      'hindistan cevizi sutu', 'rice milk', 'pirinc sutu', 'plant based milk', 'plant milk', 'bitkisel sut',
      'oat drink', 'almond drink', 'soy drink', 'boisson vegetale', 'lait d amande', 'lait de coco', 'hafermilch', 'mandelmilch',
    ],
    offTags: ['en:plant-based-milks', 'en:plant-milks', 'en:almond-milks', 'en:oat-milks', 'en:soy-milks', 'en:coconut-milks', 'en:non-dairy-milk-alternatives'],
  },
  // Kabartma tozu / karbonat ile maya ayrı aileler (kullanımları farklı).
  {
    id: 'leavening',
    tokens: [
      'kabartma tozu', 'baking powder', 'baking soda', 'levure chimique', 'levure patissiere', 'backpulver', 'bakpoeder',
      'lievito per dolci', 'levadura quimica', 'karbonat',
    ],
    offTags: ['en:baking-powders', 'en:leavening-agents', 'en:raising-agents', 'en:baking-soda'],
  },
  {
    id: 'yeast',
    tokens: ['kuru maya', 'instant maya', 'yas maya', 'ekmek mayasi', 'dry yeast', 'instant yeast', 'baker s yeast', 'levure de boulanger', 'trockenhefe'],
    offTags: ['en:yeasts', 'en:baker-s-yeasts', 'en:dried-yeasts'],
  },
  // Hazır yemek / tarif / sıcak yemek (ör. "Ankara Tava") paketli şarküteri ve konserve etten AYRI bir ailedir.
  {
    id: 'ready_meal',
    tokens: [
      'ready meal', 'prepared meal', 'hazir yemek', 'tava', 'kavurma yemegi', 'yemek', 'casserole', 'stew',
      'pilav', 'kebap', 'kebab', 'recipe', 'tarif', 'soup', 'corba', 'lasagna', 'curry',
    ],
    offTags: ['en:meals', 'en:prepared-meals', 'en:ready-meals', 'en:dishes', 'en:meat-based-dishes', 'en:soups'],
  },
  // Konserve / işlenmiş / şarküteri et (Spam, füme dana/piliç, lunch meat).
  {
    id: 'canned_meat',
    tokens: [
      'canned meat', 'tinned meat', 'luncheon meat', 'lunch meat', 'processed meat', 'deli meat', 'cold cut',
      'spam', 'corned beef', 'konserve et', 'dana fume', 'pilic fume', 'hindi fume', 'fume et', 'fume dana',
      'fume pilic', 'jambon', 'ham',
      'sucuk', 'salam', 'sosis', 'pastirma', 'salami', 'sausage', 'sausages', 'mortadella', 'wurstel', 'wurst',
      'turkey breast', 'chicken breast', 'petto di tacchino', 'petto di pollo', 'fesa di tacchino', 'bresaola',
    ],
    offTags: ['en:prepared-meats', 'en:sausages', 'en:salamis', 'en:mortadella', 'en:poultry-hams', 'en:canned-meats', 'en:luncheon-meats', 'en:processed-meats', 'en:deli-meats', 'en:smoked-meats', 'en:hams', 'en:cold-cuts', 'en:corned-beef'],
  },
  // Kullanım amacı (usage_context) bazlı ailelerin SPESİFİK olanları listenin başında:
  // "chocolate hazelnut spread" metni 'chocolate' ailesine, 'spreads' etiketi ise
  // reçel/acı biber reçeline kaymasın diye geniş 'en:spreads' etiketi kullanılmaz.
  {
    id: 'jam',
    tokens: ['jam', 'jams', 'marmalade', 'recel', 'marmelat', 'fruit spread', 'chili pepper jam', 'pepper jam'],
    offTags: ['en:jams', 'en:fruit-jams', 'en:marmalades', 'en:fruit-spreads', 'en:fruits-and-vegetables-based-foods-spreads'],
  },
  {
    id: 'nut_butter',
    tokens: ['peanut butter', 'almond butter', 'nut butter', 'fistik ezmesi', 'badem ezmesi', 'tahin', 'tahini'],
    offTags: ['en:peanut-butters', 'en:nut-butters', 'en:almond-butters', 'en:tahini', 'en:sesame-pastes'],
  },
  {
    id: 'spread',
    tokens: [
      'hazelnut spread', 'cocoa hazelnut', 'chocolate spread', 'chocolate hazelnut', 'hazelnut cocoa',
      'findik kremasi', 'kakaolu findik', 'cikolatali krema', 'krem cikolata', 'nutella', 'sweet spread',
    ],
    offTags: ['en:cocoa-and-hazelnuts-spreads', 'en:chocolate-spreads', 'en:hazelnut-spreads', 'en:sweet-spreads'],
  },
  {
    id: 'chewing_gum',
    tokens: [
      'chewing gum', 'chewing-gum', 'chewing gums', 'bubble gum', 'bubblegum',
      'sakiz', 'sakizi', 'nane sakiz', 'ciklet',
    ],
    offTags: ['en:chewing-gum', 'en:chewing-gums'],
  },
  {
    id: 'ice_cream',
    tokens: ['ice cream', 'icecream', 'gelato', 'dondurma', 'sorbet', 'frozen dessert'],
    offTags: ['en:ice-creams', 'en:ice-creams-and-sorbets', 'en:frozen-desserts'],
  },
  {
    id: 'chocolate',
    tokens: [
      'chocolate', 'chocolates', 'chocolat', 'schokolade', 'cikolata', 'cikolatali',
      'kakao', 'cocoa', 'cacao', 'praline', 'ganache', 'cikolata bar',
    ],
    offTags: [
      'en:chocolates', 'en:dark-chocolates', 'en:milk-chocolates', 'en:white-chocolates',
      'en:filled-chocolates', 'en:chocolate-bars', 'en:cocoa-and-its-products',
    ],
  },
  {
    id: 'candy',
    tokens: [
      'hard candy', 'lollipop', 'gummy', 'gummies', 'jelly beans', 'bonbon',
      'lokum', 'akide', 'soft candy', 'marshmallow', 'sekerleme', 'jellies',
    ],
    offTags: ['en:candies', 'en:gummi-candies', 'en:lollipops', 'en:hard-candies'],
  },
  {
    id: 'chips',
    tokens: ['potato chips', 'crisps', 'cips', 'patates cips', 'corn chips', 'tortilla chips'],
    offTags: ['en:chips-and-fries', 'en:crisps', 'en:potato-crisps'],
  },
  {
    id: 'cookies',
    tokens: ['cookie', 'cookies', 'biscuit', 'biscuits', 'biskuvi', 'gofret', 'wafer', 'cracker', 'crackers', 'kraker', 'krakeri', 'galeta'],
    offTags: ['en:biscuits', 'en:cookies', 'en:wafers'],
  },
  {
    id: 'yogurt',
    tokens: ['yogurt', 'yoghurt', 'yoğurt', 'yogurtlu', 'kefir'],
    // "en:fermented-milk-products" peynir, ayran, kefiri de kapsar: yoğurt için kullanılmaz.
    offTags: ['en:yogurts'],
  },
  {
    id: 'cheese',
    tokens: [
      'cheese', 'peynir', 'cheddar', 'mozarella', 'mozzarella', 'fromage', 'queso', 'formaggio', 'kaas',
      'kasar', 'labne', 'labneh', 'jben', 'babybel', 'vache qui rit', 'جبن',
    ],
    offTags: ['en:cheeses', 'en:processed-cheese', 'en:cheese-spreads', 'en:spreadable-processed-cheese', 'en:cream-cheeses'],
  },
  {
    id: 'milk',
    tokens: ['milk drink', 'sut', 'uht milk', 'whole milk'],
    offTags: ['en:milks', 'en:plain-milks'],
  },
  {
    id: 'soft_drink',
    tokens: ['cola', 'soda', 'gazoz', 'soft drink', 'sparkling drink', 'energy drink', 'gazli icecek'],
    offTags: ['en:sodas', 'en:colas', 'en:carbonated-drinks', 'en:energy-drinks'],
  },
  {
    id: 'juice',
    tokens: ['juice', 'meyve suyu', 'nectar', 'nektar'],
    offTags: ['en:fruit-juices', 'en:fruit-nectars'],
  },
  {
    id: 'water',
    tokens: ['mineral water', 'spring water', 'icme suyu', 'su'],
    offTags: ['en:waters', 'en:spring-waters', 'en:mineral-waters'],
  },
  {
    id: 'coffee',
    tokens: ['coffee', 'kahve', 'espresso', 'latte'],
    offTags: ['en:coffees'],
  },
  {
    id: 'tea',
    tokens: ['tea', 'cay', 'iced tea'],
    offTags: ['en:teas', 'en:iced-teas'],
  },
  {
    id: 'bread',
    tokens: ['bread', 'ekmek', 'toast'],
    offTags: ['en:breads'],
  },
  {
    id: 'pasta',
    tokens: ['pasta', 'makarna', 'spaghetti', 'noodle'],
    offTags: ['en:pastas'],
  },
  {
    id: 'cereal',
    tokens: ['cereal', 'muesli', 'granola', 'corn flakes', 'kahvaltilik gevrek'],
    offTags: ['en:breakfast-cereals'],
  },
  // Margarin ve tereyağı (ekmeğe sürülen / yemeklik katı yağlar). İngilizce "butter"
  // kelimesi bilerek yok: "peanut butter", "Butterkeks" gibi ürünlerle karışır.
  {
    id: 'fat_spread',
    tokens: ['margarin', 'margarine', 'margarina', 'tereyagi', 'tereyag', 'beurre', 'burro', 'mantequilla', 'roomboter', 'kahvaltilik margarin'],
    offTags: ['en:margarines', 'en:butters', 'en:spreadable-fats', 'en:plant-based-spreads', 'en:dairy-spreads', 'en:salted-butters', 'en:unsalted-butters'],
  },
];

const GENERIC_CATEGORY_NAMES = new Set([
  'snacks', 'snack', 'confectionery', 'confectioneries', 'sweets', 'dessert', 'desserts',
  'general', 'food', 'foods', 'grocery', 'groceries', 'beverage', 'beverages',
  'unknown', 'uncategorized', 'belirsiz', 'product', 'products', 'item', 'items',
  // "Plant-based foods", "Vegan products" gibi geniş etiketler ürün türü belirtmez.
  'plant', 'based', 'vegan', 'vegetarian', 'vegetal', 'vegetale', 'vegetales', 'organic', 'bio',
  'alternative', 'alternatives', 'substitute', 'substitutes',
]);

const BROAD_OFF_TAGS = new Set([
  'en:snacks', 'en:sweet-snacks', 'en:salty-snacks', 'en:confectioneries',
  'en:plant-based-foods-and-beverages', 'en:plant-based-foods', 'en:foods',
  'en:beverages', 'en:dairies', 'en:groceries', 'en:meals', 'en:undefined',
  'en:desserts', 'en:fats', 'en:condiments', 'en:frozen-foods', 'en:spreads',
  // İçecek / gıda üst kategorileri: enerji içeceği ile yulaf sütü veya portakal suyu
  // bunları paylaşır ama aynı tür ürün değildir.
  'en:non-alcoholic-beverages', 'en:sweetened-beverages', 'en:artificially-sweetened-beverages',
  'en:unsweetened-beverages', 'en:plant-based-beverages', 'en:fruit-based-beverages',
  'en:dairy-substitutes', 'en:breakfasts', 'en:fermented-foods', 'en:canned-foods',
  'en:cereals-and-potatoes', 'en:cereals-and-their-products', 'en:biscuits-and-cakes',
]);

function foldText(value: string): string {
  return String(value || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (char) => ({
      ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u',
    } as Record<string, string>)[char] || char)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[_/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function textHasToken(haystack: string, token: string): boolean {
  const needle = foldText(token);
  if (!needle) return false;
  if (needle.length <= 3) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(haystack);
  }
  return haystack.includes(needle);
}

function familyFromText(text: string): ProductFamilyId | null {
  const folded = foldText(text);
  if (!folded) return null;
  for (const family of FAMILIES) {
    if (family.tokens.some((token) => textHasToken(folded, token))) return family.id;
  }
  return null;
}

function familyFromTags(tags: string[] | undefined): ProductFamilyId | null {
  const normalized = (tags || []).map((tag) => String(tag || '').toLowerCase());
  if (!normalized.length) return null;
  for (const family of FAMILIES) {
    if (family.offTags.some((tag) => normalized.includes(tag))) return family.id;
  }
  return null;
}

export function isGenericCategoryName(category: string): boolean {
  const folded = foldText(category).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!folded) return true;
  return folded.split(' ').every((token) => GENERIC_CATEGORY_NAMES.has(token));
}

export function isBroadOffTag(tag: string): boolean {
  return BROAD_OFF_TAGS.has(String(tag || '').toLowerCase());
}

export function specificOffTags(tags: string[] | undefined): string[] {
  return (tags || [])
    .filter((tag) => typeof tag === 'string' && tag.startsWith('en:') && !isBroadOffTag(tag));
}

export function offTagsForFamily(familyId: ProductFamilyId | null): string[] {
  if (!familyId) return [];
  return FAMILIES.find((family) => family.id === familyId)?.offTags || [];
}

function isWaterBasedDessert(ingredients: string | undefined): boolean {
  // "Milk Chocolate Dessert 80% [Su, Şeker …]": ilk malzeme bir bileşense onun ilk
  // alt malzemesine de bakılır; adında "dessert / tatlı / dondurma" geçmesi de yeterlidir.
  const firstItem = foldText(String(ingredients || '').replace(/^[^:]{0,40}:\s*/, '')).split(/[,;]/)[0];
  const [head, inner = ''] = firstItem.split(/[(\[]/);
  const clean = (part: string) => part.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const isWater = (part: string) => /^(su|water|eau|wasser|agua|acqua|icme suyu)$/.test(clean(part));
  if (isWater(head) || isWater(inner)) return true;
  return /\b(dessert|tatli|dondurma|ice cream|glace|gelato)\b/.test(clean(head));
}

export function detectProductFamily(input: {
  name?: string;
  category?: string;
  tags?: string[];
  ingredients?: string;
}): ProductFamilyId | null {
  const fromTags = familyFromTags(input.tags);
  if (fromTags) return fromTags;

  // Önce ürün adı: kategori AI/kullanıcı tarafından yanlış atanmış olabilir
  // (ör. "Pizza Kraker" kategorisi "Potato Chips" kaydedilmiş).
  const fromName = familyFromText(input.name || '');
  const fromCategory = familyFromText(input.category || '');
  // Adında "çikolatalı" geçen dondurma/tatlı ("Alaska Frigo Sütlü Çikolatalı"): gerçek
  // çikolatanın ilk malzemesi asla su değildir. İlk malzeme su ise ad "çikolata" demez.
  if (fromName === 'chocolate' && isWaterBasedDessert(input.ingredients)) {
    return fromCategory && fromCategory !== 'chocolate' ? fromCategory : null;
  }
  if (fromName) return fromName;
  if (fromCategory) return fromCategory;

  // Içindekiler sadece çikolata/kakao için; "gum" (ksantan gamı) sakız sanılmasın.
  const ingredientFamily = familyFromText(input.ingredients || '');
  if (ingredientFamily === 'chocolate') return 'chocolate';
  return null;
}

const JAM_TOKENS = ['jam', 'jams', 'marmalade', 'marmalades', 'marmelat', 'recel', 'confiture', 'fruit spread', 'fruit spreads', 'konfitur'];

// Aday ürün adı/kategorisi/etiketleri reçel, marmelat, meyve ezmesi vb. içeriyor mu?
export function isJamLike(candidate: { name?: string; category?: string; tags?: string[] }): boolean {
  const haystack = foldText(`${candidate.name || ''} ${candidate.category || ''} ${(candidate.tags || []).join(' ')}`);
  if (JAM_TOKENS.some((token) => textHasToken(haystack, token))) return true;
  return (candidate.tags || []).some((tag) => /(^|[:-])(jams?|marmalades?|fruit-spreads?)([-]|$)/i.test(String(tag)));
}

const PORK_TOKENS = ['pork', 'domuz', 'ham', 'jambon', 'bacon', 'lard', 'prosciutto', 'pancetta', 'swine', 'schinken', 'tocino'];
const HALAL_SIGNAL_TOKENS = ['halal', 'helal'];
const NON_PORK_MEAT_TOKENS = ['dana', 'beef', 'pilic', 'tavuk', 'chicken', 'hindi', 'turkey', 'kuzu', 'lamb', 'veal', 'sigir'];

// Paketli et ürünü aday: domuz içermiyor VE (helal ibaresi ya da domuz dışı et türü belirtiyor) mu?
export function isHalalFriendlyMeat(candidate: { name?: string; category?: string; tags?: string[]; ingredients?: string }): boolean {
  const haystack = foldText(candidate.name || '') + ' ' + foldText(candidate.category || '') + ' ' + foldText((candidate.tags || []).join(' ')) + ' ' + foldText(candidate.ingredients || '');
  if (PORK_TOKENS.some((token) => textHasToken(haystack, token))) return false;
  if (HALAL_SIGNAL_TOKENS.some((token) => haystack.includes(token))) return true;
  return NON_PORK_MEAT_TOKENS.some((token) => textHasToken(haystack, token));
}

const NON_FOOD_TOKENS = [
  'pharma', 'farma', 'supplement', 'takviye', 'kapsul', 'capsule', 'capsules', 'tablet', 'tablets',
  'benzoate', 'benzoat', 'sorbate', 'sorbat', 'propionate', 'reagent', 'laboratory', 'cosmetic', 'kozmetik',
];

// Pişirilmesi/hazırlanması gereken ham malzemeler: hazır yemek veya salataya asla
// alternatif değildir ("Kuru patlıcan dolmalık", "Bulgur pilavlık", kuru bakliyat).
const RAW_INGREDIENT_TOKENS = [
  'dolmalik', 'kuru patlican', 'kuru biber', 'pilavlik', 'kuru fasulye', 'nohut', 'mercimek', 'bulgur',
  'pirinc', 'baldo', 'osmancik', 'yarma', 'kuskus', ' un ', 'irmik', 'dried beans', 'dry lentils', 'uncooked',
];
export function isRawIngredientLike(candidate: { name?: string; category?: string }): boolean {
  const hay = ` ${foldText(`${candidate.name || ''} ${candidate.category || ''}`)} `;
  // "Mercimekli salata", "bulgurlu salata" gibi hazır ürünler ham malzeme değildir.
  if (/(salata|salad|salade|hazir|ready|cooked|pismis|kisir|tabule)/.test(hay)) return false;
  return RAW_INGREDIENT_TOKENS.some((token) => hay.includes(foldText(token)));
}

// Salata yoksa ikinci sıra: paketi açıp soğuk yenebilen hazır öğünler.
const COLD_READY_MEAL_TOKENS = [
  'sandwich', 'sandvic', 'wrap', 'durum', 'tortilla wrap', 'bagel', 'sushi', 'poke bowl', 'buddha bowl',
  'lunch box', 'kisir', 'tabule', 'tabbouleh', 'humus', 'hummus', 'pasta salad', 'makarna salatasi', 'meze',
];
export function isColdReadyMeal(candidate: { name?: string; category?: string; tags?: string[] }): boolean {
  if (isRawIngredientLike(candidate)) return false;
  const hay = foldText(`${candidate.name || ''} ${candidate.category || ''} ${(candidate.tags || []).join(' ')}`);
  return COLD_READY_MEAL_TOKENS.some((token) => textHasToken(hay, token))
    || (candidate.tags || []).some((tag) => ['en:sandwiches', 'en:wraps', 'en:sushi', 'en:hummus'].includes(String(tag).toLowerCase()));
}

export function candidateMatchesScannedType(scanned: {
  name?: string;
  category?: string;
  tags?: string[];
  ingredients?: string;
}, candidate: {
  name?: string;
  category?: string;
  tags?: string[];
  ingredients?: string;
}): boolean {
  const scannedFamily = detectProductFamily(scanned);

  // Gıda olmayan / ilaç-takviye-kimyasal adaylar gıda ürününe önerilmez
  // (ör. kabartma tozuna "… PHARMA CALCIUM BENZOATE").
  const scannedText = foldText(`${scanned.name || ''} ${scanned.category || ''}`);
  const candidateText = foldText(`${candidate.name || ''} ${candidate.category || ''}`);
  if (NON_FOOD_TOKENS.some((token) => textHasToken(candidateText, token) && !textHasToken(scannedText, token))) {
    return false;
  }

  // Kesin filtre: çikolata / fındık kreması / ezme ürünlerine ASLA reçel, marmelat veya meyve ezmesi önerilmez
  // (OFF'un geniş "spreads" etiketi bunları aynı grupta tutabiliyor).
  if (
    scannedFamily &&
    (scannedFamily === 'spread' || scannedFamily === 'chocolate' || scannedFamily === 'nut_butter') &&
    isJamLike(candidate)
  ) {
    return false;
  }
  const candidateFamily = detectProductFamily(candidate);

  if (scannedFamily) {
    if (candidateFamily) return candidateFamily === scannedFamily;
    const family = FAMILIES.find((item) => item.id === scannedFamily);
    const haystack = foldText(`${candidate.name || ''} ${candidate.category || ''} ${(candidate.tags || []).join(' ')}`);
    return Boolean(family?.tokens.some((token) => textHasToken(haystack, token)));
  }

  if (candidateFamily) return false;

  const scannedTokens = foldText(`${scanned.name || ''} ${scanned.category || ''}`)
    .split(' ')
    .filter((token) => token.length > 3 && !GENERIC_CATEGORY_NAMES.has(token));
  const candidateHay = foldText(`${candidate.name || ''} ${candidate.category || ''}`);
  return scannedTokens.some((token) => candidateHay.includes(token));
}

export function localNameSearchTerms(familyId: ProductFamilyId | null): string[] {
  if (familyId === 'chocolate') return ['cikolata', 'çikolata', 'chocolate', 'kakao'];
  if (familyId === 'chewing_gum') return ['sakız', 'sakiz', 'chewing gum', 'ciklet'];
  if (familyId === 'yogurt') return ['yoğurt', 'yogurt', 'yoghurt'];
  if (familyId === 'cheese') return ['peynir', 'cheese', 'fromage', 'labne'];
  if (familyId === 'chips') return ['cips', 'chips', 'crisps'];
  if (familyId === 'soft_drink') return ['kola', 'cola', 'gazoz'];
  if (familyId === 'ice_cream') return ['dondurma', 'ice cream'];
  if (familyId === 'cookies') return ['biskuvi', 'bisküvi', 'cookie', 'gofret'];
  if (familyId === 'spread') return ['findik kremasi', 'fındık kreması', 'kakaolu krem', 'hazelnut spread', 'chocolate spread'];
  if (familyId === 'nut_butter') return ['fistik ezmesi', 'fıstık ezmesi', 'peanut butter', 'tahin'];
  if (familyId === 'canned_meat') return ['konserve et', 'füme', 'fume', 'canned meat', 'dana füme', 'piliç füme', 'luncheon'];
  if (familyId === 'jam') return ['recel', 'reçel', 'jam', 'marmelat'];
  if (familyId === 'salad') return ['salata', 'salade', 'salad'];
  if (familyId === 'fat_spread') return ['margarin', 'margarine', 'tereyağı', 'tereyagi'];
  if (familyId === 'leavening') return ['kabartma tozu', 'baking powder', 'karbonat'];
  if (familyId === 'yeast') return ['maya', 'yeast'];
  return [];
}
