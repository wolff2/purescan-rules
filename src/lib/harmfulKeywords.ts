import { additiveEvidence } from '@/lib/additiveEvidence';
import { splitTraceText } from '@/lib/allergyMatch';
import { isInfantFormulaText } from '@/lib/nutriScore';

export type HarmfulMatch = {
  id: string;
  name: string;
};

export const HARMFUL_PATTERNS: { id: string; name: string; aliases: string[] }[] = [
  { id: 'palm_oil', name: 'Palm Oil', aliases: ['palmfete', 'palmfet', 'manteca de palma', 'grasa de palma', 'grasa vegetal de palma', 'palma fraccionada', 'paimal', 'palmu eļļa', 'palmu tauki', 'olplame', 'olpalme', 'ölpalme', 'ölplame', 'grasime de paimier', 'grasimi de paimier', 'paim fruit', 'dau co', 'grasimi de palmier', 'grasime de palmier', 'grasimi din palmier', 'paim oil', 'palm tat', 'palmovy', 'palmoveho', 'palmova', 'ulei de palmier', 'ulei din palmier', 'palm oll', 'vegetable fat palm', 'vegetable oil palm', 'fat palm', 'palmino', 'palm oil', 'palm fat', 'palm yağı', 'palm yagi', 'vegetable fat (palm)', 'vegetable oil (palm)', 'bitkisel yağ (palm)', 'bitkisel yag (palm)', 'palmiye yağ', 'palmiye yağı', 'palmiye yagi', 'huile de palme', 'aceite de palma', 'palmöl', 'olio di palma', 'palm fruit oil', 'palm olein', 'palm stearin', 'palmolein', 'palmfett', 'palmolie', 'palmvet', 'grasso di palma', 'grasa de palma', 'huile de palme', 'oleo de palma', 'graisse de palme', 'gordura de palma', 'gordura vegetal de palma', 'vegetal de palma', 'composto de palma', 'compuesto de palma', 'olej palmowy', 'tłuszcz palmowy', 'пальмовое масло', 'масло пальмовое', 'пальмовый жир', 'жир пальмовый', 'ulei de palmier', 'olpalme', 'din palmier', 'パーム油', '棕榈油', '棕櫚油', '팜유', 'олія пальмова', 'пальмова олія', 'палмово масло', 'φοινικελαιο', 'φοινικελαιου', 'palmeolje', 'palmolja', 'пальмов', 'палмова', 'палмови мазнини', 'палмова мазнина', 'grasime palmier', 'grasime de palmier', 'ulei palmier', 'vegetale palme', 'น้ำมันปาล์ม', 'ไขมันปาล์ม', 'زيت النخيل', 'زيت نخيل', 'دهن النخيل', 'دهون النخيل', 'minyak sawit', 'minyak kelapa sawit', 'palmino ulje', 'palmovo ulje', 'palmina mast', 'palmino olje', 'palmový olej', 'palmový tuk', 'palmová tuk', 'pálmaolaj', 'pálmazsír', 'palme olje', 'palmeolie', 'palmefedt', 'palmefett', 'palmuöljy', 'palmurasva', 'oleina de palma', 'oléine de palme', 'oleine de palme', 'kelapa sawit', 'palm fruit', 'mesocarpe de palme', 'mésocarpe fruit de palme', 'fruit de palme', 'pálmaétolaj', 'pálmaolaj', 'pálmazsír', 'palm günəbaxan', 'palm gunabaan', 'palm yagi', 'palm yag'] },
  { id: 'palm_kernel_oil', name: 'Palm Kernel Oil', aliases: ['palmu augļu sēklu', 'palminih kostica', 'palminih koštica', 'dau hat co', 'dầu hạt cọ', 'palm kernel', 'palmiye çekirdeği', 'palmiye cekirdegi', 'palm çekirdeği', 'palm cekirdegi', 'palm çekirdek', 'huile de palmiste', 'palmiste', 'palmkern', 'aceite de palmiste', 'olio di palmisti', 'palmisti', 'palmpitolie', 'palmkernol', 'palmkernfett', 'пальмоядров', 'palmist', 'ulei de palmist', 'palm kemel', 'palmkem', 'noyau de palme', 'nocciolo di palma', 'semilla de palma'] },
  { id: 'hfcs', name: 'Corn Syrup / HFCS', aliases: ['maissiroop', 'sirop de porumb', 'sirop de glucose et fructose', 'sirop de glucose et de fructose', 'glucose et fructose', 'glucose frutose', 'frutose glucose', 'glucosio fruttosio', 'fruttosio glucosio', 'corn syrup', 'maize syrup', 'mısır şurubu', 'misir surubu', 'fruktoz şurubu', 'fruktoz surubu', 'fruktoz şurupu', 'fruktoz surupu', 'sirup fruktosa', 'sirop fruktosa', 'sirap fruktosa', 'sirup glukosa fruktosa', 'sirup jagung', 'fructose syrup', 'sirop de fructose', 'jarabe de fructosa', 'sirope de fructosa', 'sciroppo di fruttosio', 'xarope de frutose', 'fruktosesirup', 'fruktossirap', 'fruktoosisiirappi', 'mısır şurupu', 'nişasta bazlı şeker', 'nisasta bazli seker', 'sirop de mais', 'jarabe de maiz', 'maissirup', 'sciroppo di mais', 'high-fructose', 'high fructose', 'hfcs', 'glucose-fructose', 'glucose fructose', 'glikoz-fruktoz', 'glikoz fruktoz', 'glukoz-fruktoz', 'glukoz fruktoz', 'fruktoz-glukoz', 'fruktoz glukoz', 'fruktoz-glikoz', 'fruktoz glikoz', 'früktoz-glukoz', 'fructose-glucose', 'fructose glucose', 'isoglucose', 'izoglukoz', 'sirop de glucose-fructose', 'jarabe de glucosa y fructosa', 'glukose-fruktose', 'glukose fruktose', 'fruktose-glukose', 'глюкозно фруктозный', 'фруктозно глюкозный', 'глюкозно фруктозн', 'syrop glukozowo fruktozowy', 'sirop de glucoza fructoza', 'кукурудзяний сироп', 'кукурузный сироп', 'царевичен сироп', 'sirop de fructoza glucoza', 'fructoza glucoza', 'glucoza fructoza', 'fruktózo-glukóz', 'glukózo-fruktóz', 'fruktózovo-glukóz', 'glukózovo-fruktóz', 'glukozno-fruktozn', 'fruktozno-glukozn', 'glukoosi-fruktoosi', 'fruktoosi-glukoosi', 'glukosefruktose', 'fruktoseglukose', 'glucosefructose', 'fructoseglucose', 'fruktozni sirup', 'fruktozni sirup', 'glucose sirop de fructose', 'sirop de glucose fructose', 'alta fructuosa', 'alta fructosa', 'alto fructosa', 'glucosa fructosa', 'fructosa glucosa', 'glucosa y fructosa'] },
  // Not: invert şeker bilerek yok — sakarozun parçalanmış hâlidir (şekerle aynı grupta),
  // mısır şurubu / NBŞ değildir; normal "şeker" de işaretlenmediği için tutarlılık gerekir.
  { id: 'trans_fat', name: 'Partially Hydrogenated Oil', aliases: ['partially hydrogenated', 'partial hydrogenated', 'partly hydrogenated', 'delimicno hidrogeniz', 'delimicno hidrogenir', 'kısmen hidrojenize', 'kismen hidrojenize', 'kısmen hidrojene', 'kismen hidrojene', 'kısmi hidrojen', 'kismi hidrojen', 'partiellement hydrogén', 'parcialmente hidrogenad', 'parzialmente idrogenat', 'teilweise gehärtet', 'teilweise gehartet', 'gedeeltelijk gehard', 'částečně ztužen', 'čiastočne stužen', 'részben hidrogénezett', 'djelomično hidrogenirani', 'delvist hærdet', 'delvis herdet', 'osittain kovetettu', 'kısmen sertleştirilmiş', 'kismen sertlestirilmis', 'partially hardened', 'industrial trans', 'trans fat', 'trans yağ', 'частично гидрогенизированн', 'частково гідрогенізован', 'częściowo utwardzon', 'częściowo uwodornion'] },
  { id: 'nitrite', name: 'Sodium Nitrite', aliases: ['nitrit', 'nitrite', 'natrijum nitrit', 'natrijev nitrit', 'natrij nitrit', 'sodium nitrite', 'iumnitrit', 'sodium nitri', 'sodium nitra', 'sodyum nitri', 'potassium nitrate', 'potassium nitrite', 'sodyum nitrit', 'nitrit tuzu', 'nitritli tuz', 'kurleme tuzu', 'potasyum nitrat', 'e249', 'e250', 'e251', 'e252', 'nitrite de sodium', 'nitrito di sodio', 'nitrito sodico', 'nitrito de sodio', 'nitrito', 'natriumnitrit', 'nitritpokelsalz', 'natriumnitriet', 'nitrate de potassium', 'nitrato di potassio', 'kaliumnitrat', 'нитрит натрия', 'azotyn sodu', 'azotan potasu'] },
  // BHA (IARC 2B) ve BHT (IARC Grup 3) kanıt düzeyleri farklı olduğu için ayrı tutulur.
  { id: 'bha_bht', name: 'BHA (E320)', aliases: ['bha', 'e320', 'butylated hydroxyanisole', 'butil hidroksianisol', 'butylhydroxyanisol'] },
  { id: 'bht', name: 'BHT (E321)', aliases: ['bht', 'e321', 'butylated hydroxytoluene', 'butil hidroksitoluen', 'butylhydroxytoluol', 'βουτυλο υδροξυτολουολιο', 'βουτυλιωμενο υδροξυτολουολιο', 'бутилгидрокситолуол', 'бутилхидрокситолуен'] },
  { id: 'benzoate', name: 'Benzoates (E210–E213)', aliases: ['denzoato de sodio', 'denzoato', 'benzonat', 'sodium bezoate', 'sodium benzoate', 'potassium benzoate', 'calcium benzoate', 'benzoic acid', 'e210', 'e211', 'e212', 'e213', 'sodyum benzoat', 'potasyum benzoat', 'kalsiyum benzoat', 'benzoik asit', 'benzosyre', 'benzoesyre', 'bensoesyra', 'bentsoehappo', 'natriumbensoat', 'kaliumbensoat', 'benzoate de sodium', 'benzoate de potassium', 'acide benzoique', 'natriumbenzoat', 'kaliumbenzoat', 'benzoesaure', 'benzoato de sodio', 'benzoato sodico', 'benzoato di sodio', 'acido benzoico', 'natriumbenzoaat', 'benzoato de potassio', 'бензоат натрия', 'бензоат калия', 'бензойная кислота', 'benzoesan sodu', 'benzoesan potasu', 'kwas benzoesowy', 'benzoat de sodiu', 'benzoat de potasiu', 'βενζοϊκο νατριο', 'бензоат на натрий', 'бензоат натрію', 'бензонат натр', 'natriumbensoat', 'بنزوات', 'เบนโซเอต', 'benzoate sodium', 'benzoate potassium', 'benzoate de', 'benzoat'] },
  { id: 'bromate', name: 'Potassium Bromate', aliases: ['potassium bromate', 'potasyum bromat', 'e924'] },
  { id: 'titanium_dioxide', name: 'Titanium Dioxide (E171)', aliases: ['titanium dioxide', 'titanyum dioksit', 'e171', 'dioxyde de titane', 'titandioxid', 'titan dioxid', 'dioxido de titanio', 'diossido di titanio', 'biossido di titanio', 'titaandioxide', 'dwutlenek tytanu', 'tytanu dwutlenek', 'диоксид титана', 'двуокись титана', 'діоксид титану', 'диоксид на титан', '二酸化チタン', '二氧化钛', '二氧化鈦', '이산화티타늄', 'ثاني أكسيد التيتانيوم', 'titan dioksid', 'titandioksid', 'titanijev dioksid', 'oxid titanicity', 'titaanidioksidi', 'dioxid de titan', 'dioxido de titanio', 'διοξείδιο του τιτανίου', 'ไทเทเนียมไดออกไซด์', 'titanium dioksida', 'टाइटेनियम डाइऑक्साइड', 'titanium dioxid', 'titanio dioxido'] },
  { id: 'caramel_iv', name: 'Caramel Color (E150c/E150d)', aliases: ['caramelo amoniacal', 'caramelo de amoniaco', 'caramelo al amoniaco', 'caramel ammoniacal', 'caramel a l ammoniaque', 'caramello ammoniacale', 'amonia caramel', 'amonia karamel', 'e150c', 'e150d', 'caramel color iv', 'caramel colour iv', 'class iv caramel', 'ammonia caramel', 'sulphite ammonia caramel', 'sulfite ammonia caramel', 'caramello solfito ammoniacale', 'caramel au sulfite d ammonium', 'caramelo de sulfito amonico', 'ammoniumsulfit zuckerkulor', 'ammoniak sulfietkaramel', 'ammoniak zuckerkulor', 'amonyak seker boyasi', 'amonyum sulfurlu karamel', 'caramelo iv', 'caramel iv', 'caramello iv', 'caramel iii', 'caramel colour iii', 'caramel color iii', 'class iii caramel', 'karamel kelas iv', 'karamel kelas iii', 'kelas iv', 'caramel cu sulfit de amoniu', 'caramel cu amoniu', 'caramel sulfit de amoniu', 'karmel iv', 'колер iv', 'сахарный колер iv', 'karmel amoniakalno siarczynowy', 'caramel cu sulfit de amoniu', 'caramel cu sulfat de amoniu', 'caramel amoniacal', 'amonyum sulfitli karamel', 'amonyum sulfatli karamel', 'θειωδες καραμελοχρωμα', 'εναμμωνιο θειωδες', 'амонячно сулфитен карамел', 'аміачно сульфітна карамель', 'caramelo clase iii', 'caramelo clase iv', 'caramel class iii', 'class iii caramel', 'caramel colour iii', 'caramel color iii', 'caramelo iii', 'karamel iii', 'karamel iv', 'karamel renk iii', 'karamel renk iv', 'sinif iii karamel', 'sinif iv karamel'] },
  { id: 'tbhq', name: 'TBHQ', aliases: ['tbhq', 'e319', 'tertiary butylhydroquinone', 'tertiary butyl hydroquinone', 'tert butylhydroquinone', 'tert butyl hydroquinone', 'butylhydroquinone', 'butil hidrokinon', 'tersiyer butil hidrokinon'] },
  { id: 'msg', name: 'Monosodium Glutamate (E621)', aliases: ['natriumglutamaat', 'glutamaat', 'glutamate', 'glutamat', 'glutamato', 'glutamato de monosodio', 'glutamato monosodio', 'glotamate', 'glotamat', 'glutaman', 'sodium glutamata', 'mononatrijum glutaminat', 'natrijum glutaminat', 'natrijev glutamat', 'monosodium glutamate', 'msg', 'e621', 'sodyum glutamat', 'glutamate monosodique', 'glutamate de sodium', 'glutammato monosodico', 'glutamato monosodico', 'mononatriumglutamat', 'natriumglutamat', 'mononatriumglutamaat', 'glutamato monossodico', 'глутамат натрия', 'glutaminian sodu', 'glutaminian monosodowy', 'glutamat de sodiu', 'glutamat monosodic', 'monoglutamato de sodio', 'mononatrium glutamat', 'mononatrium l glutamat', 'グルタミン酸ナトリウム', '谷氨酸钠', '麸氨酸钠', '글루탐산나트륨', 'glutamato de sodio', 'глутамат натр', 'monosodium glutama', 'โมโนโซเดียมกลูตาเมต', 'غلوتامات أحادي الصوديوم', 'غلوتامات احادي الصوديوم', 'جلوتامات أحادي الصوديوم', 'mononatrium glutamat', 'γλουταμινικο μονονατριο', 'γλουταμινικο νατριο', 'глутамат натрію', 'mononatriumglutamat', 'mononatrijev glutaminat', 'mononatrijev glutamat', 'natrijev glutamat', 'glutaman sodný', 'glutaman monosodný', 'nátrium-glutamát', 'natriumglutamaatti', 'mononatriumglutamaatti'] },
  { id: 'aspartame', name: 'Aspartame (E951)', aliases: ['aspertam', 'aspartame', 'aspartam', 'e951', 'aspartamo', 'aspartaam', 'аспартам', 'アスパルテーム', '阿斯巴甜', '아스파탐', 'แอสปาร์แตม', 'แอสปาแตม', 'أسبارتام', 'اسبارتام'] },
  { id: 'acesulfame', name: 'Acesulfame-K (E950)', aliases: ['asesolfam', 'acesufam', 'acesuliam', 'acelsufame', 'acelsufam', 'acesulfame', 'asesülfam', 'asesulfam', 'e950', 'acesulfam', 'acesulfan', 'acesulfaam', 'ацесульфам', 'acessulfame', 'ацесулфам', 'アセスルファム', '安赛蜜', '乙酰磺胺酸钾', '아세설팜', '아세설팜칼륨', 'อะซีซัลเฟม', 'أسيسولفام', 'اسيسولفام'] },
  { id: 'saccharin', name: 'Saccharin (E954)', aliases: ['saccharin', 'sccharin', 'sakarin', 'e954', 'saccharine', 'saccarina', 'sacarina', 'сахарин', 'zaharina', 'sacharyna', 'sacharin'] },
  { id: 'tartrazine', name: 'Tartrazine (E102)', aliases: ['tartrazine', 'tartrazin', 'e102', 'yellow 5', 'yellow #5', 'yellow no 5', 'tartracina', 'tartrazina', 'тартразин', 'amarillo 5', 'amarelo 5', 'amarillo no 5', 'amarelo no 5'] },
  { id: 'allura_red', name: 'Allura Red (E129)', aliases: ['allura red', 'e129', 'red 40', 'red #40', 'red no 40', 'rouge allura', 'allurarot', 'rosso allura', 'rojo allura', 'rojo no 40', 'rojo 40', 'vermelho 40', 'rouge 40'] },
  { id: 'sunset_yellow', name: 'Sunset Yellow (E110)', aliases: ['sunset yellow', 'e110', 'yellow 6', 'yellow #6', 'yellow no 6', 'velow 6', 'amarillo crepusculo', 'amarelo crepusculo', 'jaune orange s', 'gelborange s', 'giallo tramonto', 'amarillo ocaso', 'amarelo crepusculo', 'amarillo anaranjado', 'gun batimi sarisi', 'солнечный закат', 'zolcien pomaranczowa', 'amarillo 6', 'amarelo 6', 'amarillo # 6', 'amarilo # 6', 'amarilo 6', 'amarillo no 6'] },
  { id: 'quinoline_yellow', name: 'Quinoline Yellow (E104)', aliases: ['quinoline yellow', 'jaune de quinoline', 'e104', 'quinoleina', 'quinolina', 'kinolin sarisi', 'jaune de quinoleine', 'chinolingelb', 'giallo di chinolina'] },
  { id: 'carmoisine', name: 'Carmoisine / Azorubine (E122)', aliases: ['carmoisine', 'azorubine', 'karmoisin', 'azorubin', 'azorrubina', 'e122'] },
  { id: 'ponceau_4r', name: 'Ponceau 4R (E124)', aliases: ['ponceau 4r', 'ponso 4r', 'e124', 'corante ponceau', 'colorante ponceau', 'ponceau rojo'] },
  { id: 'erythrosine', name: 'Erythrosine (E127)', aliases: ['erythrosine', 'eritrosin', 'e127', 'red 3', 'red #3', 'red no 3', 'eritrosina', 'erythrosin', 'rojo no 3', 'rojo 3', 'vermelho 3'] },
  { id: 'phosphate', name: 'Phosphates / Phosphoric Acid (E338–E343, E450–E452)', aliases: ['ortofosforna', 'fosforna kiselina', 'phosphate de calcium', 'phosphate de sodium', 'phosphate de potassium', 'phosphate de magnesium', 'phosphate tricalcique', 'phosphate dicalcique', 'phosphate monocalcique', 'phosphate disodique', 'phosphate trisodique', 'phosphate dipotassique', 'fosfato di calcio', 'fosfato tricalcico', 'fosfato di sodio', 'fosfato di potassio', 'fosforik asit', 'fosforik', 'acide phosphorique', 'acido fosforico', 'phosphorsaure', 'disodium diphosphate', 'trisodium phosphate', 'sodium polyphosphate', 'fosfat', 'e338', 'e339', 'e340', 'e341', 'e343', 'e450', 'e451', 'e452', 'phosphoric acid', 'fosforik asit', 'phosphates', 'sodium phosphate', 'potassium phosphate', 'calcium phosphate', 'dipotassium phosphate', 'disodium phosphate', 'tripolyphosphate', 'orthophosphate', 'orthoposphate', 'hexametaphosphate', 'pyrophosphate', 'diphosphate', 'triphosphate', 'polyphosphate', 'diphosphat', 'triphosphat', 'polyphosphat', 'difosfaat', 'trifosfaat', 'polyfosfaat', 'fosfati', 'fosforzuur', 'acido ortofosforico', 'ортофосфорная кислота', 'фосфорная кислота', 'kwas fosforowy', 'kwas ortofosforowy', 'difosforany', 'polifosforany', 'φωσφορικ', 'fosfat de', 'acid fosforic', 'fosforic acid', 'пирофосфат', 'фосфорна киселина', 'фосфорна кислота', 'дифосфат', 'трифосфат', 'фосфат калію', 'фосфат натрію', 'фосфат кальцію', 'ортофосфат', 'поліфосфат', 'полифосфат', 'пірофосфат', 'فوسفات', 'ฟอสเฟต', 'diphophate', 'kyselina fosforečná', 'fosforečnan', 'fosforečnany', 'foszforsav', 'foszfát', 'fosforna kiselina', 'fosforsyre', 'fosforsyra', 'fosforihappo', 'phosphoric', 'poly phosphate', 'tri phosphate', 'di phosphate', 'pyro phosphate', 'calciumphosphat', 'monocalcium phosphate'] },
  { id: 'carrageenan', name: 'Carrageenan (E407)', aliases: ['garragena', 'garragenina', 'karagin', 'carragee', 'carrageenan', 'karagenan', 'e407', 'e407a', 'eucheuma', 'carraghenane', 'carragenina', 'carragenine', 'carregenan', 'caragenan', 'carragenan', 'carrageen', 'carragena', 'caragenina', 'caragenano', 'carraghenine', 'каррагинан', 'karagen', 'carregenina', 'carraghénane', 'karragenan', 'karrajen', 'karajenan'] },
  { id: 'polysorbate_80', name: 'Polysorbates (E432–E436)', aliases: ['polysorbate', 'polisorbat', 'e432', 'e433', 'e434', 'e435', 'e436'] },
  { id: 'cmc', name: 'Carboxymethylcellulose (E466)', aliases: ['carboxyméthyle cellulose', 'carboxymethyle cellulose', 'carboxyméthylcellulose', 'carboximitriceluloz', 'carboximetilceluloz', 'karboxi metil celluloz', 'karboximetil celluloz', 'carboxymethylcellulose', 'carboxymethyl cellulose', 'carboxymethyl cellul', 'e466', 'carboximetilcelulose', 'carboximetilcelulosa', 'carboximetil celulosa', 'carboximetil celulose', 'karboksimetil seluloz', 'karboksi metil selulosa', 'karboksimetil selulosa', 'carbossimetilcellulosa', 'carboxymethylcellulose sodium', 'cellulose gum', 'cellulosegummi', 'cellulosegum', 'cellulosagummi', 'selluloosahuuhde', 'zellulosegummi', 'gomme de cellulose', 'goma de celulosa', 'gomma di cellulosa', 'selüloz gam', 'selüloz gamı', 'karboksimetil selüloz', 'κομμι κυτταρινης', 'καρβοξυμεθυλοκυτταρινη', 'карбоксиметилцелюлоз', 'карбоксиметилцеллюлоз'] },
  { id: 'bvo', name: 'Brominated Vegetable Oil', aliases: ['brominated vegetable', 'bvo'] },
  { id: 'cyclamate', name: 'Cyclamate (E952)', aliases: ['syklamat', 'cyklamat', 'natriumsyklamat', 'cyclamate', 'siklomat', 'siklamat', 'e952', 'ciclamato', 'ciclammato', 'cyclamaat', 'cyclamat', 'cyclalamat', 'ciclamat', 'цикламат', 'cyklaminian'] },
  { id: 'azodicarbonamide', name: 'Azodicarbonamide (E927a)', aliases: ['azodicarbonamide', 'e927a'] },
  { id: 'sudan', name: 'Sudan Dye', aliases: ['sudan i', 'sudan ii', 'sudan iii', 'sudan iv', 'sudan 1'] },
  { id: 'propylparaben', name: 'Propylparaben (E216)', aliases: ['propylparaben', 'e216', 'e217'] },
  { id: 'sulfite', name: 'Sulfites (E220–E228)', aliases: ['dioxyde de soufre', 'anhydride sulfureux', 'anidride solforosa', 'diossido di zolfo', 'dioxido de azufre', 'dióxido de azufre', 'dioxido de enxofre', 'dióxido de enxofre', 'zwaveldioxide', 'metabius', 'metabisuffito', 'sumpor dioksid', 'sumpordioksid', 'sumporov dioksid', 'sumporni dioksid', 'zveplov dioksid', 'sodium sulfite', 'sodium sulphite', 'potassium sulfite', 'sodium metabisulfite', 'sodium metabisulphite', 'potassium metabisulfite', 'sulfur dioxide', 'sulphur dioxide', 'sülfür dioksit', 'sulfur dioksit', 'sodyum metabisülfit', 'sodyum sülfit', 'e220', 'e221', 'e222', 'e223', 'e224', 'e225', 'e226', 'e227', 'e228', 'metabisulfite', 'metabisulphite', 'disulfite', 'disulphite', 'bisulfite', 'bisulphite', 'metabisulfit', 'disulfit', 'disolfito', 'metabisolfito', 'solfito di sodio', 'anidride solforosa', 'anhydride sulfureux', 'schwefeldioxid', 'metabisulfito', 'bisulfito', 'dioxido de azufre', 'anhidrido sulfuroso', 'metabissulfito', 'dioxido de enxofre', 'диоксид серы', 'сернистый ангидрид', 'метабисульфит', 'сульфит натрия', 'dwutlenek siarki', 'pirosiarczyn', 'metabisulfit de sodiu', 'dioxid de sulf', 'zwaveldioxide', 'svaveldioxid', 'διοξειδιο του θειου', 'μεταδιθειωδες', 'серен диоксид', 'метабісульфіт', 'سولفيت', 'كبريتيت', 'ثاني أكسيد الكبريت', 'ซัลไฟต์', 'ซัลเฟอร์ไดออกไซด์', 'sulfit', 'sulphit', 'disiricitan', 'disiřičitan', 'pyrosiřičitan', 'pyrosiricitan', 'kükürt dioksit', 'kukurt dioksit', 'kükürtdioksit'] },
  { id: 'neotame', name: 'Neotame (E961)', aliases: ['neotame', 'e961'] },
  { id: 'steviol', name: 'Steviol Glycosides (E960)', aliases: ['steviol', 'stevia', 'stevya', 'e960', 'rebaudioside', 'rebaudiosit', 'szteviol', 'sztevia'] },
  { id: 'sucralose', name: 'Sucralose (E955)', aliases: ['sukralosa', 'sucraiosa', 'sucralose', 'sukraloz', 'sucralosa', 'sucralosio', 'e955', 'sucralosa', 'сукралоза', 'sukraloza', 'sukralose', 'sucraloza', 'sucraloză', 'сукралоза', 'スクラロース', '三氯蔗糖', '수크랄로스', 'ซูคราโลส', 'سكرالوز', 'سوكرالوز'] },
  { id: 'aluminium', name: 'Aluminium-containing additives (E173, E520–E523, E541, E554–E559)', aliases: ['sodium aluminium phosphate', 'sodium aluminum phosphate', 'sodyum alüminyum fosfat', 'aluminium sulphate', 'aluminum sulfate', 'alüminyum sülfat', 'e173', 'e520', 'e521', 'e522', 'e523', 'e541', 'e554', 'e555', 'e556', 'e559'] },
  { id: 'advantame', name: 'Advantame (E969)', aliases: ['advantame', 'e969'] },
];

