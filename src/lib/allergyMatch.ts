// Ortak alerjen eşleştirme (premium sonuç ve ücretsiz sonuç sayfaları).
// result/page.tsx'ten taşındı; mantık değiştirilmedi.

export const ALLERGY_KEYWORDS: Record<string, string[]> = {
  fish: ['fish','salmon','tuna','anchovy','seafood','cod','mackerel','sardine','trout','haddock','halibut','tilapia','caviar','roe','surimi','fish sauce'],
  shellfish: ['shrimp','crab','lobster','prawn','shellfish','mollusc','oyster','squid','calamari','scallop','mussel','clam','octopus','crawfish','krill','scampi'],
  gluten: ['gluten','wheat','flour','malt','barley','rye','oats','spelt','semolina','farina','graham','seitan','triticale',"brewer's yeast",'durum','einkorn','kamut','bulgur','couscous'],
  dairy: ['milk','dairy','cheese','butter','whey','lactose','cream','casein','yogurt','ghee','paneer','lactoglobulin','lactalbumin','nougat','curd','kefir','buttermilk'],
  peanuts: ['peanut','peanuts','arachis','goober','mandelonas','monkey nuts','groundnut'],
  tree_nuts: ['nut','almond','walnut','hazelnut','cashew','pecan','pistachio','macadamia','pine nut','brazil nut','marzipan','praline','gianduja'],
  eggs: ['egg','eggs','albumen','mayonnaise','meringue','ovalbumin','globulin','livetin','lysozyme','vitellin','surimi'],
  soy: ['soy','soybean','soya','tofu','edamame','lecithin','lecithins','lecithine','lecithines','lesitinleri','miso','natto','shoyu','tamari','tempeh','tvp'],
  sesame: ['sesame','tahini','benne','benniseed','gingelly','gomasio','halvah'],
  mustard: ['mustard','brassica'],
  celery: ['celery','celeriac'],
  sulfites: ['sulfite','sulphite','dioxide','e220','e221','e222','e223','e224','e225','e226','e227','e228','bisulfite','metabisulfite'],
  sugar: ['sugar','syrup','fructose','glucose','dextrose','sucrose','maltose','honey','molasses','agave','caramel','saccharose','galactose','maltodextrin','nectar','treacle','muscovado'],
  vegan: ['milk','dairy','cheese','butter','whey','egg','eggs','honey','meat','chicken','beef','pork','gelatin','gelatine','carmine','shellac','fish','salmon','tuna','anchovy','seafood','shrimp','isinglass','rennet','beeswax','lanolin','e120','e904'],
  vegetarian: ['meat','chicken','beef','pork','gelatin','gelatine','carmine','fish','salmon','tuna','anchovy','seafood','shrimp','rennet','isinglass','e120'],
};

export const ALLERGY_LABELS: Record<string, string> = {
  fish: 'Fish', shellfish: 'Shellfish', gluten: 'Gluten', dairy: 'Dairy', peanuts: 'Peanuts',
  tree_nuts: 'Tree Nuts', eggs: 'Eggs', soy: 'Soy', sesame: 'Sesame', mustard: 'Mustard',
  celery: 'Celery', sulfites: 'Sulfites', vegan: 'Not Vegan', vegetarian: 'Not Vegetarian',
  sugar: 'Sugar / Syrups',
};

export const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u',
};

