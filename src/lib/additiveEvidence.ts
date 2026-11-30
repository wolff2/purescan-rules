// ═══════════════════════════════════════════════════════════════════
// PureScan — katkı maddeleri için DOĞRULANMIŞ kanıt tablosu
//
// Uygulamada bir katkı hakkında gösterilen her açıklama bu tablodan gelir.
// Kural: her iddia adı verilen bir otoritenin (WHO, IARC, EFSA, FDA, AB
// mevzuatı) yayımlanmış kararına veya sınıflandırmasına dayanır; dil ihtiyatlıdır
// ("ilişkilendirilmiştir", "sınıflandırmıştır") ve hiçbir yerde bir ürünün
// hastalığa YOL AÇTIĞI söylenmez. Yeni madde eklerken aynı kurala uyun.
//
// level:
//   'regulatory' → resmi bir yasak, kısıtlama, zorunlu uyarı veya IARC
//                  sınıflandırması var.
//   'caution'    → madde onaylı; yalnızca genel beslenme önerisi (ör. WHO)
//                  veya süren araştırma var.
// ═══════════════════════════════════════════════════════════════════

export type EvidenceLevel = 'regulatory' | 'caution';

export type AdditiveEvidence = {
  level: EvidenceLevel;
  /** Dile bağlı olmayan kısa kaynak adları (otorite, yıl, belge). */
  sources: string[];
  tr: string;
  en: string;
};

const WHO_SWEETENERS = 'WHO (2023) — Guideline on use of non-sugar sweeteners';
const SOUTHAMPTON_SOURCES = [
  'EU Regulation (EC) 1333/2008, Annex V (mandatory warning label)',
  'McCann et al. (2007), The Lancet',
];
const SOUTHAMPTON_TR = 'AB, bu renklendiriciyi içeren gıdalarda "çocuklarda aktivite ve dikkat üzerinde olumsuz etkisi olabilir" uyarısını zorunlu tutar (Tüzük 1333/2008). Bu kural, İngiltere\'de yapılan bir çalışmada (Southampton, The Lancet 2007) bazı renklendirici karışımlarının bazı çocuklarda hiperaktivite artışıyla ilişkilendirilmesine dayanır. ABD\'de böyle bir etiket zorunlu değildir; bu bir mevzuat farkıdır, kesinleşmiş bir neden-sonuç ilişkisi değildir.';
const SOUTHAMPTON_EN = 'The EU requires foods containing this colour to carry the warning "may have an adverse effect on activity and attention in children" (Regulation 1333/2008). The rule is based on a UK study (Southampton, The Lancet 2007) that associated certain colour mixtures with increased hyperactivity in some children. No such label is required in the USA; this is a regulatory difference, not a confirmed cause-and-effect relationship.';
const SWEETENER_TR = 'Düzenleyiciler (EFSA, FDA, JECFA) bu tatlandırıcıyı onaylı kullanım düzeylerinde güvenli kabul eder. WHO\'nun 2023 rehberi ise kilo kontrolü amacıyla şekersiz tatlandırıcıların düzenli kullanılmasını önermez. Bu bir zarar kararı değil, genel bir beslenme önerisidir.';
const SWEETENER_EN = 'Regulators (EFSA, FDA, JECFA) consider this sweetener safe at approved use levels. WHO\'s 2023 guideline advises against relying on non-sugar sweeteners for weight control. This is a general dietary recommendation, not a finding of harm.';