const HYDROGENATED_ALIASES = [
  'hydrogenated', 'hidrojene', 'hidrojenize', 'hidrojenlenmiş', 'hidrojenlenmis',
  'hydrogéné', 'hydrogénée', 'hidrogenad', 'idrogenat', 'gehärtet', 'gehartet',
  // "Sertleştirilmiş" (TR çeviri), "gehard" (NL), "hardened" (EN) = hidrojenize edilmiş.
  'sertleştirilmiş', 'gehard', 'hardened',
  'гидрогенизированн', 'гідрогенізован', 'uwodornion', 'utwardzon',
  // Çekçe/Slovakça "ztužený / stužený tuk", Macarca, Hırvatça/Sırpça, Danca/Norveççe, Fince; etiketteki "hydrohenated" yazım hatası.
  'ztužen', 'stužen', 'hidrogénezett', 'hidrogenizált', 'hidrogenirani', 'hidrogenirana', 'hidrogenizirani',
  'hærdet', 'herdet', 'kovetettu', 'hydrohenated',
  // Endonezce / Malayca
  'terhidrogenasi', 'dihidrogenasi',
];
// "Hidrojene edilmemiş", "non hydrogénée", "non-hydrogenated": yağın hidrojenize
// OLMADIĞINI söyler; hidrojene yağ uyarısı tetiklenmesin (normalize edilmiş metin).
const NON_HYDROGENATED_RE = /(non|not|un|ungehartet|nicht|no|niet)\s?(hydrogene+s?|hydrogenated|hidrogenad[oa]s?|idrogenat[oi]|gehartet|gehard|hardened)|hidroje(ne|nize)\s+(edilmemis|olmayan|olmamis|degil)|hidrojenlenmemis|hidrojene edilmemis|ungehartet|ongehard[a-z]*|sertlestirilmemis/g;
// Hidrojene nişasta hidrolizatı / glukoz şurubu / maltoz şurubu (E965, maltitol şurubu gibi
// şeker alkolleri) yağ değildir: hidrojene yağ uyarısı vermesin.
const HYDROGENATED_NON_FAT_RE = /(hydrogenated|hidrojene|hidrojenize|hydrogene+s?|hidrogenad[oa]s?|idrogenat[oi]|gehartete?s?)\s+(starch|nisasta|amidon|almidon|amido|starke|glucose|glukoz|glikoz|maltose|maltoz|corn syrup|misir surubu|sirop|jarabe|sciroppo|sirup|polydextrose|isomaltulose|isomaltuloz)[a-z]*/g;
const NON_FAT_HYDROGENATED_RE = /(sirop de glucose|sirop de maltose|glucose syrup|starch hydrolysate|hydrolysat d amidon|jarabe de glucosa|sciroppo di glucosio|glukosesirup|glucosesiroop)\s+(hydrogene+s?|hydrogenated|hidrogenad[oa]s?|idrogenat[oi]|gehartete?r?s?|gehydrogeneerde?)/g;
// "Amonyum hidrojen(e) karbonat", "hydrogen carbonate", "hidrogenocarbonato" kabartıcıdır (bikarbonat), yağ değil.
const HYDROGEN_SALT_RE = /(hidrojen[a-z]*|hydrogen[a-z]*|hidrogeno|idrogeno|wasserstoff)\s?(karbonat|carbonat|carbonate|carbonato|fosfat|phosphate|fosfato|sulfat|sulfate|tartrat|tartrate)[a-z]*/g;
export function stripNonHydrogenated(normalizedText: string): string {
  return normalizedText.replace(HYDROGEN_SALT_RE, ' ').replace(NON_HYDROGENATED_RE, ' ').replace(HYDROGENATED_NON_FAT_RE, ' ').replace(NON_FAT_HYDROGENATED_RE, ' ');
}