export const normalizeAllergyText = (value: string): string =>
  String(value || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (char) => TURKISH_CHAR_MAP[char] || char)
    // Avrupa dillerindeki aksanlı harfler boşluğa dönmesin: "crème" → "creme", "Käse" → "kase".
    .replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const ALLERGY_ID_ALIASES: Record<string, string[]> = {
  fish: ['fish', 'balik', 'balık', 'baligi', 'balığı', 'baliklar', 'poisson', 'fisch', 'pesce', 'pescado', 'vis', 'peixe',
    // Tür adları: "Yaban Morina Yumurtası", "oeufs de cabillaud", "Thunfisch", "tonno" …
    'morina', 'havyar', 'somon', 'hamsi', 'ton baligi', 'uskumru', 'sardalya', 'levrek', 'cupra', 'alabalik', 'palamut', 'lufer', 'ringa',
    'cabillaud', 'morue', 'saumon', 'thon', 'anchois', 'maquereau', 'truite', 'hareng', 'colin', 'merlu', 'lieu noir',
    'kabeljau', 'hering', 'sardelle', 'sardellen', 'makrele', 'forelle', 'seelachs',
    'merluzzo', 'baccala', 'tonno', 'acciughe', 'acciuga', 'alici', 'sgombro', 'salmone',
    'bacalao', 'atun', 'anchoa', 'anchoas', 'boqueron', 'caballa', 'merluza', 'salmon',
    'kabeljauw', 'tonijn', 'zalm', 'ansjovis', 'makreel', 'haring',
    // Japon mutfağı: bonito (palamut) suyu / katsuobushi balıktır (Kewpie Yuzu sos).
    'bonito', 'katsuobushi', 'katsuo',
    // Endonezce / Malayca ("ikan" = balık)
    'ikan'],
  shellfish: ['shellfish', 'seafood', 'deniz urunu', 'deniz urunleri', 'deniz ürünü', 'deniz ürünleri', 'karides', 'yengec', 'yengeç',
    'crustaceans', 'crustacean', 'molluscs', 'mollusks', 'crustaces', 'krebstiere', 'crostacei', 'crustaceos', 'schaaldieren', 'udang'],
  gluten: ['gluten', 'bugday', 'buğday', 'wheat', 'arpa', 'cavdar', 'yulaf', 'irmik',
    'ble', 'froment', 'orge', 'seigle', 'avoine', 'epeautre',
    'weizen', 'gerste', 'roggen', 'hafer', 'dinkel',
    'frumento', 'grano', 'orzo', 'segale', 'avena', 'farro',
    'trigo', 'cebada', 'centeno', 'espelta',
    'tarwe', 'gerst', 'rogge', 'haver', 'spelt', 'tarwebloem', 'tarwemeel'],
  dairy: ['dairy', 'milk', 'sut', 'süt', 'sut urunu', 'süt ürünü', 'sut urunleri', 'süt ürünleri', 'lactose', 'laktoz',
    'sut tozu', 'tereyagi', 'peynir', 'peynir alti suyu', 'peyniralti suyu', 'krema', 'yogurt', 'kazein',
    'lait', 'beurre', 'creme', 'fromage', 'lactoserum', 'babeurre', 'caseinate', 'caseine',
    'milch', 'butter', 'sahne', 'kase', 'molke', 'laktose', 'buttermilch', 'rahm', 'quark',
    'latte', 'burro', 'panna', 'formaggio', 'siero di latte', 'lattosio',
    'leche', 'mantequilla', 'nata', 'queso', 'suero de leche', 'lactosa',
    'melk', 'boter', 'room', 'kaas', 'wei', 'weipoeder', 'lactose', 'leite', 'manteiga', 'queijo', 'soro de leite', 'susu', 'fløte', 'fløde', 'grädde', 'flote', 'flode', 'gradde'],
  // Türkçede tek başına "fıstık" hem yer fıstığı hem Antep fıstığı olabilir: ikisine de sayılır.
  peanuts: ['peanuts', 'peanut', 'yer fistigi', 'yer fıstığı', 'yerfistigi', 'fistik',
    'arachide', 'arachides', 'cacahuete', 'cacahuetes', 'erdnuss', 'erdnusse', 'arachidi', 'cacahuate', 'pinda', 'pindas', 'amendoim', 'kacang tanah'],
  tree_nuts: ['tree nuts', 'tree nut', 'tree_nuts', 'treenuts', 'nuts', 'nut', 'kuruyemis', 'kuruyemiş', 'sert kabuklu yemiş', 'sert kabuklu yemişler', 'kabuklu yemiş', 'kabuklu yemişler', 'findik', 'fındık', 'badem', 'almond', 'hazelnut',
    'hazelnuts', 'almonds', 'walnuts', 'cashews', 'pistachios', 'ceviz', 'antep fistigi', 'kaju', 'fistik',
    'noisette', 'noisettes', 'amande', 'amandes', 'noix', 'pistache', 'pistaches', 'fruits a coque',
    'haselnuss', 'haselnusse', 'mandel', 'mandeln', 'walnuss', 'nusse', 'schalenfruchte', 'pistazie', 'pistazien',
    'nocciola', 'nocciole', 'mandorla', 'mandorle', 'noce', 'noci', 'pistacchio', 'pistacchi', 'frutta a guscio',
    'avellana', 'avellanas', 'almendra', 'almendras', 'nuez', 'nueces', 'pistacho', 'pistachos', 'frutos de cascara',
    'frutos con cascara', 'frutos secos de cascara', 'frutos de casca rija', 'fructe cu coaja', 'orzechy',
    'hazelnoot', 'hazelnoten', 'amandel', 'amandelen', 'walnoot', 'noten', 'avela', 'amendoa'],
  eggs: ['eggs', 'egg', 'yumurta', 'oeuf', 'oeufs', 'ei', 'eier', 'eigelb', 'eiweiss', 'vollei', 'uovo', 'uova',
    'huevo', 'huevos', 'eieren', 'eidooier', 'ovo', 'ovos'],
  soy: ['soy', 'soya', 'soybean', 'soybeans', 'soya fasulyesi', 'soja', 'soia', 'sojabonen', 'sojabohnen', 'kedelai'],
  sesame: ['sesame', 'susam', 'sesame seeds', 'sesam', 'sesamo', 'sesamzaad', 'gergelim'],
  mustard: ['mustard', 'hardal', 'moutarde', 'senf', 'senape', 'mostaza', 'mosterd', 'mostarda'],
  celery: ['celery', 'kereviz', 'celeri', 'sellerie', 'sedano', 'apio', 'selderij', 'aipo', 'telina'],
  sulfites: ['sulfites', 'sulfite', 'sulfit', 'sulfitler', 'sulphites', 'sulphur dioxide and sulphites', 'sulfur dioxide'],
  vegan: ['vegan'],
  vegetarian: ['vegetarian', 'vejetaryen'],
  sugar: ['sugar', 'seker', 'şeker'],
};

// İçindekiler metninde, profildeki aktif alerjenin tetikleyici bileşenlerini vurgulamak için çok dilli terimler.
export const ALLERGEN_HIGHLIGHT_TERMS: Record<string, string[]> = {
  gluten: [
    'gluten', 'buğday', 'buğday unu', 'buğday nişastası', 'buğday proteini', 'buğday gluteni', 'arpa', 'arpa maltı', 'malt',
    'yulaf', 'çavdar', 'kavuz', 'irmik', 'bulgur', 'kuskus', 'spelt', 'wheat', 'wheat flour', 'barley', 'rye', 'oats', 'oat',
    'semolina', 'durum', 'couscous', 'weizen', 'blé', 'trigo', 'grano', 'frumento', 'trigo', 'пшеница', 'ячмень', 'рожь', '小麦',
  ],
  dairy: [
    'süt', 'süt tozu', 'yağsız süt tozu', 'peynir altı suyu', 'peynir altı suyu tozu', 'laktoz', 'tereyağı', 'krema', 'yoğurt',
    'kazein', 'milk', 'milk powder', 'skimmed milk', 'whey', 'whey powder', 'lactose', 'casein', 'butter', 'cream', 'cheese', 'lait',
    'leche', 'milch', 'latte',
  ],
  eggs: ['yumurta', 'yumurta tozu', 'egg', 'eggs', 'egg white', 'egg yolk', 'albumin', 'oeuf', 'huevo', 'ei'],
  peanuts: ['yer fıstığı', 'fıstık', 'peanut', 'peanuts', 'arachide', 'cacahuète', 'cacahuete'],
  tree_nuts: [
    'fındık', 'badem', 'ceviz', 'antep fıstığı', 'kaju', 'hazelnut', 'hazelnuts', 'almond', 'almonds', 'walnut', 'cashew',
    'pistachio', 'pecan', 'macadamia', 'nuts', 'noisette', 'avellana', 'haselnuss',
    'sert kabuklu yemiş', 'sert kabuklu yemişler', 'kabuklu yemiş', 'kabuklu yemişler',
  ],
  soy: ['soya', 'soya lesitini', 'soy', 'soy lecithin', 'soybean', 'soja', 'soia'],
  fish: ['balık', 'fish', 'anchovy', 'hamsi', 'ton balığı', 'tuna', 'poisson', 'pescado', 'fisch'],
  shellfish: ['karides', 'yengeç', 'ıstakoz', 'midye', 'kalamar', 'shrimp', 'prawn', 'crab', 'lobster', 'shellfish', 'mussel', 'squid'],
  sesame: ['susam', 'tahin', 'sesame', 'tahini', 'sésame', 'sésamo'],
  mustard: ['hardal', 'mustard', 'moutarde', 'senf', 'mostaza'],
  celery: ['kereviz', 'celery', 'céleri', 'apio', 'sellerie'],
  lupin: ['acı bakla', 'lupin', 'lupine'],
  sulfites: ['sülfit', 'sülfitler', 'sulfite', 'sulfites', 'sulphite', 'sodium metabisulfite', 'sulfit'],
};