export const ADDITIVE_EVIDENCE: Record<string, AdditiveEvidence> = {
  trans_fat: {
    level: 'regulatory',
    sources: ['WHO — REPLACE trans fat elimination (2018)', 'FDA (2015) — PHOs no longer GRAS', 'EU Regulation (EU) 2019/649'],
    tr: 'Kısmen hidrojenize yağlar endüstriyel trans yağ içerir. WHO, trans yağ alımını kalp-damar hastalığı riskinin artmasıyla tutarlı biçimde ilişkilendirir ve gıdalardan çıkarılmasını hedefler. ABD (FDA, 2015) bu yağların güvenli kabul statüsünü kaldırmış, AB ise trans yağı 100 g yağda 2 g ile sınırlamıştır (Tüzük 2019/649).',
    en: 'Partially hydrogenated oils contain industrial trans fats. WHO consistently associates trans fat intake with increased cardiovascular disease risk and aims to eliminate it from foods. The US (FDA, 2015) removed their "generally recognised as safe" status, and the EU limits trans fat to 2 g per 100 g of fat (Regulation 2019/649).',
  },
  hydrogenated_unspecified: {
    level: 'caution',
    sources: ['EU Regulation (EU) 1169/2011, Annex VII', 'WHO — REPLACE trans fat elimination (2018)'],
    tr: 'Etikette yağın "kısmen" mi "tamamen" mi hidrojenize edildiği yazmıyor; AB gıda etiketleme mevzuatı (Tüzük 1169/2011) bu ibareyi zorunlu tutar. Kısmen hidrojenize yağlar trans yağ içerir ve WHO trans yağı kalp-damar riskiyle ilişkilendirir. Tamamen hidrojenize yağlarda trans yağ yoktur ama doymuş yağ oranı yüksektir. Türü belirtilmediği için ihtiyaten gösterilmektedir.',
    en: 'The label does not say whether the oil is "partially" or "fully" hydrogenated, which EU labelling law requires (Regulation 1169/2011). Partially hydrogenated oils contain trans fats, which WHO associates with cardiovascular risk; fully hydrogenated oils contain no trans fat but are high in saturated fat. Shown as a precaution because the type is not stated.',
  },
  nitrite: {
    level: 'regulatory',
    sources: ['IARC Monographs Vol. 114 (2015) — processed meat, Group 1', 'EFSA (2017) — re-evaluation of nitrites and nitrates'],
    tr: 'IARC (2015), işlenmiş et tüketimini (tek başına nitriti değil, bir kategori olarak) sık ve uzun süreli tüketimde kolorektal kanserle ilişkili kanıtlara dayanarak "Grup 1" olarak sınıflandırmıştır. EFSA (2017), nitritin vücutta ve üründe nitrozamin oluşumuna katkıda bulunabileceğini belirtmiş, onaylı düzeylerde maruziyetin kabul edilebilir sınırlar içinde olduğu sonucuna varmıştır. Bu sınıflandırma kanıtın gücünü gösterir; tek bir ürün veya kişi için risk düzeyini göstermez.',
    en: 'IARC (2015) classified processed meat consumption (as a category, not nitrite alone) as "Group 1" based on evidence associating frequent, long-term consumption with colorectal cancer. EFSA (2017) noted that nitrite may contribute to nitrosamine formation and concluded that exposure at approved levels is within acceptable limits. The classification reflects strength of evidence, not the risk from a single product or for one person.',
  },
  processed_meat: {
    level: 'regulatory',
    sources: ['IARC Monographs Vol. 114 (2015) — processed meat, Group 1', 'WHO (2015) — Q&A on the carcinogenicity of red and processed meat'],
    tr: 'IARC (2015), işlenmiş eti (tuzlama, kürleme, fermantasyon veya tütsüleme ile hazırlanan sosis, salam, sucuk, jambon, pastırma, bacon gibi ürünler) sık ve uzun süreli tüketimde kolorektal kanserle ilişkili kanıtlara dayanarak "Grup 1" olarak sınıflandırmıştır. Bu sınıflandırma nitrit içermeyen ürünleri de kapsar. WHO, günlük 50 g işlenmiş et tüketiminin kolorektal kanser riskini yaklaşık %18 artırdığını bildirmiştir. Sınıflandırma kanıtın gücünü gösterir; tek bir ürün veya kişi için risk düzeyini göstermez.',
    en: 'IARC (2015) classified processed meat (meat preserved by salting, curing, fermentation or smoking, such as sausages, salami, ham, bacon and pastrami) as "Group 1", based on evidence associating frequent, long-term consumption with colorectal cancer. The classification also covers products made without added nitrite. WHO reported that each 50 g of processed meat eaten daily raises colorectal cancer risk by about 18%. The classification reflects strength of evidence, not the risk from a single product or for one person.',
  },
  bha_bht: {
    level: 'regulatory',
    sources: ['IARC Monographs Supplement 7 (1987) — BHA Group 2B', 'EFSA (2011) — re-evaluation of BHA (E320)'],
    tr: 'IARC, BHA\'yı (E320) ağırlıklı olarak hayvan çalışmalarına dayanarak "Grup 2B — insanlar için olası kanserojen" olarak sınıflandırmıştır. EFSA, onaylı kullanım düzeylerini güvenli kabul eder.',
    en: 'IARC classifies BHA (E320) as "Group 2B — possibly carcinogenic to humans", mainly on the basis of animal studies. EFSA considers approved use levels safe.',
  },
  bht: {
    level: 'caution',
    sources: ['EFSA (2012) — re-evaluation of BHT (E321)', 'IARC Monographs Supplement 7 (1987) — BHT Group 3'],
    tr: 'EFSA (2012), BHT (E321) için 0,25 mg/kg vücut ağırlığı kabul edilebilir günlük alım belirlemiştir. IARC, BHT\'yi "Grup 3 — insanlarda kanserojenliği sınıflandırılamaz" grubunda tutar. Onaylı düzeylerde kullanımı güvenli kabul edilir; bazı ülkeler kullanımını sınırlar.',
    en: 'EFSA (2012) set an acceptable daily intake of 0.25 mg/kg body weight for BHT (E321). IARC places BHT in "Group 3 — not classifiable as to carcinogenicity in humans". Use at approved levels is considered safe; some countries restrict its use.',
  },
  benzoate: {
    level: 'caution',
    sources: ['EFSA (2016) — re-evaluation of benzoic acid (E210) and its salts (E211–E213)', 'McCann et al. (2007), The Lancet — food additives and hyperactive behaviour'],
    tr: 'EFSA (2016), benzoik asit ve tuzları (E210–E213) için 5 mg/kg vücut ağırlığı grup kabul edilebilir günlük alım belirlemiş ve bazı çocuk yaş gruplarında yüksek tüketenlerin bu düzeyi aşabileceğini belirtmiştir. Bir çalışmada (McCann ve ark., 2007) bazı yapay renklendiricilerle birlikte sodyum benzoat içeren karışımlar bazı çocuklarda hiperaktivite artışıyla ilişkilendirilmiştir; EFSA bu kanıtı sınırlı bulmuştur.',
    en: 'EFSA (2016) set a group acceptable daily intake of 5 mg/kg body weight for benzoic acid and its salts (E210–E213) and noted that high consumers in some child age groups may exceed it. One study (McCann et al., 2007) linked mixtures of certain artificial colours with sodium benzoate to increased hyperactivity in some children; EFSA judged this evidence limited.',
  },
  bromate: {
    level: 'regulatory',
    sources: ['IARC Monographs Vol. 73 (1999) — Group 2B', 'Not authorised as a food additive in the EU'],
    tr: 'IARC, potasyum bromatı hayvan çalışmalarına dayanarak "Grup 2B — insanlar için olası kanserojen" olarak sınıflandırmıştır. AB ve İngiltere\'de gıda katkısı olarak izinli değildir; ABD\'de belirli sınırlarla izinlidir.',
    en: 'IARC classifies potassium bromate as "Group 2B — possibly carcinogenic to humans" based on animal studies. It is not authorised as a food additive in the EU or UK; the US permits it within set limits.',
  },
  titanium_dioxide: {
    level: 'regulatory',
    sources: ['EFSA (2021) — safety assessment of E171', 'EU Regulation (EU) 2022/63'],
    tr: 'EFSA (2021), olası genotoksisite konusundaki belirsizlik nedeniyle E171\'in gıda katkısı olarak güvenliğini artık doğrulayamadığını açıklamış; AB 2022\'de kullanımını yasaklamıştır (Tüzük 2022/63). ABD ve bazı diğer ülkeler aynı sonuca varmamıştır; bu, otoriteler arası bir görüş farkıdır.',
    en: 'EFSA (2021) stated it could no longer confirm the safety of E171 as a food additive because of uncertainty about possible genotoxicity, and the EU banned its use in 2022 (Regulation 2022/63). The US and some other countries have not reached the same conclusion; this is a difference between authorities.',
  },
  caramel_iv: {
    level: 'regulatory',
    sources: ['IARC Monographs Vol. 101 (2013) — 4-MEI Group 2B', 'EFSA (2011) — re-evaluation of caramel colours'],
    tr: 'Bu karamel renklendiriciler (E150c, E150d) 4-metilimidazol (4-MEI) içerebilir; IARC 4-MEI\'yi "Grup 2B — insanlar için olası kanserojen" olarak sınıflandırmıştır. Önemli olan üründeki 4-MEI miktarıdır; EFSA onaylı kullanım düzeylerini kabul edilebilir bulmuştur.',
    en: 'These caramel colours (E150c, E150d) may contain 4-methylimidazole (4-MEI), which IARC classifies as "Group 2B — possibly carcinogenic to humans". What matters is the amount of 4-MEI in the product; EFSA considers approved use levels acceptable.',
  },
  tbhq: {
    level: 'caution',
    sources: ['EFSA (2004) — opinion on TBHQ', 'US National Toxicology Program (NTP) studies'],
    tr: 'EFSA (2004), TBHQ (E319) için kabul edilebilir günlük alımı 0,7 mg/kg vücut ağırlığı olarak belirlemiştir. Yüksek dozlu hayvan çalışmalarında bulgular bildirilmiştir; düzenleyiciler onaylı kullanım düzeylerini güvenli kabul eder.',
    en: 'EFSA (2004) set an acceptable daily intake for TBHQ (E319) of 0.7 mg/kg body weight. Findings have been reported in high-dose animal studies; regulators consider approved use levels safe.',
  },
  msg: {
    level: 'caution',
    sources: ['EFSA (2017) — re-evaluation of glutamates (E620–E625)'],
    tr: 'EFSA (2017), glutamatlar için grup kabul edilebilir günlük alımı 30 mg/kg vücut ağırlığı olarak belirlemiş ve yüksek tüketen bazı grupların bu düzeyi aşabileceğini belirtmiştir. Bazı kişiler çok yüksek miktarlardan sonra geçici şikâyetler bildirse de kontrollü çalışmalar tutarlı bir neden-sonuç ilişkisi göstermemiştir.',
    en: 'EFSA (2017) set a group acceptable daily intake for glutamates of 30 mg/kg body weight and noted that some high consumers may exceed it. Although some people report transient symptoms after very large amounts, controlled studies have not shown a consistent cause-and-effect link.',
  },
  aspartame: {
    level: 'regulatory',
    sources: ['IARC Monographs Vol. 134 (2023) — Group 2B', 'JECFA (2023) — ADI 40 mg/kg reaffirmed', WHO_SWEETENERS],
    tr: 'IARC (2023), sınırlı kanıta dayanarak aspartamı "Grup 2B — insanlar için olası kanserojen" olarak sınıflandırmıştır. Aynı yıl JECFA (WHO/FAO) 40 mg/kg vücut ağırlığı olan kabul edilebilir günlük alımı yeniden teyit etmiş ve olağan tüketimin sağlık açısından endişe oluşturmadığı sonucuna varmıştır. İki değerlendirme birlikte okunmalıdır.',
    en: 'IARC (2023) classified aspartame as "Group 2B — possibly carcinogenic to humans" on the basis of limited evidence. In the same year JECFA (WHO/FAO) reaffirmed the acceptable daily intake of 40 mg/kg body weight and concluded that typical consumption is not a health concern. Both assessments should be read together.',
  },
  acesulfame: { level: 'caution', sources: [WHO_SWEETENERS], tr: SWEETENER_TR, en: SWEETENER_EN },
  saccharin: { level: 'caution', sources: [WHO_SWEETENERS], tr: SWEETENER_TR, en: SWEETENER_EN },
  sucralose: { level: 'caution', sources: [WHO_SWEETENERS], tr: SWEETENER_TR, en: SWEETENER_EN },
  steviol: { level: 'caution', sources: [WHO_SWEETENERS], tr: SWEETENER_TR, en: SWEETENER_EN },
  neotame: { level: 'caution', sources: [WHO_SWEETENERS], tr: SWEETENER_TR, en: SWEETENER_EN },
  advantame: { level: 'caution', sources: [WHO_SWEETENERS], tr: SWEETENER_TR, en: SWEETENER_EN },
  cyclamate: {
    level: 'caution',
    sources: ['Not permitted in the USA since 1969', 'IARC — Group 3', WHO_SWEETENERS],
    tr: 'Siklamat (E952) ABD\'de 1969\'dan beri izinli değildir; AB ve birçok ülkede onaylı düzeylerde izinlidir. IARC siklamatı "Grup 3 — sınıflandırılamaz" grubunda tutar. WHO 2023 rehberi kilo kontrolü için şekersiz tatlandırıcılara dayanılmasını önermez.',
    en: 'Cyclamate (E952) has not been permitted in the USA since 1969; it is permitted at approved levels in the EU and many other countries. IARC lists cyclamate in "Group 3 — not classifiable". WHO\'s 2023 guideline advises against relying on non-sugar sweeteners for weight control.',
  },
  tartrazine: { level: 'regulatory', sources: SOUTHAMPTON_SOURCES, tr: SOUTHAMPTON_TR, en: SOUTHAMPTON_EN },
  sunset_yellow: { level: 'regulatory', sources: SOUTHAMPTON_SOURCES, tr: SOUTHAMPTON_TR, en: SOUTHAMPTON_EN },
  quinoline_yellow: { level: 'regulatory', sources: SOUTHAMPTON_SOURCES, tr: SOUTHAMPTON_TR, en: SOUTHAMPTON_EN },
  carmoisine: { level: 'regulatory', sources: SOUTHAMPTON_SOURCES, tr: SOUTHAMPTON_TR, en: SOUTHAMPTON_EN },
  ponceau_4r: { level: 'regulatory', sources: SOUTHAMPTON_SOURCES, tr: SOUTHAMPTON_TR, en: SOUTHAMPTON_EN },
  allura_red: { level: 'regulatory', sources: SOUTHAMPTON_SOURCES, tr: SOUTHAMPTON_TR, en: SOUTHAMPTON_EN },
  erythrosine: {
    level: 'regulatory',
    sources: ['FDA (2025) — revocation of FD&C Red No. 3 in foods'],
    tr: 'FDA (2025), erkek sıçanlarda görülen bulgulara dayanarak eritrosinin (E127, FD&C Red No. 3) gıdalarda kullanım iznini iptal etmiştir; ABD mevzuatı bu tür bulgularda iznin kaldırılmasını gerektirir. FDA, bulgunun insanlara doğrudan uygulanabilir olmadığını da belirtmiştir. AB\'de yalnızca sınırlı ürünlerde izinlidir.',
    en: 'FDA (2025) revoked the authorisation of erythrosine (E127, FD&C Red No. 3) in foods based on findings in male rats, as US law requires; FDA also noted the finding does not directly apply to humans. In the EU it is permitted only in a limited number of products.',
  },
  phosphate: {
    level: 'caution',
    sources: ['EFSA (2019) — re-evaluation of phosphates (E338–E452)'],
    tr: 'EFSA (2019), fosfat katkıları için fosfor cinsinden 40 mg/kg vücut ağırlığı grup kabul edilebilir günlük alım belirlemiş ve bazı yüksek tüketen grupların bu düzeyi aşabileceğini belirtmiştir. Katkı kaynaklı fosfat bütün gıdalardaki fosfordan daha verimli emilir; böbrek fonksiyonu zayıf kişiler için ayrıca dikkat gerektirdiği bildirilir.',
    en: 'EFSA (2019) set a group acceptable daily intake for phosphate additives of 40 mg/kg body weight (as phosphorus) and noted that some high consumers may exceed it. Phosphate from additives is absorbed more efficiently than phosphorus from whole foods, and extra caution is reported for people with impaired kidney function.',
  },
  carrageenan: {
    level: 'caution',
    sources: ['EFSA (2018) — re-evaluation of carrageenan (E407) and E407a'],
    tr: 'EFSA (2018), karagenanı değerlendirmiş, mevcut verilerdeki eksiklikler nedeniyle kabul edilebilir günlük alımı geçici olarak (75 mg/kg vücut ağırlığı) belirlemiş ve ek çalışma istemiştir. Bazı hayvan ve laboratuvar çalışmaları bağırsak üzerindeki etkileri incelemektedir; insanlarda kanıt yetersizdir.',
    en: 'EFSA (2018) re-evaluated carrageenan, set a temporary acceptable daily intake (75 mg/kg body weight) because of gaps in the data and requested further studies. Some animal and laboratory studies examine effects on the gut; evidence in humans is insufficient.',
  },
  polysorbate_80: {
    level: 'caution',
    sources: ['EFSA (2015) — re-evaluation of polysorbates (E432–E436)', 'Chassaing et al. (2015), Nature — animal study'],
    tr: 'EFSA (2015), polisorbatları onaylı kullanım düzeylerinde güvenli kabul etmiştir. Bir hayvan çalışması (Nature, 2015) bu emülgatörlerin bağırsak mikrobiyotası üzerindeki etkilerini incelemiştir; konu araştırma aşamasındadır ve insanlarda kesinleşmiş bir risk değildir.',
    en: 'EFSA (2015) considered polysorbates safe at approved use levels. An animal study (Nature, 2015) examined effects of these emulsifiers on gut microbiota; this remains an area of research and is not an established risk in humans.',
  },
  cmc: {
    level: 'caution',
    sources: ['EFSA (2018) — re-evaluation of celluloses (E460–E469)', 'Chassaing et al. (2015), Nature — animal study'],
    tr: 'EFSA (2018), karboksimetilselülozu (E466) onaylı kullanım düzeylerinde güvenli kabul etmiştir. Bir hayvan çalışması (Nature, 2015) bağırsak mikrobiyotası üzerindeki etkilerini incelemiştir; konu araştırma aşamasındadır.',
    en: 'EFSA (2018) considered carboxymethylcellulose (E466) safe at approved use levels. An animal study (Nature, 2015) examined effects on gut microbiota; this remains an area of research.',
  },
  sulfite: {
    level: 'regulatory',
    sources: ['EU Regulation (EU) 1169/2011, Annex II (mandatory allergen labelling)', 'EFSA (2016) — re-evaluation of sulfites (E220–E228)'],
    tr: 'Sülfitler, astımı veya sülfit hassasiyeti olan bazı kişilerde özellikle solunum yolu reaksiyonlarını tetikleyebilir. Bu nedenle AB mevzuatı 10 mg/kg üzerindeki sülfitlerin etikette alerjen olarak belirtilmesini zorunlu tutar (Tüzük 1169/2011).',
    en: 'Sulfites can trigger reactions, especially respiratory symptoms, in some people with asthma or sulfite sensitivity. EU law therefore requires sulfites above 10 mg/kg to be declared as an allergen on the label (Regulation 1169/2011).',
  },
  bvo: {
    level: 'regulatory',
    sources: ['FDA (2024) — revocation of the authorisation of BVO'],
    tr: 'FDA (2024), güncel toksikoloji çalışmalarındaki tiroid ile ilgili bulgulara dayanarak bromlu bitkisel yağın (BVO) gıdalarda kullanım iznini iptal etmiştir. AB\'de gıda katkısı olarak izinli değildir.',
    en: 'FDA (2024) revoked the authorisation of brominated vegetable oil (BVO) in foods, citing thyroid-related findings in updated toxicology studies. It is not authorised as a food additive in the EU.',
  },
  azodicarbonamide: {
    level: 'regulatory',
    sources: ['Not authorised as a food additive in the EU', 'EFSA (2005) — opinion on semicarbazide'],
    tr: 'Azodikarbonamid (E927a) AB ve İngiltere\'de gıda katkısı olarak izinli değildir; ABD ve Kanada\'da izinlidir. Pişirme sırasında semikarbazide dönüşebilir; EFSA (2005) semikarbazidi değerlendirmiş ve gıdalardaki düzeylerinin düşük tutulmasını önermiştir.',
    en: 'Azodicarbonamide (E927a) is not authorised as a food additive in the EU or UK; it is permitted in the US and Canada. It can break down into semicarbazide during baking; EFSA (2005) assessed semicarbazide and recommended keeping its levels in food low.',
  },
  sudan: {
    level: 'regulatory',
    sources: ['EU Commission Decision 2003/460/EC (emergency measures)'],
    tr: 'Sudan boyaları onaylı gıda katkısı değildir; hiçbir ülkede gıdada izinli değildir. AB, baharatlarda tespit edilmesi üzerine acil durum önlemleri almıştır. Ürün içerik listesinde görülmesi yasadışı bir kontaminasyona işaret eder.',
    en: 'Sudan dyes are not approved food additives and are not permitted in food anywhere. The EU adopted emergency measures after they were found in spices. Their presence in an ingredient list indicates illegal contamination.',
  },
  propylparaben: {
    level: 'regulatory',
    sources: ['EU Directive 2006/52/EC (authorisation withdrawn)'],
    tr: 'Propilparabenin (E216, E217) gıda katkısı izni AB\'de 2006\'da kaldırılmıştır (Direktif 2006/52/EC); gerekçe, hayvan çalışmalarındaki hormonal etkiler ve güvenli bir günlük alımın belirlenememesidir. ABD\'de hâlâ izinlidir.',
    en: 'The EU withdrew the authorisation of propylparaben (E216, E217) as a food additive in 2006 (Directive 2006/52/EC), citing hormonal effects in animal studies and the inability to set a safe daily intake. It is still permitted in the US.',
  },
  aluminium: {
    level: 'regulatory',
    sources: ['EFSA (2008) — tolerable weekly intake for aluminium', 'EU Regulation (EU) 380/2012 (restrictions)'],
    tr: 'EFSA (2008), alüminyum için tolere edilebilir haftalık alımı 1 mg/kg vücut ağırlığı olarak belirlemiş ve bazı grupların bu düzeyi aşabileceğini belirtmiştir; AB bunun üzerine alüminyum içeren katkıların kullanımını kısıtlamıştır (Tüzük 380/2012).',
    en: 'EFSA (2008) set a tolerable weekly intake for aluminium of 1 mg/kg body weight and noted that some groups may exceed it; the EU then restricted the use of aluminium-containing additives (Regulation 380/2012).',
  },
  benzoate_ascorbate: {
    level: 'caution',
    sources: ['FDA (2006–2007) — survey of benzene in soft drinks'],
    tr: 'Sodyum benzoat tek başına onaylı düzeylerde güvenli kabul edilir. Ancak C vitaminiyle (askorbik asit) aynı üründe, özellikle ısı ve ışık etkisiyle, eser miktarda benzen oluşabildiği bilinir; FDA bu konuda içecek taraması yapmıştır. Bu, formülasyona özgü bir durumdur.',
    en: 'Sodium benzoate alone is considered safe at approved levels. However, in the same product as vitamin C (ascorbic acid), especially with heat and light, trace benzene can form; FDA surveyed soft drinks for this. It is a formulation-specific issue.',
  },
  palm_oil: {
    level: 'caution',
    sources: ['WHO (2023) — Guideline on saturated fatty acid intake', 'EFSA (2016) — process contaminants in refined vegetable oils', 'EU Regulation (EU) 2018/290'],
    tr: 'Palm yağı doymuş yağ bakımından zengindir; WHO, doymuş yağ alımının günlük enerjinin %10\'unun altında tutulmasını önerir. EFSA (2016), rafine bitkisel yağlarda (en yüksek düzeylerde palm yağında) oluşan glisidil esterlerini genotoksik ve kanserojen olarak değerlendirmiş; AB bu maddeler için üst sınır koymuştur (Tüzük 2018/290). Ara sıra tüketim için geçerli bir risk değildir.',
    en: 'Palm oil is rich in saturated fat; WHO recommends keeping saturated fat below 10% of daily energy. EFSA (2016) assessed glycidyl esters that form in refined vegetable oils (at the highest levels in palm oil) as genotoxic and carcinogenic, and the EU set maximum limits for them (Regulation 2018/290). This does not apply to occasional consumption.',
  },
  palm_kernel_oil: {
    level: 'caution',
    sources: ['WHO (2023) — Guideline on saturated fatty acid intake'],
    tr: 'Palm çekirdeği yağı doymuş yağ oranı çok yüksek bir yağdır; WHO, doymuş yağ alımının günlük enerjinin %10\'unun altında tutulmasını önerir. Ara sıra tüketim için geçerli bir risk değildir.',
    en: 'Palm kernel oil is very high in saturated fat; WHO recommends keeping saturated fat below 10% of daily energy. This does not apply to occasional consumption.',
  },
  hfcs: {
    level: 'caution',
    sources: ['WHO (2015) — Guideline on sugars intake'],
    tr: 'Mısır şurubu / nişasta bazlı şeker eklenmiş (serbest) şeker grubundadır. WHO, serbest şeker alımının günlük enerjinin %10\'unun altında tutulmasını önerir; yüksek ve sürekli tüketim kilo artışı ve diş çürüğü riskiyle ilişkilendirilmiştir.',
    en: 'Corn syrup / glucose-fructose syrup is an added (free) sugar. WHO recommends keeping free sugars below 10% of daily energy; high, sustained intake is associated with weight gain and dental caries.',
  },
};

export function additiveEvidence(id: string): AdditiveEvidence | undefined {
  return ADDITIVE_EVIDENCE[id];
}