const FULLY_HYDROGENATED_ALIASES = [
  'fully hydrogenated', 'tamamen hidrojen', 'tam hidrojen', 'totalement hydrogén',
  'totalmente hidrogenad', 'totalmente idrogenat', 'vollständig gehärtet', 'vollstandig gehartet',
  'volledig gehard', 'tamamen sertleştirilmiş', 'fully hardened',
  'полностью гидрогенизированн', 'całkowicie uwodornion', 'całkowicie utwardzon',
  'ganz gehärtet', 'ganz gehartet', 'vollgehärtet', 'vollgehartet', 'voll gehärtet',
  // Hırvatça/Sırpça (potpuno hidrogenirana/-o/-e), Norveççe (fullherdet), İsveççe (fullhärdat, helt härdat) — Ledo Lino lada, Mesterbakeren Julebrød
  'potpuno hidrogenira', 'potpuno hidrogeniz', 'fullherdet', 'fullhydrogenert', 'fullt herdet', 'fullhardat', 'fullhardad', 'helt hardat', 'helt hardad',
  'plně ztužen', 'plne stužen', 'teljesen hidrogénezett', 'potpuno hidrogenirani', 'fuldt hærdet', 'helt herdet', 'täysin kovetettu',
];

export function normalizeHarmfulText(value: string): string {
  // Fransızca/İspanyolca listelerde " - " bileşen ayırıcıdır ("Huile de coprah hydrogénée - Sirop de glucose"): büyük harfle başlayan
  // yeni bileşenden önce virgüle çevrilir; "hydrogénée sirop" (hidrojene şurup) gibi yanlış bitişik eşleşmeler oluşmasın.
  // Küçük harfle devam eden "malto - dextine" gibi satır sonu tireleri değişmez.
  return String(value || '')
    .replace(/([\p{L})])\s[-\u2013\u2014]\s(?=\p{Lu})/gu, '$1, ')
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]/g, (char) => ({
      ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u',
    } as Record<string, string>)[char] || char)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    // Yazılımların eklediği bölünmez tire (U+2011) ve diğer tire türleri de normal tire gibi ayırır:
    // "Non‑hydrogenated" yoksa "hydrogenated" diye okunuyordu.
    .replace(/[_/\-\u00AD\u2010-\u2015\u2212]+/g, ' ')
    .replace(/\s+/g, ' ')
    // Modifiye nişasta türevleri (E1412–E1414 "distarch phosphate") E338–E452 fosfat katkıları değildir (Ambrosial yoğurt).
    .replace(/\b(?:distarch|distarke|distarkelse|distaerke|distarch)\s*(?:phosph\w*|fosf\w*|fosfat\w*)/g, ' modified starch ')
    // Arapça etiketler: Arap-Hint rakamları ("٤٦٦") ve "إي ٤٦٦" → "e466".
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => String((d.charCodeAt(0) - (d.charCodeAt(0) >= 0x06F0 ? 0x06F0 : 0x0660))))
    // NFD sonrası "إ" = ا + U+0655, "ئ" = ي + U+0654.
    .replace(/[اي][\u0654\u0655]?ي\s?(\d{3,4})/g, ' e$1')
    // Kiril "Е150d" (Rusça), Yunan "Ε621" ve "INS 150d" / "SIN 476" (Codex numarası: Brezilya, Latin Amerika, Asya) → e-kodu.
    .replace(/(^|[^a-z0-9а-яα-ω])(?:е|ε|ins|sin)[\s.:]?(\d{3,4}[a-z]?)(?![0-9])/g, '$1e$2')
    // "331(iii)", "452()" (INS alt türü / boş parantez) → yalnız numara; sınıf adı regex'i iç içe parantezi çözemez.
    .replace(/(\d{3,4})\s*\(\s*(?:i{1,3}|iv|v)?\s*\)/g, '$1')
    // Köşeli ve süslü parantez de normal parantez gibi okunur: "stabiliser [340]", "emulsifier [471]", "stabiliser [1400)" (Nissin).
    .replace(/[\[{]/g, '(').replace(/[\]}]/g, ')')
    // Arjantin/Latin Amerika sınıf kısaltmaları: "COL 150 d" (colorante), "ACI 338" (acidulante), "EDU 955", "CONS 211" → E-kodu.
    // Gramaj ("col 200 g", lahana) ve yıl ("cons 2024") E-kodu sayılmaz.
    .replace(/(?<![a-z])(?:col|aci|edu|cons|ant|esp|est)\.?\s+(?!(?:19|20)\d\d(?![0-9]))(\d{3,4})(?![0-9])(?!\s*(?:gr?|ml|mg|kg|cl|%)(?![a-z]))(?:\s?([a-z])(?![a-z]))?/g, ' e$1$2')
    // "Rojo No. 40", "amarillo No, 6", "Red No.3", "Rojo Nº 40": renk adı + "No" + numara → "rojo no 40" (nokta/virgül/derece işareti atılır).
    .replace(/(?<![a-z])(red|yellow|blue|green|orange|rojo|amarillo|azul|verde|naranja|vermelho|vermelha|amarelo|azul|verde|rouge|jaune|bleu|vert|rot|gelb|blau|rosso|giallo)\s+(?:n[o°º]?|#|num\.?)\s*[.,]?\s*(\d{1,3})(?![0-9])/g, '$1 no $2')
    // Hindistan / Malezya / Codex etiketleri: "Colour (122)", "Emulsifier (322, 471)", "stabilisers 405, 415, 466", "mineral salts (508 451, 501)" —
    // sınıf adından sonra (parantezli ya da parantezsiz; virgül, boşluk ya da & ile ayrılmış) çıplak
    // numara INS (= E) numarasıdır.
    // Vietnamca sınıf adları da: "chất điều vị (621)", "chất chống oxy hóa (307b)" (đ harfi NFD ile ayrışmaz).
    .replace(/(colou?rs?|emulsifiers?|stabili[sz]ers?|thickeners?|preservatives?|antioxidants?|acidity regulators?|raising agents?|sweeteners?|flavou?r enhancers?|humectants?|thickening agents?|mineral salts?|vegetable gums?|food acids?|anti ?caking agents?|firming agents?|glazing agents?|colorants?|colorantes?|farbstoffe?|conservateurs?|conservantes?|conservadores?|emulsifiants?|emulsionantes?|emulgatoren|antioxydants?|antioxidantes?|epaississants?|espesantes?|stabilisants?|estabilizantes?|edulcorants?|edulcorantes?|acidifiants?|acidulantes?|exhausteurs? de gout|renforcateurs? de gout|potenciadores? del sabor|realcadores? de sabor|chat (?:đ|d)ieu vi|chat chong oxy hoa|chat bao quan|chat nhu hoa|chat on (?:đ|d)inh|chat lam day|chat tao ngot|chat tao ngot tong hop|chat ngot tong hop|mau tong hop|mau tu nhien|mau thuc pham|chat tao mau|pham mau|chat (?:đ|d)ieu chinh (?:đ|d)o (?:axit|acid)|chat chong (?:đ|d)ong von|chat tao xop|chat giu am|chat tao (?:đ|d)ac)\s*\(?\s*(?!(?:19|20)\d\d(?![0-9]))(\d{3,4}[a-z]?)(?!\s*(?:gr?|mg|ml|kg|cl|%|kcal|kj)(?![a-z]))((?:\s*(?:,|&|\band\b|\bve\b)?\s*(?!(?:19|20)\d\d(?![0-9]))\d{3,4}[a-z]?(?![0-9]))*)\s*\)?/g,
      (_m, cls: string, first: string, rest: string) => `${cls} (e${first}${rest.replace(/(\d{3,4}[a-z]?)/g, 'e$1')})`)
    // "E 250", "E-250", "E.250" → "e250" (E-kodları etikette boşluklu da yazılır).
    .replace(/(^|[^a-z0-9])e[\s.]?(\d{3,4}[a-z]?)(?![0-9])/g, '$1e$2')
    // AB'de 4 haneli E-kodları yalnızca 1 ile başlar (E1100–E1521): "E4511", "E407l" OCR'da "i"nin 1/l okunmasıdır.
    .replace(/(^|[^a-z0-9])(e[2-9]\d{2})[1l](?![0-9a-z])/g, '$1$2')
    // Roma rakamlı alt tipler aynı katkıdır: "E451i", "E450iii", "E500ii" → "e451", "e450", "e500".
    // Harfli alt tiplere (E150d, E160b) dokunulmaz; onlar ayrı katkılardır.
    .replace(/(^|[^a-z0-9])(e\d{3,4})(?:iii|ii|iv|i|v)(?![a-z0-9])/g, '$1$2')
    // Fosfatidler / fosfolipidler (ör. amonyum fosfatidler E442, lesitin) fosfat katkısı
    // değildir; "fosfat" / "fosfati" takma adları bu kelimelerin içinde eşleşmesin.
    .replace(/(fosfatid|foszfatid|phosphatid|fosfolipid|foszfolipid|phospholipid)[a-z]*/g, ' ')
    // "L-glutamat", "L-ascorbic": stereo öneki ad eşleşmesini bozmasın ("monosodyum L-glutamat" = MSG).
    .replace(/(^|[^a-z0-9])l (glutam|aspart|ascorb|askorb|cystein|sistein)/g, '$1$2')
    // "Corn syrup solids" / "mısır şurubu katı maddeleri" kurutulmuş glukoz şurubudur, yüksek fruktozlu
    // şurup (NBŞ) değil; glukoz şurubu da işaretlenmediği için tutarlılık gerekir.
    .replace(/(corn syrup|misir surubu|maize syrup)\s+(solids?|kati[a-z]*( madde[a-z]*)?|tozu|powder)|dried corn syrup|kurutulmus misir surubu/g, ' glucose syrup solids ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Çeviri bir E-numarasını değiştirdiyse ("antioxidant (320)" → "antioksidan (E321)") geri düzeltir: çeviride kaynakta
 * olmayan tek bir numara ve kaynakta olup çeviride kaybolan tek bir numara varsa, ilki ikincisiyle değiştirilir.
 * Kaynakta o rakamlar çıplak hâliyle geçiyorsa (tanınmayan bir sınıf adından sonra "(508)") numara doğrudur, dokunulmaz.
 */
export function repairENumberDrift(translated: string, source: string): string {
  if (!translated || !source) return translated;
  const sourceCodes = extractENumbers(source);
  if (sourceCodes.length === 0) return translated;
  const translatedCodes = extractENumbers(translated);
  const extra = translatedCodes.filter((code) => !sourceCodes.includes(code));
  const missing = sourceCodes.filter((code) => !translatedCodes.includes(code));
  if (extra.length !== 1 || missing.length !== 1) return translated;
  const digits = extra[0].slice(1);
  if (new RegExp(`(?<![0-9])${digits}(?![0-9])`).test(normalizeHarmfulText(source))) return translated;
  const wrong = new RegExp(`(?<![A-Za-z0-9])([EeЕе]|INS|ins)([\\s.-]?)${digits}(?![0-9])`, 'gi');
  return translated.replace(wrong, (_m, prefix: string, sep: string) => `${prefix}${sep}${missing[0].slice(1)}`);
}

// Karamel rengi sınıfı (E150a–d) etikette yazmıyorsa çeviri bu sınıfı kendi eklememeli: "caramel color" → "karamel renk (E150d)"
// 4-MEI içeren sınıf IV kartını etikette olmayan bir bilgiyle üretiyordu (Coca-Cola ABD).
const CARAMEL_CLASS_SOURCE_RE = /e\s?-?150\s?[a-d]|150\s?[a-d]\b|caramel[a-z ]{0,20}\b(?:i{1,3}|iv|class|ammonia|sulph?ite)\b|ammonia|sulph?ite ammonia|\b(?:ii|iii|iv)\b|karamel[a-z ]{0,20}(?:sinif|amonyak|sulfit)|e\s?-?150(?![0-9a-z])/;
export function stripUnsupportedCaramelClass(translated: string, source: string): string {
  if (!translated || !source) return translated;
  const normalizedSource = normalizeHarmfulText(source);
  if (CARAMEL_CLASS_SOURCE_RE.test(normalizedSource)) return translated;
  // "karamel renk (Zuckerkulör, E150c/E150d)": sınıf kodu parantez içinde adın yanında da uydurulur (Flying Power).
  return translated
    .replace(/\s*\(\s*(?:E|INS|SIN)?\s?-?150\s?[a-d](?:\s*[\/,]\s*(?:E|INS|SIN)?\s?-?150\s?[a-d])*\s*\)/gi, '')
    .replace(/\s*,\s*(?:E|INS|SIN)?\s?-?150\s?[a-d](?:\s*[\/,]\s*(?:E|INS|SIN)?\s?-?150\s?[a-d])*(?=\s*\))/gi, '');
}

/**
 * Çeviri bir E-numarasına yanlış ad verdiyse ("Conservateur SIN 223" → "sodyum benzoat (SIN 223)"; E223 bir sülfittir)
 * ad atılır, kaynaktaki numara kalır: ad ile numara farklı katkılara işaret ediyor, numara kaynakta var, ad kaynakta yok.
 * Kartlar metinde bulunan katkılardan üretildiği için yanlış adın kartı da düşer; numaranın kartı kalır.
 */
export function repairNameCodeConflicts(translated: string, source: string): string {
  if (!translated || !source) return translated;
  const sourceCodes = extractENumbers(source);
  if (sourceCodes.length === 0) return translated;
  const sourceIds = new Set(detectHarmfulMatches(source).map((m) => m.id));
  const idsOf = (text: string) => detectHarmfulMatches(text).map((m) => m.id);
  return translated.replace(
    /([^,;:()[\]]{3,60}?)\s*\(\s*((?:E|INS|SIN)?\s?[-.]?\s?(\d{3,4}[a-z]?))\s*\)/giu,
    (whole: string, name: string, code: string, digits: string) => {
      const fromName = idsOf(name);
      const fromCode = idsOf(`E${digits}`);
      if (fromName.length === 0 || fromName.some((id) => fromCode.includes(id))) return whole;
      // Numara listemizde yoksa (E959 neohesperidin DC) çelişki, adın kendi E-numaralarından anlaşılır:
      // "sukraloz (E959)" — sukraloz E955'tir. Adın listede E-numarası yoksa karar verilemez, dokunulmaz.
      if (fromCode.length === 0) {
        const nameCodes = HARMFUL_PATTERNS.filter((p) => fromName.includes(p.id))
          .flatMap((p) => p.aliases.filter((a) => /^e\d{3,4}[a-z]?$/.test(a)));
        if (nameCodes.length === 0 || nameCodes.includes(`e${digits.toLowerCase()}`)) return whole;
      }
      if (!sourceCodes.includes(`e${digits.toLowerCase()}`) || fromName.some((id) => sourceIds.has(id))) return whole;
      const lead = name.match(/^\s*/)?.[0] ?? '';
      return `${lead}${/^\d/.test(code.trim()) ? `E${code.trim()}` : code.trim()}`;
    },
  );
}

// Kaynak etikette hidrojenizasyonu anlatan bir kök (herhangi bir dilde) yoksa trans/hidrojene yağ kartı çeviri
// hatasıdır: Indomie'de "pengental (xanthan gum)" (kıvam artırıcı) "kısmen hidrojene" diye çevrilmişti.
const HYDROGENATION_STEM_RE = /hydro?[gj]|hidro?[gj]|idrog|geh[äa]rt|gehard|harden|sertle[şs]|utwardz|uwodorn|ztu[žz]en|stu[žz]en|h[æa]rdet|h[äa]rdad|herdet|kovetet|гидроген|гідроген|хидроген|υδρογον|氢化|氫化|硬化|水素添加|경화|ไฮโดรจิเนต|مهدرج|هدرجة/iu;
export const HYDROGENATION_IDS = new Set(['trans_fat', 'hydrogenated_unspecified']);
// Titanyum dioksit "yasak" iddiası taşıyan ağır bir karttır: çeviri etikette olmayan bir kuyruk uydurabilir
// (Tostitos: kaynak "FOSFATO DE POTASIO" ile biter, çeviri "…, TİTANYUM DİOKSİT, PAPRİKA" ekledi). Kaynakta hiçbir dilde
// "titan/钛/титан…" kökü ya da 171 numarası yoksa kart çeviri hatasıdır.
const TITANIUM_SOURCE_RE = /titan|titán|titân|tytan|titaan|titaani|титан|τιτάν|チタン|二氧化钛|钛|鈦|티타늄|تيتان|تیتان|טיטני|टाइटे|ไทเท|(^|[^0-9a-z])e?\s?-?171(?![0-9])/iu;
export function sourceMentionsTitanium(source: string): boolean {
  return TITANIUM_SOURCE_RE.test(String(source || '').normalize('NFC'));
}

export const SACCHARIN_SOURCE_RE = /sacc?h?ar[iy]n|sakar[iy]n|sacarin|zaharin|сахарин|糖精|サッカリン|사카린|سكارين|ساخارين|(^|[^0-9a-z])e?\s?-?954(?![0-9])/iu;
// Sakarin kartı da çeviri hatası olabilir: Ciao Peach'te "gumă arabică" "sakarin zamkı" diye çevrildi.
// Kaynakta sakarin kökü ya da 954 yoksa kart atılır.
export function sourceMentionsSaccharin(source: string): boolean {
  return SACCHARIN_SOURCE_RE.test(String(source || '').normalize('NFC'));
}

// Benzoat kartı da çeviri hatası olabilir: Nissin Demae'de "Säureregulator (Bernsteinsäure)" (süksinik asit)
// "benzoinik asit" diye çevrildi. Kaynakta benzo kökü ya da E210–E213 yoksa kart atılır.
export const BENZOATE_SOURCE_RE = /benz|denzoat|bensoe|bensoa|bentso|benzo|бенз|安息香|苯甲|ベンゾ|벤조|بنزو|בנזו|μπενζο|(^|[^0-9a-z])e?\s?-?21[0-3](?![0-9])/iu;
export function sourceMentionsBenzoate(source: string): boolean {
  return BENZOATE_SOURCE_RE.test(String(source || '').normalize('NFC'));
}

// "gellan gum" çeviride "jelatin sakızı" olabiliyor (Ambrosial yoğurt): helal/vegan kontrolünü yanlışlıkla jelatinli gösterir.
// Kaynakta jelatin kökü yoksa ve gellan geçiyorsa çeviri düzeltilir.
// "Traubenzucker (Mais)" / "dextrose" dekstrozdur; çeviri bazen "mısır şurubu / corn syrup" yazar (Gårdschips). Kaynakta şurup kökü yokken
// bu çeviri uydurma bir NBŞ kartı doğurur (uygulama çeviriyi yeniden tarar). Metin dekstroza çevrilir.
const DEXTROSE_SOURCE_RE = /traubenzucker|dextros|dekstroz|destros|dextroz|декстроз|ぶどう糖|葡萄糖|포도당/iu;
const CORN_SYRUP_TRANSLATION_RE = /(?:yüksek fruktozlu\s+)?mısır\s+şurubu|(?:high[\s-]*fructose\s+)?corn\s+syrup|glukoz[\s-]*fruktoz\s+şurubu/giu;
export function repairDextroseSyrup(translated: string, source: string): string {
  const src = String(source || '');
  if (!src || sourceMentionsSyrup(src) || !DEXTROSE_SOURCE_RE.test(src)) return translated;
  return String(translated || '').replace(CORN_SYRUP_TRANSLATION_RE, 'dekstroz');
}

export function repairGellanGelatin(translated: string, source: string): string {
  if (!/gell?an|gelan|геллан/i.test(String(source || '')) || /gelat|gelatin|желатин|gélatine|gelatina|gelatine/i.test(String(source || ''))) return translated;
  return String(translated || '').replace(/jelatin\s+(?:sakızı|zamkı|gum)/giu, 'gellan zamkı');
}

// "grasa vegetal no hidrogenada", "non-hydrogenated", "sin grasas trans" hidrojenasyon DEĞİL, tersini söyler (Crökan:
// çeviri "izafi önemsiz trans yağ" kartı çıkardı). Olumsuzlanan kök sayılmaz.
// \b ASCII dışı harfleri kelime saymaz: Sırpça "delimično" (kısmen) sonundaki "no" ile "no hidrogenizovano" (olumsuzlama) sanılıyordu.
const NEGATED_HYDROGENATION_RE = /(?<![\p{L}])(?:no|non|sin|sem|n[ãa]o|nicht|ohne|sans|zonder|ei|ikke|inte|bez|bez|nie|nem|nu|fara|f[aă]r[aă]|without|free of|free from)[\s-]+(?:[\p{L}]+\s+){0,2}?(?:hidro?[gj]\w*|hydro?[gj]\w*|idrog\w*|geh[äa]rt\w*|gehard\w*|hydrog[ée]n[ée]\w*|utwardz\w*|ztu[žz]en\w*)/giu;
const NEHIDROGENAT_RE = /nehidrogen\w*|nehydrog\w*/giu;
// Azodikarbonamid kartı (AB'de yasak bir un işlem maddesi) ağır bir iddiadır: Salchichas Corona'da kaynak "Azicar" (Azúcar)
// yazıyordu, çeviri "Azodikarbonamid" üretti. Kaynakta azodikarbon kökü ya da E927 yoksa kart çeviri hatasıdır.
export const AZODICARBONAMIDE_SOURCE_RE = /azodi?carbon|azodikarbon|azodicarbonamid|azodicarbon|азодикарбон|アゾジカルボンアミド|偶氮甲酰胺|아조디카본|(^|[^0-9a-z])e?\s?-?927\s?a?(?![0-9])/iu;
export function sourceMentionsAzodicarbonamide(source: string): boolean {
  return AZODICARBONAMIDE_SOURCE_RE.test(String(source || '').normalize('NFC'));
}

// Fosfat kartı (EFSA 2019 alım sınırı) çeviri hatasıyla çıkabilir: Tutti Multifruta'da "ACREG: INS 331iii" (sodyum sitrat)
// "trisodyum fosfat (E339)" diye çevrildi. Kaynakta fosfat kökü ya da E338–E343 / E450–E452 numarası yoksa kart atılır.
export const PHOSPHATE_SOURCE_RE = /phosph|fosf|polifos|фосф|磷酸|リン酸|인산|ฟอสเฟต|فوسفات|(^|[^0-9a-z])(?:e|ins)?\s?-?(?:338|339|340|341|343|450|451|452)(?![0-9])/iu;
export function sourceMentionsPhosphate(source: string): boolean {
  return PHOSPHATE_SOURCE_RE.test(String(source || '').normalize('NFC'));
}

// Mısır şurubu / NBŞ kartı da çeviri hatası olabilir: Gårdschips'te "Traubenzucker (Mais)" (dekstroz) "Mısır şurubu" diye çevrildi.
// Kaynakta şurup / fruktoz / glukoz kökü yoksa kart atılır.
export const SYRUP_SOURCE_RE = /sirop|siroop|sirup|syrop|syrup|szirup|szorp|szörp|sirope|xarope|sciroppo|surup|şurup|şurubu|surubu|glucos|glukoz|glukos|glicos|fructos|fruktoz|fruktos|frutos|fructoz|isoglucos|jmaf|jarabe|hfcs|hfc\b|сироп|糖浆|糖漿|果糖|異性化糖|ぶどう糖果糖|液糖|시럽|น้ำเชื่อม|شراب/iu;
// Palm yağı kartı da çeviri hatası olabilir: Pepsi (Vietnam) etiketindeki bozuk "Nudc báo hoa CO" (gazlı su) "palm yağı CO" diye çevrildi.
// Kart ancak kaynak metin palm kökünü (tüm dil takma adları dahil) gösteriyorsa korunur. Latin olmayan alfabeli etiketlerde
// (Arapça, Çince, Rusça…) kaynağı güvenle taramak mümkün olmadığı için kart olduğu gibi bırakılır.
const PALM_SOURCE_RE = /palm|paim|sawit|elaeis|dau co(?![a-z0-9])|oleina|olein|palmu|palma/;
export function sourceMentionsPalm(source: string): boolean {
  const raw = String(source || '');
  const letters = raw.match(/\p{L}/gu) || [];
  const latin = raw.match(/\p{Script=Latin}/gu) || [];
  if (letters.length === 0 || latin.length / letters.length < 0.8) return true;
  const normalized = normalizeHarmfulText(raw).replace(/đ/g, 'd');
  return PALM_SOURCE_RE.test(normalized) || detectHarmfulMatches(raw).some((m) => m.id === 'palm_oil');
}

/** Harflerin en az %80'i Latin ise etiket anahtar kelime taramasıyla güvenle okunabilir (Arapça, Çince, Tayca, Kiril değil). */
export function isMostlyLatinText(text: string): boolean {
  const raw = String(text || '').normalize('NFC');
  const letters = raw.match(/\p{L}/gu) || [];
  if (letters.length === 0) return false;
  return (raw.match(/\p{Script=Latin}/gu) || []).length / letters.length >= 0.8;
}

export function sourceMentionsSyrup(source: string): boolean {
  return SYRUP_SOURCE_RE.test(String(source || '').normalize('NFC'));
}

// AB uyarı etiketli boyalar (Yellow 5/6, Red 40, Quinoline Yellow, Carmoisine, Ponceau 4R) ağır bir iddia taşır: çeviri adı bozup
// kaynakta olmayan bir E-kodu ekleyebilir (Sparletta: "jaune brillant" → "parlak sarı (E110)"). Kart ancak kaynak metin boyayı
// adıyla (tüm dil takma adları) ya da E-numarasıyla gösteriyorsa korunur.
const EU_WARNING_DYE_CODES: Record<string, string> = {
  tartrazine: '102', sunset_yellow: '110', allura_red: '129', quinoline_yellow: '104', carmoisine: '122', ponceau_4r: '124',
};
export const EU_WARNING_DYE_IDS = new Set(Object.keys(EU_WARNING_DYE_CODES));
export function dyeSupportedBySource(id: string, source: string): boolean {
  const code = EU_WARNING_DYE_CODES[id];
  if (!code) return true;
  if (detectHarmfulMatches(source).some((m) => m.id === id)) return true;
  return new RegExp(`(?<![0-9])${code}(?![0-9])`).test(normalizeHarmfulText(source));
}

// Karamel kartı (E150c/d): kaynak karamel kökü ya da 150 numarası göstermiyorsa çeviri uydurmasıdır (Paldo: kaynak "color (car"
// diye kesik, çeviri "karamel" ekledi).
export const CARAMEL_SOURCE_RE = /car[ao]m|karam|karmel|caramel|couleur|zuckerkul|sugar colou?r|burnt sugar|(^|[^0-9a-z])(?:e|ins)?\s?-?150\s?[a-d]?(?![0-9])|кара|焦糖|カラメル|카라멜|ครามาเมล|كراميل|קרמל/iu;
export function sourceMentionsCaramel(source: string): boolean {
  return CARAMEL_SOURCE_RE.test(String(source || '').normalize('NFC'));
}

// Karamel IV kartı (4-MEI) yalnızca kaynak sınıfı (E150c/d, IV, amonyum/sülfit karameli) belirtiyorsa geçerlidir.
export function caramelClassSupportedBySource(source: string): boolean {
  const normalized = normalizeHarmfulText(source);
  return CARAMEL_CLASS_SOURCE_RE.test(normalized) || detectHarmfulMatches(source).some((m) => m.id === 'caramel_iv');
}

export function sourceMentionsHydrogenation(source: string): boolean {
  return HYDROGENATION_STEM_RE.test(String(source || '').normalize('NFC').replace(NEGATED_HYDROGENATION_RE, ' ').replace(NEHIDROGENAT_RE, ' '));
}

// Eritrosin (E127) kartı da çeviri hatası olabilir: Bilz'de "AZORRUBINA" (E122) "eritrosin" diye çevrildi.
// Kaynakta eritrosin kökü ya da 127 numarası yoksa kart atılır.
export const ERYTHROSINE_SOURCE_RE = /er[iy]thros|eritros|эритроз|エリスロシン|赤色3号|赤色三号|에리트로신|赤藓红|(^|[^0-9a-z])e?\s?-?127(?![0-9])|red\s*(?:no\.?\s*|#\s*)?3(?![0-9])|rojo\s*(?:no\.?\s*)?3(?![0-9])|vermelho\s*3(?![0-9])/iu;
export function sourceMentionsErythrosine(source: string): boolean {
  return ERYTHROSINE_SOURCE_RE.test(String(source || '').normalize('NFC'));
}

/** Metindeki E/INS numaraları ("E 320", "INS 621", "antioxidant (320)") normalize edilmiş hâliyle, tekrarsız. */
export function extractENumbers(text: string): string[] {
  const found = normalizeHarmfulText(text).match(/(?<![a-z0-9])e\d{3,4}[a-z]?(?![0-9])/g) || [];
  return Array.from(new Set(found));
}

/**
 * Vietnam/Tayland/Endonezya gibi etiketlerde katkılar yalnızca INS numarasıyla yazılır: "CHẤT ĐIỀU VỊ (621, 951, 631, 627)".
 * Çeviri bu çıplak numaraları kaybedip yanlış ada kayabiliyor (951 → "Acesulfame K"; doğrusu aspartam). Parantez içinde
 * yalnızca 100–1599 arası numaralardan oluşan listeler "E" önekiyle yazılır; yapay zekâ ve sunucudaki E-kodu onarımları
 * böylece kaynaktaki kodu görür. Yıl, miktar ve yüzde ("(2024)", "(500 ml)", "(60%)") dönüştürülmez.
 */
export function expandBareInsLists(text: string): string {
  return String(text || '').replace(
    /(?<=[^\d\s(]\s*|\s)\(\s*(\d{3,4}(?:\s?[a-f])?(?:\s*[,;]\s*\d{3,4}(?:\s?[a-f])?)*)\s*\)/gi,
    (match: string, list: string, offset: number, whole: string) => {
      const numbers = list.match(/\d{3,4}/g) || [];
      if (numbers.length === 0 || numbers.some((n) => Number(n) < 100 || Number(n) > 1599)) return match;
      // "330 ml (330)", "250 g (500)": miktar sonrası parantez INS değildir.
      if (/\d\s*(?:ml|cl|l|g|kg|mg|%)\s*$/i.test(whole.slice(Math.max(0, offset - 12), offset))) return match;
      // "(150 d)" → "(E150d)": harf öncesindeki boşluk atılır.
      return `(${list.replace(/(\d{3,4})(?:\s?([a-f]))?/gi, (_m: string, n: string, l?: string) => `E${n}${l || ''}`)})`;
    },
  );
}

export function containsAlias(haystack: string, alias: string): boolean {
  const needle = normalizeHarmfulText(alias);
  if (!needle) return false;
  if (needle.length <= 4 || /^e\d/.test(needle)) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(haystack);
  }
  return haystack.includes(needle);
}

// Yağ karışımı listeleri: "Bitkisel Yağ (Palm, Ayçiçek, Kanola)", "vegetable oils
// (palm, rapeseed)", "huile végétale (palme, colza)". Palm burada tek kelime olarak
// geçer; "palm yağı" gibi tam adlar aranırsa kaçar. Yağ kelimesinden sonra gelen
// parantez/liste içinde ayrı bir "palm" kelimesi aranır.
const OIL_WORDS = '(?:yag|yagi|yaglar|yaglari|oil|oils|fat|fats|huile|huiles|graisse|graisses|grasse|grasses|olie|olien|vet|vetten|aceite|aceites|grasa|grasas|ol|ole|fett|fette|olio|oli|grasso|grassi|oleo|oleos|gordura|gorduras|масло|масла|жир|жиры|grasime|grasimi|ulei|uleiuri|minyak|lemak)';
const PALM_WORD_RE = /(^|[^a-z0-9а-я])(palm|palme|palma|palmiye|palmier|sawit|пальмовое|пальмовый|пальма)(?![a-z0-9а-я])(?!\s*(?:kernel|cekirdeg|cekirdek|ker))/;
const OIL_LIST_RE = new RegExp(`(?<![a-z0-9а-я])${OIL_WORDS}(?![a-z0-9а-я])[^(:]{0,40}?[(:]([^)]{1,160})`, 'g');

function hasPalmInOilList(lower: string): boolean {
  for (const match of lower.matchAll(OIL_LIST_RE)) {
    if (PALM_WORD_RE.test(match[1])) return true;
  }
  return false;
}

// ── İşlenmiş et (IARC 2015, Grup 1) ────────────────────────────────────
// Bir katkı değil, ürün kategorisi: sucuk, salam, sosis, jambon, pastırma, bacon …
// Nitrit içermeyen ("nitritsiz", acerola/kereviz tozlu) ürünler de bu kategoridedir.
// Ürün adı / OFF kategorisi ile tanınır; içindekiler varsa et içermesi de şarttır.
const PROCESSED_MEAT_RE = /(^|[^a-z])(sosis|sucuk|salam(?!ura)|salami|salame|pastirma|jambon|kavurma|sausages?|bacon|pastrami|pepperoni|frankfurters?|hot ?dogs?|corned beef|jerky|(meat|snack|beef|chicken|turkey|pork) sticks?|meat snacks?|biltong|luncheon meat|cold cuts|deli meats?|prepared meats?|cured meats?|processed meats?|charcuteries?|(smoked|cooked|sliced|parma|honey|serrano) ham|saucisses?|saucissons?|chorizos?|lardons?|rillettes|merguez|andouilles?|speck(?!ul)|salchich|jamon|embutidos?|fuet|sobrasada|lomo embuchado|cecina|prosciutto|mortadella|salsicc|cotechino|bresaola|pancetta|guanciale|kielbas|kabanos|parowk|szynka|колбас|сосис|ветчин|бекон|سجق|مرتديلا|((hindi|dana|tavuk|piliç|pilic|et) fume)|(fume (hindi|dana|tavuk|et))|(smoked (turkey|chicken|beef|meat|pork))|tutsulenmis et)|wurst|schinken|worst/;
// Yalnızca ürün adı/kategorisinde aranır ("huile végétale" içeren gerçek bir saucisson yanlışlıkla elenmesin).
const MEAT_FREE_RE = /(vegan|vegetari|vejetaryen|veggie|plant ?based|bitki ?bazli|bitkisel bazli|vegetale?s?(?![a-z])|meat ?free|meatless|sans viande|fleischlos|sin carne|senza carne|vleesvrij|tofu|seitan)/;
const MEAT_WORD_RE = /(^|[^a-z])(et|eti|etleri|etler|meat|pork|domuz|dana|sigir|beef|tavuk|chicken|hindi|turkey|kuzu|lamb|mutton|veal|bacon|viande|porc|boeuf|poulet|dinde|volaille|veau|fleisch|schwein|rind|geflugel|pute|carne|cerdo|maiale|suino|manzo|pollo|tacchino|varken|kip|rund|vlees|mieso|wieprz|lih[aä][a-zä]*|sian|naudan|kalkkun[a-zä]*|[a-zæøå]*(?:k[øo]d|k[öo]tt|kj[øo]tt)(?![a-zæøå]))/;

/** Kategori uyarıları için ürün bağlamı: ad + OFF kategori etiketleri. */
export function harmfulProductContext(product: { name?: unknown; product_name?: unknown; categories_tags?: unknown } | null | undefined): string {
  if (!product) return '';
  const tags = Array.isArray(product.categories_tags) ? product.categories_tags.filter((tag) => typeof tag === 'string') : [];
  return [product.name, product.product_name, ...tags].filter((v) => typeof v === 'string' && v).join(' ');
}

/** Ürün adı/kategorisine göre işlenmiş et mi (içindekiler varsa et de içermeli). */
// "Nitritsiz" kürlenmiş ürünlerde nitrit kaynağı: kültürlenmiş kereviz tozu, kereviz suyu tozu,
// nitrit tuzu. Et ile birlikte geçiyorsa ürün kürlenmiş (işlenmiş) ettir; ad tanınmasa da.
const CURING_AGENT_RE = /(kulturlenmis kereviz|fermente kereviz|kereviz suyu tozu|cultured celery|fermented celery|celery juice powder|celery juice concentrate|curing salt|nitrit tuzu|pokelsalz|sel nitrite|sale nitritato)/;
// Kürlenme yolunda "et" kelimesi aranmaz (Fransızca "et" = "ve"; ör. "sel et poivre").
const MEAT_WORD_STRICT_RE = new RegExp(MEAT_WORD_RE.source.replace('(et|eti|', '(eti|'));

// Balık eti / surimi IARC'nin işlenmiş et tanımına (kırmızı et ve kümes hayvanı) girmez: Tayland'ın balık
// sosisi (CP More, "Balık eti %70") işlenmiş et sayılıyordu. Et kelimesi yalnızca balıkla birlikteyse sayılmaz.
const FISH_MEAT_RE = /(balik|fish|poisson|pescado|pesce|peixe|fisch|vis|ton|tuna|somon|salmon|uskumru|sardalya|mackerel|surimi)\s+(eti|etleri|meat|flesh|fillet|filetosu)|(chair|carne|polpa) (de |di )?(poisson|pescado|pesce|peixe)/g;

const FRENCH_TEXT_RE = /(^|[^a-z])(de|du|des|au|aux|avec)(?![a-z])/;

export function isProcessedMeatProduct(productContext: string, ingredientsText?: string): boolean {
  const context = normalizeHarmfulText(productContext);
  const ingredients = normalizeHarmfulText(ingredientsText || '').replace(FISH_MEAT_RE, ' fish ');
  if (context && MEAT_FREE_RE.test(context)) return false;
  if (ingredients && CURING_AGENT_RE.test(ingredients) && MEAT_WORD_STRICT_RE.test(ingredients)) return true;
  if (!context || !PROCESSED_MEAT_RE.test(context)) return false;
  // Fransızca metinde "et" = "ve": "Saumon 40% et saumon fumé" (OFF'ta "prepared meats" sayılmış somon rillettes) et değildir.
  const meatWord = FRENCH_TEXT_RE.test(ingredients) ? MEAT_WORD_STRICT_RE : MEAT_WORD_RE;
  return !ingredients || meatWord.test(ingredients);
}

/**
 * @param productContext Ürün adı + OFF kategori etiketleri: içerik metninden anlaşılamayan
 *   kategori uyarıları (işlenmiş et) için.
 */
// "Fosfat eklenmemiş", "Bez dodanog mononatrijevog glutaminata", "no added MSG": maddenin OLMADIĞINI
// söyleyen ifadeler katkı uyarısı üretmez (Pikok sosiste "MSG eklenmemiş" yazarken MSG kartı çıkıyordu).
const NOT_ADDED_RE = /(does not contain|doesn t contain|contains no|free from|free of|nao contem|no contiene|ne contient pas de|ne contient pas|enthalt kein|enthalt keine)\s+[^,;().]{1,40}|(no|without|bez|sans|ohne|sin|senza|sem|zero)\s+(added|dodan[a-z]*|ajoute[a-z]*|zugesetzt[a-z]*|anadid[a-z]*|aggiunt[a-z]*|adicionad[a-z]*)\s+[^,;().]{1,60}|[^,;().]{1,60}?\s(eklenmemis[a-z]*|ilave edilmemis[a-z]*|katilmamis[a-z]*)(?=\s*($|[,;).]))|(?:sin|sem|sans|ohne|senza|libre de|livre de|zonder|bez|no|without)\s+nitrit[a-z]*(?:\s+(?:anadid[a-z]*|adicionad[a-z]*))?|nitrit[a-z]*\s+(?:free|frei|gratis|libre|livre)|nitrit(?:siz|[a-z]*\s+(?:icermez|icermemektedir|ilavesiz|ilave edilmemis|katilmamis|eklenmemis|yoktur))|(?:sin|sem|sans|ohne|senza|libre de|livre de|zonder|bez|no|without|kein[a-z]*|geen)\s+(?:zugesetzt[a-z]*\s+|anadid[a-z]*\s+|added\s+)?(?:glutamat[a-z]*|glutamaat[a-z]*|glutamate|glutamato|msg)(?:\s+(?:zugesetzt|anadido|added))?|(?:glutamat[a-z]*|glutamaat[a-z]*|glutamate|glutamato|msg)\s+(?:free|frei|libre|livre|gratis|vrij|icermez|ilavesiz)/g;

// "Sülfit amonyak karameli" (E150d), karamelin üretim yöntemidir; sülfit alerjeni/katkısı değil. Yapay zekâ çevirisinde
// "amonyak‑sülfit karamel" olarak geçince sülfit kartı çıkıyordu (Roshen: "karmel amoniakalno-siarczynowy"). Sınıf IV karamel sayılır.
const SULPHITE_CARAMEL_RE = /(?:caram\w*|karamel\w*|karmel\w*|zuckerkul\w*|sockerkul\w*|sukkerkul\w*)[^,;()]{0,28}?(?:sulf\w+|sulph\w+|siarczyn\w+|sulfit\w*)|(?:sulf\w+|sulph\w+|siarczyn\w+)[^,;()]{0,28}?(?:caram\w*|karamel\w*|karmel\w*)/g;

// Besin değeri tablosundaki "Trans Yağ 0 g" / "Grasa Trans 0g" satırı bir içerik değil, ölçümdür (etiket OCR'ında
// tablo da içerik metnine karışır; Zenú sosis etiketinde bu satır "trans yağ" kartı çıkarıyordu).
// Başlıklar ayrı, değerler ayrı sütunda okunursa ("Trans fat Monounsaturated fat Polyunsaturated fat … Per 100 g", Woolworths Tortilla)
// satır "trans fat" + sonraki tablo başlığı olarak görünür; "<0,1 g" kaçışlı ("&lt;0,1 g") da olabilir.
const NUTRITION_TRANS_RE = /\b(?:trans[\s-]*(?:fat|fats|fatty acids?|yağ|yag|fett|fettsäuren|fettsyror)|(?:grasas?|gorduras?|gordura|acides? gras|acidi grassi|vet(?:ten)?)\s+trans)\s*:?\s*(?:(?:(?:&lt;|<)\s*)?\d[\d.,]*\s*(?:g|gr|mg)\b|(?=(?:mono|poly|saturated|cholesterol|dietary|carbohydrate|sodium|protein|total|per\s+\d)))/giu;
export const stripNutritionTrans = (text: string): string => String(text || '').replace(NUTRITION_TRANS_RE, ' ');

export function detectHarmfulMatches(ingredientsText: string, productContext?: string): HarmfulMatch[] {
  // "İçerebilir / may contain / puede contener …" kısmı bulaşma uyarısıdır, katkı değil (salamda "sülfit içerebilir").
  const lower = normalizeHarmfulText(stripNutritionTrans(splitTraceText(ingredientsText).main)).replace(NOT_ADDED_RE, ' ').replace(SULPHITE_CARAMEL_RE, ' caramel iv ');
  if (!lower) return [];

  const hasVitaminC = containsAlias(lower, 'ascorbic') || containsAlias(lower, 'vitamin c') || containsAlias(lower, 'vitamina c') || containsAlias(lower, 'vitamine c') || containsAlias(lower, 'e300') || containsAlias(lower, 'askorbik');
  const matches: HarmfulMatch[] = [];

  for (const item of HARMFUL_PATTERNS) {
    if (item.aliases.some((alias) => containsAlias(lower, alias))) {
      matches.push({ id: item.id, name: item.name });
    }
  }

  if (!matches.some((m) => m.id === 'palm_oil') && hasPalmInOilList(lower)) {
    matches.push({ id: 'palm_oil', name: 'Palm Oil' });
  }

  // Etikette "kısmen" mi "tamamen" mi olduğu yazmayan hidrojene yağ: tamamen
  // hidrojenize yağda trans yağ yoktur, kısmen olanda vardır. Tür belirtilmemişse
  // (AB/TR mevzuatı bunu yazmayı zorunlu tutar) ihtiyaten işaretlenir.
  if (
    !matches.some((m) => m.id === 'trans_fat') &&
    HYDROGENATED_ALIASES.some((alias) => containsAlias(stripNonHydrogenated(lower), alias)) &&
    !FULLY_HYDROGENATED_ALIASES.some((alias) => containsAlias(lower, alias))
  ) {
    matches.push({ id: 'hydrogenated_unspecified', name: 'Hydrogenated Oil (type not specified)' });
  }

  if (
    hasVitaminC &&
    // Benzoat kartı tüm dil takma adlarını taşır ("benzoato de sodio", "natriumbenzoat"…): birleşik uyarı da kaynak dilde çalışsın.
    (matches.some((m) => m.id === 'benzoate') || ['sodium benzoate', 'potassium benzoate', 'e211', 'e212', 'e213', 'sodyum benzoat']
      .some((alias) => containsAlias(lower, alias)))
  ) {
    matches.push({ id: 'benzoate_ascorbate', name: 'Sodium Benzoate + Vitamin C' });
    // Birleşik uyarı tek başına benzoat uyarısını kapsar.
    const plain = matches.findIndex((m) => m.id === 'benzoate');
    if (plain >= 0) matches.splice(plain, 1);
  }

  // Nitrit kartı IARC işlenmiş et sınıflandırmasını zaten açıklar; ikisi birden gösterilmez.
  if (!matches.some((m) => m.id === 'nitrite') && isProcessedMeatProduct(productContext || '', ingredientsText)) {
    matches.push({ id: 'processed_meat', name: 'Processed Meat (IARC Group 1)' });
  }

  // Bebek mamasında kalsiyum/potasyum fosfat zorunlu mineral kaynağıdır, fosfat katkı uyarısı verilmez.
  if (productContext && isInfantFormulaText(productContext)) {
    const at = matches.findIndex((m) => m.id === 'phosphate');
    if (at >= 0) matches.splice(at, 1);
  }

  const seen = new Set<string>();
  return matches.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export function harmfulKeywordScore(ingredientsText: string): number {
  return detectHarmfulMatches(ingredientsText).length * 12;
}

// Güvenlik ağı eklenen maddelerin Türkçe adları (diğer dillerde E-numaralı
// uluslararası ad kullanılır). Anahtar: HARMFUL_PATTERNS id'si.
const TURKISH_NAMES: Record<string, string> = {
  bha_bht: 'BHA (E320)',
  bht: 'BHT (E321)',
  benzoate: 'Benzoatlar (E210–E213)',
  palm_oil: 'Palmiye Yağı (Palm Oil)',
  palm_kernel_oil: 'Palm Çekirdeği Yağı (Palm Kernel Oil)',
  hfcs: 'Mısır Şurubu / Glikoz-Fruktoz Şurubu (NBŞ)',
  trans_fat: 'Kısmen Hidrojenize Yağ',
  hydrogenated_unspecified: 'Hidrojene Yağ (türü belirtilmemiş)',
  carmoisine: 'Karmoisin / Azorubin (E122)',
  ponceau_4r: 'Ponso 4R (E124)',
  steviol: 'Steviol Glikozitler (E960)',
  sucralose: 'Sukraloz (E955)',
  aluminium: 'Alüminyum içeren katkılar (E173, E520–E523, E541)',
  nitrite: 'Sodyum Nitrit',
  bromate: 'Potasyum Bromat',
  titanium_dioxide: 'Titanyum Dioksit (E171)',
  caramel_iv: 'Karamel Renklendirici (E150c/E150d)',
  msg: 'Monosodyum Glutamat (E621)',
  aspartame: 'Aspartam (E951)',
  acesulfame: 'Asesülfam-K (E950)',
  saccharin: 'Sakarin (E954)',
  tartrazine: 'Tartrazin (E102)',
  allura_red: 'Allura Kırmızısı (E129)',
  sunset_yellow: 'Gün Batımı Sarısı (E110)',
  quinoline_yellow: 'Kinolin Sarısı (E104)',
  erythrosine: 'Eritrosin (E127)',
  phosphate: 'Fosfatlar / Fosforik Asit (E338–E343, E450–E452)',
  carrageenan: 'Karagenan (E407)',
  polysorbate_80: 'Polisorbatlar (E432–E436)',
  cmc: 'Karboksimetilselüloz (E466)',
  bvo: 'Bromlu Bitkisel Yağ',
  cyclamate: 'Siklamat (E952)',
  propylparaben: 'Propilparaben (E216)',
  sulfite: 'Sülfitler (E220–E228)',
  benzoate_ascorbate: 'Sodyum Benzoat + C Vitamini',
  processed_meat: 'İşlenmiş Et (IARC Grup 1)',
};

export function localizedHarmfulName(match: HarmfulMatch, language?: string): string {
  const lang = String(language || '').toLowerCase();
  if (lang === 'tr' || lang === 'turkish') return TURKISH_NAMES[match.id] || match.name;
  return match.name;
}

/** Metne karşılık gelen desen id'si; özel kurallı hidrojene yağ dahil. */
function findPatternId(normalizedText: string): string | null {
  const pattern = HARMFUL_PATTERNS.find((p) => p.aliases.some((alias) => containsAlias(normalizedText, alias)));
  if (pattern) return pattern.id;
  if (HYDROGENATED_ALIASES.some((alias) => containsAlias(stripNonHydrogenated(normalizedText), alias))) return 'hydrogenated_unspecified';
  return null;
}


function harmfulItemText(item: Record<string, unknown> | string): string {
  if (typeof item === 'string') return item;
  const foundIn = Array.isArray(item.found_in) ? (item.found_in as unknown[]).join(' ') : '';
  return `${String(item.name || '')} ${foundIn}`.trim();
}


// Açıklamalar yalnızca doğrulanmış kanıt tablosundan gelir (additiveEvidence.ts).
function harmfulRiskText(id: string, language?: string): string | undefined {
  const entry = additiveEvidence(id);
  if (!entry) return undefined;
  const lang = String(language || '').toLowerCase();
  if (lang === 'tr' || lang === 'turkish') return entry.tr;
  if (lang === 'en' || lang === 'english') return entry.en;
  return undefined;
}

/**
 * Bir madde adını (ör. "palm oil") bilinen bir desene eşleyip Türkçe kullanıcıya Türkçe adını döner
 * ("Palmiye Yağı (Palm Oil)"). Bilinmeyen adlar ve diğer diller değişmeden kalır.
 */
export function localizeHarmfulIngredientName(name: string, language?: string): string {
  const lang = String(language || '').toLowerCase();
  if (lang !== 'tr' && lang !== 'turkish') return name;
  const id = findPatternId(normalizeHarmfulText(name));
  if (!id) return name;
  return TURKISH_NAMES[id] || name;
}

/** Madde adı/ found_in bu desene karşılık geliyorsa desen id'sini döner. */
function patternIdForItem(item: Record<string, unknown> | string): string | null {
  // Kategori uyarısı (işlenmiş et) metinden değil, ürün adından gelir; daha önce
  // eklenmiş kendi girdimiz (evidence_id) yeniden çalıştırmada korunur.
  if (typeof item === 'object' && item.evidence_id === 'processed_meat') return 'processed_meat';
  // Güvenlik ağının etiketten bulup eklediği madde kendi kimliğini taşır: "Sodyum Benzoat + C Vitamini"
  // adı metinden çözülünce "benzoate" çıkıyor ve birleşik uyarı kayboluyordu. (Etikette bulunma şartı yine geçerli.)
  if (typeof item === 'object' && typeof item.evidence_id === 'string' && additiveEvidence(item.evidence_id)) return item.evidence_id;
  const text = normalizeHarmfulText(harmfulItemText(item));
  if (!text) return null;
  return findPatternId(text);
}

/** Aynı katkı maddesini (ad veya E-numarası bazında) tekilleştirir. */
export function dedupeHarmfulList<T extends Record<string, unknown> | string>(list: T[]): T[] {
  const seenNames = new Set<string>();
  const seenCodes = new Set<string>();
  const result: T[] = [];
  for (const item of list) {
    const text = harmfulItemText(item);
    const name = normalizeHarmfulText(typeof item === 'string' ? item : String(item.name || ''));
    const codes = (normalizeHarmfulText(text).match(/(?<![a-z0-9])e[0-9]{3}[a-z]?(?![a-z0-9])/g) || []);
    if (name && seenNames.has(name)) continue;
    if (codes.length > 0 && codes.every((code) => seenCodes.has(code))) continue;
    if (name) seenNames.add(name);
    codes.forEach((code) => seenCodes.add(code));
    result.push(item);
  }
  return result;
}

export function applyHarmfulSafetyNet(
  ingredientsText: string,
  aiList: unknown[],
  language?: string,
  /** Dilden bağımsız ek metin: OFF içerik/katkı kodları ve yapay zekânın İngilizce adları. */
  canonicalText?: string,
  /** Ürün adı + OFF kategori etiketleri (işlenmiş et gibi kategori uyarıları için). */
  productContext?: string,
): Array<Record<string, unknown> | string> {
  const merged: Array<Record<string, unknown> | string> = Array.isArray(aiList)
    ? aiList.filter((item): item is Record<string, unknown> | string =>
      typeof item === 'string' || Boolean(item && typeof item === 'object'))
    : [];

  const detected = detectHarmfulMatches([ingredientsText, canonicalText || ''].filter(Boolean).join('\n'), productContext);
  // Yapay zekânın bildirdiği madde etikette (çevrilmiş metin, OFF kodları veya İngilizce adlar) yoksa
  // gösterilmez: Alpen Gold Picnic'te listede hiç fosfat yokken "Fosfatlar" kartı çıkıyordu.
  const detectedIds = new Set(detected.map((match) => match.id));
  for (const match of detected) {
    // AI zaten (herhangi bir dilde) bu maddeyi bildirdiyse tekrar ekleme. Kartın kimliği esas alınır, metni değil:
    // AI birkaç maddeyi tek kartta birleştirince ("Hidrojene palm çekirdeği yağı (BHT)") kart yalnızca palm
    // çekirdeği sayılıyor, metinde geçen BHT ve hidrojene yağ kartları hiç eklenmiyordu (Nestlé Super 8).
    const already = merged.some((item) => patternIdForItem(item) === match.id);
    if (already) continue;
    const risk = harmfulRiskText(match.id, language);
    merged.push({
      name: localizedHarmfulName(match, language), found_in: [], ...(risk ? { risk } : {}),
      evidence_id: match.id,
    });
  }

  // Yalnızca doğrulanmış kanıt tablosunda karşılığı olan maddeler gösterilir:
  // yapay zekânın listemiz dışında "zararlı" dediği maddeler (kaynağı
  // doğrulanmamış iddia) atılır. Açıklama ve kaynaklar tablodan gelir; yapay
  // zekânın yazdığı kaynaklar/URL'ler hiçbir zaman gösterilmez.
  const enriched: Array<Record<string, unknown>> = [];
  const seenIds = new Set<string>();
  for (const item of merged) {
    const id = patternIdForItem(item);
    const evidence = id ? additiveEvidence(id) : undefined;
    // İşlenmiş et ürün bağlamıyla (ad + kategori) bulunur; önceki çalıştırmanın doğruladığı kayıt bağlamsız
    // tekrar çalıştırmada da korunur.
    const verifiedByContext = id === 'processed_meat' && typeof item === 'object' && item.evidence_id === 'processed_meat';
    if (!id || !evidence || seenIds.has(id) || !(detectedIds.has(id) || verifiedByContext)) continue;
    seenIds.add(id);
    const base: Record<string, unknown> = typeof item === 'string' ? { name: item, found_in: [] } : { ...item };
    delete base.sources;
    delete base.references;
    base.name = localizeHarmfulIngredientName(String(base.name || ''), language);
    const curated = harmfulRiskText(id, language);
    // tr/en: her zaman doğrulanmış metin. Diğer dillerde yapay zekânın aynı
    // kurallarla yazdığı metin; yoksa İngilizce doğrulanmış metin.
    // Model "risk" yerine "-" yazabilir (bkz. groq route, OUTPUT LENGTH): o zaman doğrulanmış İngilizce metin.
    const aiRisk = typeof base.risk === 'string' && /\p{L}/u.test(base.risk) ? base.risk : '';
    base.risk = curated || aiRisk || evidence.en;
    base.level = evidence.level;
    base.sources = evidence.sources.map((name) => ({ name }));
    base.evidence_id = id;
    enriched.push(base);
  }

  return dedupeHarmfulList(enriched);
}

/** Kanıt tablosundaki desenlerin kapsadığı E-kodları (ör. "e338", "e150d"). */
export function knownConcernECodes(): Set<string> {
  const codes = new Set<string>();
  for (const pattern of HARMFUL_PATTERNS) {
    for (const alias of pattern.aliases) {
      const code = normalizeHarmfulText(alias);
      if (/^e\d{3,4}[a-z]?$/.test(code)) codes.add(code);
    }
  }
  return codes;
}


/**
 * Görüntüleme için: açıklaması, düzeyi ve kaynakları birebir aynı olan maddeleri (ör. Southampton
 * boyaları E102, E110, E129) tek kartta, adları " · " ile birleştirerek gösterir. Puan etkilenmez.
 */
export function groupHarmfulForDisplay<T>(items: T[]): T[] {
  const groups = new Map<string, Record<string, unknown>>();
  const result: T[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') { result.push(item); continue; }
    const record = item as Record<string, unknown>;
    const risk = typeof record.risk === 'string' ? record.risk.trim() : '';
    if (!risk) { result.push(item); continue; }
    const sources = Array.isArray(record.sources)
      ? record.sources.map((src) => String((src as { name?: unknown })?.name ?? src)).join('|')
      : '';
    const key = `${risk}\u0000${String(record.level || '')}\u0000${sources}`;
    const existing = groups.get(key);
    if (existing) {
      existing.name = `${String(existing.name || '')} · ${String(record.name || '')}`;
      continue;
    }
    const copy = { ...record };
    groups.set(key, copy);
    result.push(copy as T);
  }
  return result;
}

const SPECIAL_MATCH_NAMES: Record<string, string> = {
  hydrogenated_unspecified: 'Hydrogenated Oil (type not specified)',
  benzoate_ascorbate: 'Sodium Benzoate + Vitamin C',
  processed_meat: 'Processed Meat (IARC Group 1)',
};

/**
 * Sonuç kartında gösterilen (kanıt tablosundan doğrulanmış) maddelerin id'leri. Puan bu listeyi de
 * sayar: çeviri bir E-kodunu düşürse bile (ör. "621") yapay zekâ orijinal etiketten bulduysa kart ile
 * puan tutarlı kalır.
 */
export function reportedHarmfulMatches(items: unknown): HarmfulMatch[] {
  if (!Array.isArray(items)) return [];
  const result: HarmfulMatch[] = [];
  for (const item of items) {
    const id = item && typeof item === 'object' ? String((item as Record<string, unknown>).evidence_id || '') : '';
    if (!id || result.some((m) => m.id === id)) continue;
    const name = HARMFUL_PATTERNS.find((p) => p.id === id)?.name || SPECIAL_MATCH_NAMES[id];
    if (name) result.push({ id, name });
  }
  return result;
}