export const getCanonicalAllergyIds = (value: string): string[] => {
  const normalized = normalizeAllergyText(value);
  if (!normalized) return [];

  if (normalized === 'seafood') return ['fish', 'shellfish'];

  const tokens = normalized.split(' ');
  const matches: string[] = [];
  Object.entries(ALLERGY_ID_ALIASES).forEach(([id, aliases]) => {
    const normalizedAliases = [
      id,
      ALLERGY_LABELS[id] || '',
      ...(ALLERGY_KEYWORDS[id] || []),
      ...aliases,
    ].map(normalizeAllergyText).filter(Boolean);

    if (normalizedAliases.some((alias) =>
      normalized === alias || (alias.includes(' ') ? normalized.includes(alias) : tokens.includes(alias))
    )) {
      matches.push(id);
    }
  });

  // "nl:Weizenmehl", "en:Buttermilchpulver" gibi birleşik/yerel kelimeli OFF etiketleri.
  if (matches.length === 0) {
    for (const id of Object.keys(ALLERGY_ID_ALIASES)) {
      if (!['vegan', 'vegetarian', 'sugar'].includes(id) && textContainsAllergy(id, normalized)) matches.push(id);
    }
  }

  return Array.from(new Set(matches));
};

// Alerjen kelimesi içeren ama o alerjeni İÇERMEYEN ifadeler (normalize edilmiş):
// "kakao yağı / cocoa butter" süt değildir, "hindistan cevizi sütü" süt değildir,
// "glutensiz / gluten free" gluten içermez, "karabuğday / grano saraceno" buğday değildir.
const NON_ALLERGEN_PHRASES: Record<string, string[]> = {
  // Balık yumurtası (havyar, tarama) yumurta alerjeni değildir; balık alerjeni ayrıca yakalanır.
  eggs: [
    'balik yumurtasi', 'morina yumurtasi', 'yaban morina yumurtasi', 'mersin baligi yumurtasi', 'somon yumurtasi',
    'kefal yumurtasi', 'fish roe', 'fish eggs', 'cod roe', 'salmon roe', 'oeufs de poisson', 'oeufs de cabillaud',
    'oeufs de saumon', 'oeufs de lompe', 'uova di pesce', 'huevas', 'huevas de bacalao', 'fischrogen', 'rogen', 'kuitenrogen',
  ],
  // Amonyum-sülfit karameli (E150d) bir renklendiricidir; "siarczynowy" (Lehçe), "sulphite" sözcüğü sülfit alerjeni demek değildir (Crazy Wolf):
  // sülfit alerjeni kaynağı ayrıca "sülfit / dioxide / metabisülfit" olarak yazılır.
  sulfites: [
    'szulfitos ammonias karamell', 'szulfitos ammoniumos karamell', 'amoniakalno siarczynowy', 'amoniakalno siarczynow', 'sulphite ammonia caramel', 'sulfite ammonia caramel', 'ammonia sulphite caramel', 'ammonia sulfite caramel',
    'caramel au sulfite d ammonium', 'caramelo de sulfito amonico', 'ammoniumsulfit zuckerkulor', 'ammoniak sulfit zuckerkulor',
    'amonyum sulfitli karamel', 'amonyak sulfitli karamel', 'amonyum sulfit karamel', 'karamel amonyum sulfit',
  ],
  dairy: [
    'cocoa butter', 'cacao butter', 'kakao yagi', 'kakaobutter', 'beurre de cacao', 'burro di cacao', 'manteca de cacao',
    'cacaoboter', 'manteiga de cacau', 'shea butter', 'karite', 'peanut butter', 'nut butter', 'almond butter',
    'coconut milk', 'coconut cream', 'hindistan cevizi kremasi', 'hindistancevizi kremasi', 'hindistan cevizi krema', 'kokoskraem', 'kokosgraedde', 'kookoskerma', 'kokosgradde', 'hindistan cevizi sutu', 'lait de coco', 'creme de coco', 'kokosmilch',
    'latte di cocco', 'leche de coco', 'kokosmelk', 'almond milk', 'oat milk', 'soy milk', 'soya milk', 'rice milk',
    'cream of tartar', 'creme de marrons', 'milk thistle', 'butternut',
    'lactic acid', 'juustokumina', 'kwas mlekowy', 'kyselina mlecna', 'mlecna kyselina', 'mliecna kyselina', 'kyselina mliecna', 'maitohappo', 'mjolksyra', 'melkesyre', 'maelkesyre', 'tejsav', 'milchsaure', 'acide lactique', 'acido lattico', 'acido lactico', 'melkzuur', 'laktik asit',
  ],
  gluten: [
    // "bran" (kepek) anahtarı Almanca/Hollandaca damıtılmış sirke ve brendi kelimelerinin başında eşleşiyordu.
    'branntwein', 'brandewijn', 'brandy',
    // Genel "flour/un" kelimesi glutensiz unları da yakalıyordu.
    'rice flour', 'corn flour', 'maize flour', 'almond flour', 'coconut flour', 'potato flour', 'chickpea flour',
    'buckwheat flour', 'soy flour', 'soya flour', 'tapioca flour', 'cassava flour', 'pea flour', 'lentil flour',
    'quinoa flour', 'sorghum flour', 'millet flour', 'gluten free flour', 'gluten-free flour',
    // Guar zamkı unu (E412) kıvam artırıcıdır, tahıl unu değil.
    'guar unu', 'guar tohumu unu', 'guarkjernemel', 'guarkernmehl',
    'gluten freee', 'gluten fre', 'gluten free', 'gluten-free', 'glutenfrei', 'sans gluten', 'senza glutine', 'sin gluten', 'glutenvrij', 'glutensiz',
    // "İçermez" beyanları: "NÃO CONTÉM GLÚTEN" (Brezilya'da zorunlu ibare), "does not contain gluten" …
    'nao contem gluten', 'sem gluten', 'no contiene gluten', 'ne contient pas de gluten', 'does not contain gluten', 'contains no gluten',
    'ohne gluten', 'enthalt kein gluten', 'non contiene glutine', 'gluten icermez', 'gluten icermemektedir', 'bez glutenu',
    // Portekizce "branca/branco" (beyaz: "pimenta branca", "chocolate branco") "bran" (kepek) değildir.
    'branca', 'branco', 'brancas', 'brancos',
    'buckwheat', 'karabugday', 'ble noir', 'sarrasin', 'grano saraceno', 'trigo sarraceno', 'buchweizen', 'boekweit',
    // Türkçe glutensiz unlar ("Mısır Unu", "Pirinç Unu"): genel "un/unu" kelimesi bunları yakalamasın.
    'cornflour', 'cornmeal', 'ricemeal', 'millet unu', 'dari unu', 'sorgum unu', 'teff unu',
    'misir unu', 'pirinc unu', 'soya unu', 'patates unu', 'nohut unu', 'badem unu', 'hindistan cevizi unu',
    'karabugday unu', 'kinoa unu', 'tapyoka unu', 'mercimek unu', 'bezelye unu', 'keciboynuzu unu', 'keciboynuzu tohumu unu', 'karob tohumu unu', 'carob tohumu unu', 'harnup tohumu unu', 'manyok unu',
    // Keçiboynuzu çekirdeği unu (E410) kıvam artırıcıdır, tahıl unu değil.
    'farine de graines de caroube', 'carob bean gum', 'carob gum', 'locust bean gum', 'johannisbrotkernmehl', 'farina di semi di carrube', 'harina de semilla de algarrobo',
    // Hardal unu (öğütülmüş hardal tohumu) tahıl unu değildir; hardal alerjeni ayrıca yakalanır.
    'hardal unu', 'mustard flour', 'senfmehl', 'farine de moutarde', 'farinha de mostarda', 'harina de mostaza', 'farina di senape',
    // Şeker alkolleri / şekerler: adlarındaki "malt" arpa maltı değildir.
    // Soya/mısır kepeği (soy bran, corn bran) buğday kepeği değildir; Türkçe "arpacık (soğan)" arpa değil, şalottur (Schär, Mutti).
    'soy bran', 'soybean bran', 'soya kepegi', 'soya kepeği', 'corn bran', 'misir kepegi', 'mısır kepeği', 'sojakleie', 'son de soja', 'salvado de soja',
    'arpacik', 'arpacık',
    // Mısır irmiği (corn semolina / sémola de maíz) buğday irmiği değildir.
    'misir semolina', 'misir irmigi', 'corn semolina', 'maize semolina', 'semola di mais', 'semoule de mais', 'semola de maiz', 'maisgrie', 'maisgriess', 'milho semolina',
    // İtalyanca "maltodestrine" ve bozuk OCR "maltodet": maltodekstrindir, arpa maltı değil (Tic Tac, Vivident).
    'maltod',
    'maltitol', 'isomalt', 'maltodekstrin', 'maltodextrin', 'maltodern', 'maltodexrin', 'maltodextin', 'maltodextr', 'maltodex', 'maltodekst', 'malto dextin', 'malto dextr', 'malto dekst', 'malto dex', 'maltodextrine', 'rice bran', 'ricebran', 'pirinc kepegi', 'rice-bran', 'maltose', 'maltoz', 'maltol',
  ],
  tree_nuts: [
    // Kola cevizi (kola özü, kolalı içecekler) alerjen listelerindeki kuruyemişlerden değildir.
    'kola cevizi', 'kola nut', 'cola nut', 'noz de cola', 'noix de kola', 'noix de cola', 'nuez de cola', 'noce di cola', 'kolanuss',
    'nutmeg', 'coconut', 'muscade', 'noix de coco', 'noce di cocco', 'nuez moscada', 'nuez de coco', 'kokosnuss', 'muskatnuss',
    // Muskat (küçük hindistan cevizi) kuruyemiş değildir.
    'muskat cevizi', 'muskat', 'galka muszkatolowa', 'noz moscada',
    // Çeviri bazen "nutmeg" (muskat) için "hindistancevizi cevizi" yazıyor (Wai Wai): ikinci "ceviz" kuruyemiş değildir.
    // Uzun ifade kısa olandan ÖNCE silinmeli (yoksa "hindistancevizi" gidip "cevizi" kalır).
    'hindistancevizi cevizi', 'hindistan cevizi cevizi',
    // "Hindistan cevizi" (bitişik de yazılır) içindeki "ceviz" kuruyemiş değildir.
    'hindistan cevizi', 'hindistancevizi', 'hindistan cevizli', 'hindistancevizli', 'hindistan ceviz', 'hindistanceviz',
    // Kajun (Cajun) baharatı/biberi: "kaju" (kaşu fıstığı) ile başlıyor ama kuruyemiş değil.
    'kajun', 'cajun',
  ],
};
// Almanca/Hollandaca birleşik kelimeler ("Vollmilchpulver", "Weizenmehl", "Haselnüsse"):
// bu kökler kelimenin İÇİNDE de aranır (yukarıdaki istisnalar önce silinir).
const COMPOUND_STEMS: Record<string, string[]> = {
  dairy: ['milch', 'molke', 'laktose', 'sahne', 'melkpoeder', 'magermelk', 'volle melk', 'weipoeder'],
  gluten: ['weizen', 'gerste', 'roggen', 'dinkel', 'tarwe'],
  tree_nuts: ['haselnu', 'walnu', 'mandeln', 'pistazie', 'hazelno', 'cashew'],
  peanuts: ['erdnu'],
  eggs: ['eigelb', 'eiweiss', 'vollei', 'eipulver'],
  soy: ['sojabohne', 'sojalecithin', 'sojamehl', 'sojaeiweiss'],
  fish: ['thunfisch', 'lachs', 'fischsauce', 'fischgelatine'],
  // "Sodyum metabisülfit", "metabissulfito de sódio", "disolfito", "pirosiarczyn", "dioxyde de soufre"
  sulfites: ['sulfit', 'sulphit', 'solfit', 'sulfiet', 'pirosiarczyn', 'dioxido de azufre', 'anhidrido sulfuroso',
    'dioxyde de soufre', 'anhydride sulfureux', 'schwefeldioxid', 'anidride solforosa', 'diossido di zolfo', 'dioxido de enxofre',
    'zwaveldioxide', 'kukurt dioksit', 'сульфит', 'сульфіт', 'диоксид серы'],
};

function stripPhrases(normalizedText: string, phrases: string[]): string {
  let out = ` ${normalizedText} `;
  for (const phrase of phrases) {
    const needle = normalizeAllergyText(phrase);
    if (needle) out = out.split(` ${needle} `).join(' ').split(needle).join(' ');
  }
  return out.replace(/\s+/g, ' ').trim();
}

// Glutenli tahıl adları (ham metin, küçük harf, aksanlı/aksansız).
const GLUTEN_GRAIN_RE = /(bu[gğ]day|wheat|bl[eé]|froment|weizen|trigo|frumento|grano|tarwe|arpa|barley|orge|gerste|cebada|orzo|gerst|[cç]avdar|rye|seigle|roggen|centeno|segale|rogge|yulaf|oat|avoine|hafer|avena|haver|spelt|epeautre|dinkel|farro|kamut|irmik|semolina|semoule|bulgur|gluten(?!\s*-?\s*(free|fre|frei|siz))|seitan|malt(?!o|i))/i;

/**
 * "Un (Mısır %16, Teff %13,7, Pirinç %9,1)": genel "un / flour / farine / Mehl" kelimesinin
 * hangi tahıldan olduğu parantezde yazılmış ve aralarında glutenli tahıl yoksa genel kelime
 * silinir (parantez içi kalır). Normalize etmeden önce, ham metne uygulanır.
 */
export function stripGlutenFreeQualifiedFlour(text: string): string {
  return String(text || '').replace(
    /(^|[^\p{L}])(un|unu|flour|farine|mehl|harina|farinha|meel)\s*[([]([^)\]]{1,200})[)\]]/giu,
    (match, lead: string, _word: string, inner: string) => (GLUTEN_GRAIN_RE.test(inner) ? match : `${lead}(${inner})`),
  )
    // Türkçe "<X> unu": X tahıl değilse ("fındık unu", "nohut unu", "hindistancevizi unu") gluten değildir.
    .replace(/(^|[^\p{L}])(\p{L}+)\s+unu(?!\p{L})/giu, (match, lead: string, word: string) => (
      GLUTEN_GRAIN_RE.test(word) || /^(tam|beyaz|kepekli|ekmeklik|b[öo]reklik|bisk[üu]vilik|pastal[ıi]k|kek|galeta|ekmek|kraker|simit)$/iu.test(word) ? match : `${lead}${word}`
    ));
}

/** Normalize edilmiş metinden bu alerjen için istisna ifadelerini ("kakao yağı", "mısır unu" …) siler. */
export function stripNonAllergenPhrases(allergyId: string, normalizedText: string): string {
  return stripPhrases(normalizedText, NON_ALLERGEN_PHRASES[allergyId] || []);
}

// "Mayonez aromalı / sabor maionese / mayonnaise flavour" cips aromadır, mayonez değil: yumurta yalnızca
// içindekilerde yumurta geçiyorsa sayılır (Doritos Dinamita Maionese Chipotle).
const MAYO_FLAVOUR_RE = /(sabor|saveur|gusto|geschmack|smaku|flavou?r(ed)?)( (a|de|al|alla|à|la|z))? (maionese|mayonesa|mayonnaise|mayonez|majonez\w*)|(maionese|mayonesa|mayonnaise|mayonez|majonez) ((ve|and|e|y|et|und) [a-z]+( [a-z]+){0,2} )?(flavou?r\w*|aroma\w*|sabor)/g;
export const stripMayonnaiseFlavour = (normalizedText: string): string => normalizedText.replace(MAYO_FLAVOUR_RE, ' ');

export const textContainsAllergy = (allergyId: string, text: string): boolean => {
  const base = normalizeAllergyText(allergyId === 'gluten' ? stripGlutenFreeQualifiedFlour(text) : text);
  const normalized = allergyId === 'eggs' ? stripMayonnaiseFlavour(base) : base;
  const withoutLecithin = allergyId === 'soy' ? stripNonSoyLecithin(normalized) : normalized;
  const normalizedText = stripPhrases(withoutLecithin, NON_ALLERGEN_PHRASES[allergyId] || []);
  if (!normalizedText) return false;
  if ((COMPOUND_STEMS[allergyId] || []).some((stem) => normalizedText.includes(stem))) return true;

  const aliases = [
    allergyId,
    ALLERGY_LABELS[allergyId] || '',
    ...(ALLERGY_KEYWORDS[allergyId] || []),
    ...(ALLERGY_ID_ALIASES[allergyId] || []),
  ].map(normalizeAllergyText).filter(Boolean);

  return aliases.some((alias) => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|\\s)${escaped}(\\s|$)`).test(normalizedText);
  });
};

// "İz miktarda … içerebilir" / "may contain traces of …" ifadeleri: ürünün
// tarifinde olmayan, üretim hattından bulaşabilecek alerjenler. Bunlar
// içindekiler listesindeki alerjenlerle aynı şekilde gösterilmemeli.
// Cümle içinde ifadenin başladığı yerden itibaren kısım "iz" sayılır; öncesi asıl içeriktir.
const TRACE_START_PHRASES = [
  // Fransızca / Almanca / Felemenkçe / İspanyolca / İtalyanca / Çekçe "iz" ifadelerinin diğer yazılışları (Product audit #8: 22 üründe iz → içerir).
  'traces eventuelle', 'trace eventuelle', 'pourrait contenir', 'peut egalement contenir', 'peut aussi contenir',
  'atelier qui utilise', 'atelier qui manipule', 'atelier utilisant', 'atelier manipulant',
  'hergestellt in einem betrieb', 'hergestellt in einer anlage', 'in einem betrieb hergestellt', 'in einer anlage hergestellt',
  'bevat mogelijk', 'geproduceerd in een fabriek', 'geproduceerd in een bedrijf',
  'produced on equipment', 'may be present', 'elaborado en una fabrica', 'elaborado en un taller',
  'prodotto in uno stabilimento', 'prodotto in un laboratorio', 'puo essere presente',
  'muze obsahovat', 'mozna obsahovat', 'moze obsahovat',
  // Sırpça / Hırvatça / Boşnakça / Slovence / Bulgarca
  'moze sadrzati', 'moze da sadrzi', 'moze sadrzavati', 'lahko vsebuje', 'може да съдържа',
  'nyomokban', 'tartalmazhat',
  'iz miktarda', 'eser miktarda',
  'may contain', 'traces of', 'made in a factory', 'made in a facility', 'produced in a factory',
  'manufactured in a', 'manufactured on', 'produced on shared', 'made on equipment',
  'kan sporen', 'sporen van', 'kann ebenfalls', 'fabrique dans un atelier', 'fabrique dans une usine',
  'peut contenir', 'contient eventuellement', 'contient éventuellement', 'traces de', 'kann spuren', 'spuren von', 'kann enthalten',
  'puede contener', 'trazas de', 'può contenere', 'puo contenere', 'tracce di',
  'pode conter', 'vestígios de', 'vestigios de',
  // Rusça/Ukraynaca ("üretimde kullanılmadı ama bulunabilir"), Lehçe, Rumence, Yunanca (aksanlar atılmış hâliyle)
  'может содержать', 'могут содержаться', 'при производстве не использовались', 'може містити',
  'moze zawierac', 'poate contine', 'ενδεχεται να περιεχει', 'μπορει να περιεχει',
];

/** İçindekiler metnini asıl içerik ve "iz miktarda içerebilir" kısmına ayırır. */
const TRACE_ALLERGY_IDS = ['gluten', 'dairy', 'eggs', 'peanuts', 'tree_nuts', 'soy', 'fish', 'shellfish', 'sesame', 'mustard', 'celery', 'lupin', 'sulfites'];

/**
 * Cümle sonundaki "X, Y ve Z içerebilir" kısmının başladığı yer; yoksa -1.
 * Fiilden hemen önceki öğe bir bağlaç (ve / and / et / und / diğer / other) içermeli ve
 * geriye doğru alınan her öğe kısa (≤ 5 kelime) bir alerjen adı olmalı. Böylece içerik
 * listesinin sonundaki gerçek malzemeler uyarıya taşınmaz.
 */
function trailingTraceRunStart(sentence: string, lower: string, verbAt: number): number {
  if (lower.slice(verbAt).replace(/[^a-z]/g, '').length > 20) return -1;
  const head = sentence.slice(0, verbAt);
  const items = head.split(',');
  if (items.length < 2) return -1;
  const last = items[items.length - 1].toLocaleLowerCase('tr-TR').replace(/ı/g, 'i');
  if (!/\b(ve|and|et|und|y|e|diger|diğer|other|autres|andere|otros|altri)\b/.test(last)) return -1;
  const isAllergenItem = (item: string) => item.trim().split(/\s+/).length <= 5
    && TRACE_ALLERGY_IDS.some((id) => textContainsAllergy(id, item));
  let start = items.length;
  let colonShift = 0;
  for (let i = items.length - 1; i >= 1; i -= 1) {
    if (!isAllergenItem(items[i])) {
      // "…aroma vericisi Alerjen Uyarısı: Hardal, susam … içerebilir": uyarı etiketi (iki nokta) ilk alerjen
      // adına yapışık geldiğinde öğe "Alerjen Uyarısı: Hardal" olur ve kısa-öğe kuralını aşar (Keskinoğlu:
      // hardal "içerir" sanılıyordu). İki noktadan sonrası alerjen adıysa uyarı oradan başlar.
      const colon = items[i].lastIndexOf(':');
      if (colon >= 0 && isAllergenItem(items[i].slice(colon + 1))) {
        start = i;
        colonShift = colon + 1;
      }
      break;
    }
    start = i;
    colonShift = 0;
  }
  if (start === items.length) return -1;
  // Öğenin metindeki konumu (virgülden sonraki boşluk dahil değil).
  const offset = items.slice(0, start).join(',').length + 1 + colonShift;
  return offset + (sentence.slice(offset).length - sentence.slice(offset).trimStart().length);
}

/**
 * "may contain" ifadesi bir parantezin içinde başlıyorsa ("vegetable fat (may contain one or more of: coconut, palm),
 * desiccated coconut (sulfite), …") uyarı yalnızca o parantez kapanana kadar sürer; listenin geri kalanı içeriktir.
 * Parantez dışında başlıyorsa ya da kapanmıyorsa -1 (eski davranış: cümlenin sonuna kadar uyarı).
 */
function closingParenOfTrace(sentence: string, at: number): number {
  let depth = 0;
  for (let i = 0; i < at; i += 1) {
    if (sentence[i] === '(') depth += 1;
    else if (sentence[i] === ')') depth = Math.max(0, depth - 1);
  }
  if (depth <= 0) return -1;
  let d = depth;
  for (let i = at; i < sentence.length; i += 1) {
    if (sentence[i] === '(') d += 1;
    else if (sentence[i] === ')') {
      d -= 1;
      if (d < depth) return i;
    }
  }
  return -1;
}

/**
 * Tesis/mutfak çapraz bulaşma cümleleri ("produced in a kitchen that also processes nuts", "manufacturado en una planta que
 * también procesa productos con sulfitos"). Sabit ifadeyle bulunamaz: fiil sonda. Bu cümleden sonra aynı cümlede "contains /
 * contiene / içerir" gibi gerçek bir içerik bildirimi varsa kesilmez (soya ve buğday "içerir" olarak kalmalı).
 */
const FACILITY_TRACE_RE = /(?<![a-z])(?:produced|made|manufactured|processed|packed|prepared|packaged)\s+(?:in|at|on)\s+(?:an?\s+|the\s+)?(?:kitchen|facility|factory|plant|premises)s?\s+(?:that|which|where)\s+(?:also\s+)?(?:process|handle|use|produce|manufacture)\w*|(?<![a-z])(?:manufacturado|elaborado|fabricado|producido|procesado|envasado)\s+en\s+(?:una|la|un|el)?\s*(?:planta|fabrica|instalacion(?:es)?|establecimiento)\s+(?:que|donde)\s+(?:tambien\s+)?(?:procesa|maneja|manipula|utiliza|elabora|produce)\w*|(?<![a-z])(?:produzido|fabricado|elaborado|processado)\s+em\s+(?:uma|a)?\s*(?:fabrica|planta|instalacao|instalacoes)\s+(?:que|onde)\s+(?:tambem\s+)?(?:processa|manipula|utiliza|produz)\w*/;
const REAL_CONTENT_STATEMENT_RE = /(?<![a-z])(?:contains|contiene|contem|enthalt|enthaelt|contient|icerir|contine|zawiera)(?![a-z])/;

export function splitTraceText(text: string): { main: string; traces: string } {
  const sentences = String(text || '').split(/(?<=[.;!])\s+|\n+/);
  const main: string[] = [];
  const traces: string[] = [];
  sentences.forEach((sentence, index) => {
    // "Iz"/"Içerebilir" gibi büyük I ile yazılan Türkçe etiketler için ı → i.
    // Aksanlar da atılır ("fabriqué" → "fabrique"); hazır (tek karakter) aksanlı harflerde uzunluk değişmez.
    const lower = sentence.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const positions = TRACE_START_PHRASES.map((p) => lower.indexOf(p)).filter((i) => i >= 0);
    // "Kann Soja enthalten" / "Kan soja bevatten": fiil sonda olduğu için sabit ifadeyle bulunamaz.
    const verbFinal = lower.search(/(?<![a-z])(?:kann|kan|kunnen)\s+[^.;]{0,60}?(?<![a-z])(?:enthalten|bevatten)(?![a-z])/);
    if (verbFinal >= 0) positions.push(verbFinal);
    const facility = lower.search(FACILITY_TRACE_RE);
    if (facility >= 0 && !REAL_CONTENT_STATEMENT_RE.test(lower.slice(facility))) positions.push(facility);
    if (positions.length > 0) {
      const at = Math.min(...positions);
      const close = closingParenOfTrace(sentence, at);
      if (close >= 0) {
        main.push(sentence.slice(0, at) + sentence.slice(close));
        traces.push(sentence.slice(at, close));
      } else {
        main.push(sentence.slice(0, at));
        traces.push(sentence.slice(at));
      }
    } else {
      // "…, Tuz, İçinde Yumurta, Fındık, Susam Bulunabilir": aynı cümlede (nokta olmadan)
      // "içinde … bulunabilir/içerebilir". Başlangıç fiile en fazla 100 karakter uzakta olmalı.
      const verbAt = lower.search(/icerebilir|bulunabilir/);
      const startAt = verbAt > 0 ? lower.lastIndexOf('icinde ', verbAt) : -1;
      if (startAt >= 0 && verbAt - startAt <= 100) {
        main.push(sentence.slice(0, startAt));
        traces.push(sentence.slice(startAt));
      } else if (index === 0 && verbAt > 0 && trailingTraceRunStart(sentence, lower, verbAt) >= 0) {
        // "…, Aroma, Badem, Fıstık Ve Diğer Kuruyemişler İçerebilir": çeviri cümle sonundaki
        // noktayı virgüle çevirmiş. Fiilden geriye doğru yalnızca alerjen adlarından oluşan
        // ve "ve / diğer" bağlacıyla biten kısa öğeler uyarıya aittir.
        const runStart = trailingTraceRunStart(sentence, lower, verbAt);
        main.push(sentence.slice(0, runStart));
        traces.push(sentence.slice(runStart));
      } else if (index > 0 && verbAt >= 0) {
        // "Fındık ve süt içerebilir." gibi ayrı bir cümle (ilk cümle asla değil:
        // içindekiler listesinin kendisi olabilir).
        traces.push(sentence);
      } else {
        main.push(sentence);
      }
    }
  });
  return { main: main.join(' '), traces: traces.join(' ') };
}

/**
 * Alerjen YALNIZCA "iz miktarda içerebilir" kısmında geçiyorsa true.
 * İçindekiler metni yoksa veya alerjen asıl içerikte geçiyorsa false (güvenli taraf).
 */
export function isTraceOnlyAllergen(allergyId: string, ingredientsText: string): boolean {
  const { main, traces } = splitTraceText(ingredientsText);
  if (!traces) return false;
  return textContainsAllergy(allergyId, traces) && !textContainsAllergy(allergyId, main);
}

// Lesitin tek başına soya demek değildir: ayçiçek / kolza / yumurta lesitini
// soya alerjeni içermez. Kaynağı soya dışı olarak yazılmış lesitinler,
// soya taramasından önce metinden çıkarılır ("Emülgatör (Ayçiçek Lesitini)").
const NON_SOY_LECITHIN_SOURCES =
  '(?:sunflower|rapeseed|canola|rape|egg|aycicek|aycicegi|gunescicegi|gunes cicegi|kanola|kolza|yumurta|tournesol|colza|sonnenblumen|raps|girasol|girasole|uovo|huevo|oeuf|ovo)';
// Normalize sonrası "lécithine" → "l cithine" olur.
const LECITHIN_WORD = '(?:lecithins?|lesitin(?:ler(?:i)?|i)?|lecithine?s?|l cithines?|lezithine?|lecitina|lecitine)';
const NON_SOY_LECITHIN_RE = new RegExp(
  `${NON_SOY_LECITHIN_SOURCES}(?: (?:seed|tohumu|yagi|oil))? ?${LECITHIN_WORD}`
  + `|${LECITHIN_WORD} (?:from |de |di |aus |dan |den )?${NON_SOY_LECITHIN_SOURCES}`,
  'g',
);

/** Normalize edilmiş metinden soya dışı kaynaklı lesitinleri siler. */
export function stripNonSoyLecithin(normalizedText: string): string {
  return normalizedText.replace(NON_SOY_LECITHIN_RE, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Etiket metni bir alerjen etiketiyle açıkça çelişiyorsa true. Şimdilik tek
 * güvenilir kural: "soya" etiketi, metinde yalnızca soya dışı lesitin varken
 * (AI/OFF lesitini soya sanmış). Metin yoksa asla çelişki sayılmaz.
 */
export function isAllergenContradictedByText(allergyId: string, ingredientsText: string): boolean {
  if (allergyId !== 'soy') return false;
  const normalized = normalizeAllergyText(ingredientsText);
  if (!normalized || stripNonSoyLecithin(normalized) === normalized) return false;
  return !textContainsAllergy('soy', normalized);
}

// ── Vegan / vejetaryen ihlal tespiti (çok dilli) ────────────────────────
// İçindekiler çoğu zaman kullanıcının diline çevrilir; İngilizce anahtar kelimeler ("gelatin",
// "honey") Türkçe "Jelatin", "Bal" metninde bulunmaz. Ek diller + dilden bağımsız İngilizce
// metin (yapay zekânın İngilizce adları, OFF etiketleri) birlikte taranır.
const VEGETARIAN_EXTRA = [
  'jelatin', 'sığır jelatini', 'karmin', 'koşineal', 'koşinil', 'peynir mayası', 'domuz', 'tavuk eti', 'dana eti',
  'sığır eti', 'kuzu eti', 'hindi eti', 'balık', 'ançüez', 'hamsi', 'ton balığı', 'karides', 'kemik suyu', 'et suyu',
  'gélatine', 'viande', 'poisson', 'cochenille', 'présure', 'gelatina', 'carne', 'pescado', 'pesce', 'caglio',
  'cuajo', 'fleisch', 'fisch', 'gelatine', 'cochineal', 'shellac',
];
const VEGAN_EXTRA = [
  ...VEGETARIAN_EXTRA,
  'süt', 'süt tozu', 'yağsız süt tozu', 'yumurta', 'yumurta sarısı', 'yumurta akı', 'bal', 'balmumu', 'arı sütü',
  'propolis', 'tereyağı', 'peynir', 'krema', 'yoğurt', 'peynir altı suyu', 'peyniraltı suyu', 'laktoz', 'kazein',
  'şellak', 'şekerleme parlatması', 'lanolin',
  'lait', 'oeuf', 'œuf', 'oeufs', 'miel', 'beurre', 'fromage', 'crème', 'lactosérum', 'cire d\'abeille',
  'milch', 'honig', 'käse', 'sahne', 'molke', 'bienenwachs', 'leche', 'huevo', 'queso', 'nata', 'mantequilla',
  'latte', 'uovo', 'uova', 'miele', 'formaggio', 'burro', 'panna',
  "confectioner's glaze", 'confectioners glaze', 'resinous glaze', 'milk', 'eggs', 'egg yolk',
];
// Bitkisel "süt" / "yağ" ifadeleri hayvansal değildir: "hindistancevizi sütü", "kakao yağı", "peanut butter".
const PLANT_DAIRY_LOOKALIKE_RE = /(hindistan ?cevizi|badem|soya|yulaf|pirinç|fındık|fıstık|kaju|coconut|almond|soy|soya|oat|rice|cashew|hazelnut|lait de coco|kokos|mandel|hafer)\s*-?\s*(sütü|süt|milk|drink|içeceği|milch|latte|leche|lait)|(kakao|cocoa|cacao|shea|karite|karité|peanut|fıstık|yer fıstığı|apple|elma)\s*-?\s*(yağı|butter|beurre|burro|mantequilla)|(beurre|butter) de cacao|manteca de cacao|burro di cacao|kakaobutter|süt ?otu|sütlü ?kahve aroması/giu;

export function findDietViolations(diet: 'vegan' | 'vegetarian', ...texts: string[]): string[] {
  const base = ALLERGY_KEYWORDS[diet] || [];
  const keywords = [...base, ...(diet === 'vegan' ? VEGAN_EXTRA : VEGETARIAN_EXTRA)];
  const haystack = texts
    .filter(Boolean)
    .join(' \n ')
    .toLocaleLowerCase('tr-TR')
    .replace(/\b(en|tr|fr|de):/g, ' ')
    .replace(/[-_]/g, ' ')
    .replace(PLANT_DAIRY_LOOKALIKE_RE, ' ');
  const hits: string[] = [];
  for (const keyword of keywords) {
    const k = keyword.toLocaleLowerCase('tr-TR');
    if (!k || hits.includes(keyword)) continue;
    const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, 'u').test(haystack)) hits.push(keyword);
  }
  return hits;
}
