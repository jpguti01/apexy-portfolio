/**
 * Mapeamento marca → domínio oficial para favicons via Google Favicon API.
 * Cobre as marcas com mais SKUs no DB (BR + globais). Long tail cai no
 * fallback de chip colorido (cor HSL determinística por hash do nome).
 *
 * Pra adicionar nova marca:
 *   1. Insira aqui em ordem alfabética (chave = brand exato do banco)
 *   2. Domínio raiz preferencialmente (ex: "danone.com.br" não "www.danone...")
 *   3. Sem protocolo, sem path
 */

const BRAND_DOMAINS: Record<string, string> = {
  // ============================================================
  // BRASIL — Laticínios / iogurtes
  // ============================================================
  "Danone": "danone.com.br",
  "Danoninho": "danoninho.com.br",
  "Itambé": "itambe.com.br",
  "Vigor": "vigor.com.br",
  "Polenghi": "polenghi.com.br",
  "Tirolez": "tirolez.com.br",
  "Parmalat": "parmalat.com.br",
  "Piracanjuba": "piracanjuba.com.br",
  "Verde Campo": "verdecampo.com.br",
  "Yorgus": "yorgus.com.br",
  "Catupiry": "catupiry.com.br",
  "Frimesa": "frimesa.com.br",
  "Embaré": "embare.com.br",
  "Yakult": "yakult.com.br",
  "Nestlé": "nestle.com.br",
  "Ninho": "ninho.com.br",
  "Molico": "molico.com.br",
  "Toddynho": "toddynho.com.br",
  "Italac": "italac.com.br",
  "Mu-Mu": "lacticiniosmumu.com.br",
  "President": "president.com",
  "Philadelphia": "kraftheinz.com",
  "Quatá": "quata.com.br",
  "Camponesa": "camponesa.com.br",
  "Tirol": "tirol.com.br",

  // ============================================================
  // BRASIL — Carnes / frigoríficos
  // ============================================================
  "Sadia": "sadia.com.br",
  "Perdigão": "perdigao.com.br",
  "Seara": "seara.com.br",
  "Seara Gourmet": "seara.com.br",
  "Aurora": "auroraalimentos.com.br",
  "Friboi": "friboi.com.br",
  "Swift": "swift.com.br",
  "Korin": "korin.com.br",
  "Pif Paf": "pifpaf.com.br",
  "Frescatto": "frescatto.com.br",
  "Coqueiro": "coqueirobrasil.com.br",
  "Gomes da Costa": "gomesdacosta.com.br",
  "Pescador": "pescador.com.br",
  "Maguro": "maguro.com.br",

  // ============================================================
  // BRASIL — Pães / massas / cereais
  // ============================================================
  "Wickbold": "wickbold.com.br",
  "Pullman": "pullman.com.br",
  "Plus Vita": "plusvita.com.br",
  "Seven Boys": "sevenboys.com.br",
  "Vita Wheat": "vitawheat.com.br",
  "Bauducco": "bauducco.com.br",
  "Marilan": "marilan.com.br",
  "Adria": "adria.com.br",
  "Renata": "pastificiosantamaria.com.br",
  "Petybon": "petybon.com.br",
  "Vitamassa": "vitamassa.com.br",
  "Visconti": "visconti.com.br",
  "Forno de Minas": "fornodeminas.com.br",
  "Casa do Pão de Queijo": "casadopaodequeijo.com.br",
  "Habib's Pão": "habibs.com.br",
  "Casa Madeira": "casamadeira.com.br",
  "San Massimo": "sanmassimo.com.br",
  "Schar": "schaer.com",
  "Mãe Terra": "maeterra.com.br",
  "Jasmine": "jasminealimentos.com",
  "Vitao": "vitao.com.br",
  "Vitalin": "vitalin.com.br",
  "Nesfit": "nestle.com.br",
  "Quaker": "quakeroats.com",
  "Camil": "camil.com.br",
  "Tio João": "tiojoao.com.br",

  // ============================================================
  // BRASIL — Doces / chocolates / biscoitos
  // ============================================================
  "Lacta": "lacta.com.br",
  "Garoto": "garoto.com.br",
  "Cacau Show": "cacaushow.com.br",
  "Brasil Cacau": "brasilcacau.com.br",
  "Kopenhagen": "kopenhagen.com.br",
  "Dengo": "dengo.com",
  "Chocolat du Jour": "chocolatdujour.com.br",
  "Diamante Negro": "lacta.com.br",
  "Ana Maria": "bauducco.com.br",
  "Aymoré": "aymore.com.br",
  "Mabel": "mabel.com.br",
  "Belvita": "mondelezinternational.com",
  "Mondelez": "mondelezinternational.com",
  "Fini": "fini.com",
  "Peccin": "peccin.com.br",
  "Florestal": "florestal.ind.br",
  "Paçoquita": "santahelena.com.br",
  "La Violetera": "violetera.com.br",
  "Sodiê Doces": "sodiedoces.com.br",
  "Calábria": "calabria.com.br",
  "Aviação": "aviacao.com.br",

  // ============================================================
  // BRASIL — Snacks / batatas
  // ============================================================
  "Elma Chips": "elmachips.com.br",
  "Lays": "lays.com",
  "Pringles": "pringles.com",
  "Bem Brasil": "bembrasil.com.br",
  "Yoki": "yoki.com.br",
  "Pop Up": "yoki.com.br",

  // ============================================================
  // BRASIL — Cafés
  // ============================================================
  "3 Corações": "3coracoes.com.br",
  "Pilão": "cafepilao.com.br",
  "Melitta": "melitta.com.br",
  "Café Lor": "cafelor.com.br",
  "Orfeu": "cafesorfeu.com.br",
  "BMS Cafés": "bmscafes.com.br",
  "Camocim": "camocim.com.br",
  "Nescafé": "nescafe.com.br",
  "Nespresso": "nespresso.com",

  // ============================================================
  // BRASIL — Bebidas
  // ============================================================
  "Coca-Cola": "cocacola.com.br",
  "Pepsi": "pepsi.com",
  "Guaraná Antarctica": "guaranaantarctica.com.br",
  "Antarctica": "ambev.com.br",
  "Brahma": "brahma.com.br",
  "Schin": "gruposchin.com.br",
  "Schin Cola": "gruposchin.com.br",
  "Sukita": "sukita.com.br",
  "Fanta": "fanta.com",
  "Sprite": "sprite.com",
  "Schweppes": "schweppes.com.br",
  "Dolly": "dolly.com.br",
  "Gatorade": "gatorade.com",
  "Powerade": "powerade.com",
  "Red Bull": "redbull.com",
  "Monster": "monsterenergy.com",
  "Reign": "reignbodyfuel.com",
  "TNT": "tntenergy.com.br",
  "Baly": "balyenergy.com.br",
  "Crystal": "crystal.com.br",
  "Bonafont": "danone.com.br",
  "H2OH": "ambev.com.br",
  "Native": "nativealimentos.com.br",
  "Del Valle": "delvalle.com.br",
  "Maguary": "maguary.com.br",
  "Natural One": "naturalone.com.br",
  "Sucão": "ambev.com.br",
  "Tang": "tang.com.br",
  "Clight": "clightoficial.com.br",
  "Hi-C": "cocacola.com",
  "Toddy": "toddy.com.br",
  "Nescau": "nescau.com.br",
  "Ovomaltine": "ovomaltine.com.br",
  "Lipton": "lipton.com",
  "Mate Leão": "mateleao.com.br",
  "Leão": "mateleao.com.br",
  "Mate Real": "matereal.com.br",
  "Tetley": "tetley.com",
  "Sococo": "sococo.com.br",
  "Kero Coco": "kerococo.com.br",
  "Almond Breeze": "almondbreeze.com",
  "Ades": "ades.com.br",
  "AdeS": "ades.com.br",
  "Soya": "ades.com.br",
  "Frooty": "frooty.com.br",
  "Açaí Tribal": "tribalsuper.com",
  "Sambazon": "sambazon.com",

  // ============================================================
  // BRASIL — Suplementos / whey
  // ============================================================
  "Growth": "gsuplementos.com.br",
  "Probiótica": "probiotica.com.br",
  "Atlhetica Nutrition": "atlheticanutrition.com.br",
  "Max Titanium": "maxtitanium.com.br",
  "Integralmédica": "integralmedica.com.br",
  "Black Skull": "blackskull.com.br",
  "Body Action": "bodyactionbrasil.com.br",
  "IsoFort": "vitafor.com.br",
  "Vitafor": "vitafor.com.br",
  "Iridium": "iridiumlabs.com.br",
  "Dux": "duxnutrition.com",
  "New Millen": "newmillen.com.br",
  "Dr. Peanut": "drpeanut.com.br",
  "Arsenal Nutrition": "arsenalnutrition.com.br",
  "Power 1 One": "power1one.com.br",
  "Power Supplements": "powersupplements.com.br",
  "Profit": "profitlabs.com.br",
  "Sanavita": "sanavita.com.br",
  "Stockler": "stockler.com.br",

  // ============================================================
  // BRASIL — Condimentos / molhos / temperos
  // ============================================================
  "Heinz": "heinz.com.br",
  "Hellmann's": "hellmanns.com.br",
  "Knorr": "knorr.com.br",
  "Maggi": "maggi.com.br",
  "Sazon": "sazon.com.br",
  "Pomarola": "pomarola.com.br",
  "Quero": "quero.com.br",
  "Predilecta": "predilecta.com.br",
  "Hemmer": "hemmer.com.br",
  "Tabasco": "tabasco.com",
  "Doriana": "doriana.com.br",
  "Becel": "becel.com.br",
  "Qualy": "qualy.com.br",
  "Kitano": "kitano.com.br",
  "Castelo": "castelo.com.br",

  // ============================================================
  // BRASIL — Óleos
  // ============================================================
  "Liza": "liza.com.br",
  "Cardeal": "olfar.com.br",
  "Salada": "salada.com.br",
  "Carbonell": "carbonell.es",
  "Borges": "borges.es",
  "Gallo": "gallooliveoil.com",
  "Andorinha": "andorinha.com",
  "Galo": "galo.pt",
  "La Pastina": "lapastina.com.br",
  "Caseira": "olfar.com.br",
  "Vila Vella": "vilavella.com.br",

  // ============================================================
  // GLOBAIS — Whey / suplementos
  // ============================================================
  "MyProtein": "myprotein.com",
  "Optimum Nutrition": "optimumnutrition.com",
  "Dymatize": "dymatize.com",
  "BSN": "bsnonline.com",
  "MuscleTech": "muscletech.com",
  "Cellucor": "cellucor.com",
  "Universal Nutrition": "universalusa.com",
  "Animal": "animalpak.com",
  "Premier Protein": "premierprotein.com",
  "Muscle Milk": "musclemilk.com",
  "Fairlife": "fairlife.com",
  "Isopure": "isopure.com",
  "Ghost": "ghostlifestyle.com",
  "Redcon1": "redcon1.com",

  // ============================================================
  // GLOBAIS — Iogurtes
  // ============================================================
  "Chobani": "chobani.com",
  "Fage": "fage.com",
  "Siggi's": "siggisdairy.com",
  "Activia": "activia.us.com",
  "Oikos": "oikosyogurt.com",
  "Yoplait": "yoplait.com",
  "Light & Fit": "lightandfit.com",
  "Häagen-Dazs": "haagendazs.us",
  "Ben & Jerry's": "benjerry.com",
  "Halo Top": "halotop.com",
  "Kibon": "kibon.com.br",

  // ============================================================
  // GLOBAIS — Protein bars
  // ============================================================
  "Quest Nutrition": "questnutrition.com",
  "Clif Bar": "clifbar.com",
  "KIND": "kindsnacks.com",
  "RXBAR": "rxbar.com",
  "Larabar": "larabar.com",
  "ONE": "one1brands.com",
  "Pure Protein": "pureprotein.com",
  "Power Crunch": "powercrunch.com",
  "Built Bar": "builtbar.com",

  // ============================================================
  // GLOBAIS — Cereais
  // ============================================================
  "Cheerios": "cheerios.com",
  "Special K": "specialk.com",
  "Kellogg's": "kelloggs.com",
  "General Mills": "generalmills.com",
  "Kashi": "kashi.com",
  "Nature's Path": "naturespath.com",

  // ============================================================
  // GLOBAIS — Plant milk
  // ============================================================
  "Oatly": "oatly.com",
  "Silk": "silk.com",
  "Califia Farms": "califiafarms.com",
  "Pacific Foods": "pacificfoods.com",

  // ============================================================
  // GLOBAIS — Snacks / crackers
  // ============================================================
  "Doritos": "doritos.com",
  "Cheetos": "cheetos.com",
  "Tostitos": "tostitos.com",
  "Sun Chips": "sunchips.com",
  "Smartfood": "smartfood.com",
  "SkinnyPop": "skinnypop.com",
  "Triscuit": "triscuit.com",
  "Wheat Thins": "wheatthins.com",
  "Ritz": "snackworks.com",
  "Cheez-It": "cheezit.com",
  "Goldfish": "pepperidgefarm.com",

  // ============================================================
  // GLOBAIS — Doces / chocolates
  // ============================================================
  "Snickers": "snickers.com",
  "Twix": "twix.com",
  "M&Ms": "mms.com",
  "KitKat": "kitkat.com",
  "Reese's": "hersheys.com",
  "Hershey's": "hersheys.com",
  "Cadbury": "cadbury.co.uk",
  "Kinder": "kinder.com",
  "Lindt": "lindt.com",
  "Toblerone": "toblerone.com",
  "Ferrero": "ferrero.com",
  "Oreo": "oreo.com",
  "Nutella": "nutella.com",
  "Mars": "mars.com",
  "Milka": "milka.com",
  "Mentos": "mentos.com",
  "Halls": "halls.com",
  "Trident": "trident.com",

  // ============================================================
  // GLOBAIS — Café / chá
  // ============================================================
  "Lavazza": "lavazza.com",
  "Illy": "illy.com",
  "Starbucks": "starbucks.com",
  "Twinings": "twinings.com",

  // ============================================================
  // GLOBAIS — Energy / bebidas funcionais
  // ============================================================
  "Bang": "bangenergy.com",
  "Celsius": "celsius.com",
  "Rockstar": "rockstarenergy.com",
  "5-hour Energy": "5hourenergy.com",
  "La Croix": "lacroixwater.com",
  "Topo Chico": "topochico.com",
  "Bubly": "bubly.com",
  "Spindrift": "spindriftfresh.com",
  "GT's Living Foods": "gtslivingfoods.com",
  "KeVita": "kevita.com",

  // ============================================================
  // GLOBAIS — Pasta / condimentos
  // ============================================================
  "Barilla": "barilla.com",
  "De Cecco": "dececco.com",
  "Kikkoman": "kikkoman.com",
  "Huy Fong": "huyfong.com",
  "Skippy": "skippy.com",
  "Jif": "jif.com",
  "Justin's": "justins.com",

  // ============================================================
  // GLOBAIS — Frozen meals
  // ============================================================
  "Lean Cuisine": "leancuisine.com",
  "Healthy Choice": "healthychoice.com",
  "Amy's": "amys.com",
  "Stouffer's": "stouffers.com",

  // ============================================================
  // GLOBAIS — Asian / Mexican
  // ============================================================
  "Pocky": "pocky.com",
  "Meiji": "meiji.com",
  "Lotte": "lotte.com",
  "Nissin": "nissinfoods.com",
  "Old El Paso": "oldelpaso.com",
  "Goya": "goya.com",

  // ============================================================
  // OUTROS / DIVERSOS
  // ============================================================
  "Caldo Bom": "caldobom.com.br",
  "Florida": "floridabebidas.com.br",
  "Naked": "nakedjuice.com",
  "Smucker's": "smuckers.com",
  "Mid": "midpharma.com.br",
  "Sundown": "sundownnaturals.com",
  "Centrum": "centrum.com",
  "Stevita": "stevita.com.br",
  "Linea": "linea.com.br",
  "Lowçucar": "lowcucar.com.br",
  "Sanara": "sanara.com.br",
  "Belive": "belive.com.br",
};

/** Lookup case-insensitive com fallback null. */
export function brandDomain(brand: string | null | undefined): string | null {
  if (!brand) return null;
  // Match exato primeiro (caso comum, mais rápido)
  if (BRAND_DOMAINS[brand]) return BRAND_DOMAINS[brand];
  // Fallback case-insensitive (cobre variações de capitalização)
  const lower = brand.toLowerCase();
  for (const key in BRAND_DOMAINS) {
    if (key.toLowerCase() === lower) return BRAND_DOMAINS[key];
  }
  return null;
}

/** URL do favicon Google em tamanho específico (32, 64, 128…). */
export function brandFaviconUrl(brand: string, size: 32 | 64 | 128 = 64): string | null {
  const domain = brandDomain(brand);
  if (!domain) return null;
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}`;
}

/**
 * Slug determinístico do nome da marca → usado em URLs (/alimentos/marca/[slug])
 * e em nomes de arquivo de logos locais (public/brand-logos/{slug}.svg).
 * Lowercase, ASCII-only, hifens em vez de espaços.
 */
export function brandSlug(brand: string): string {
  return brand
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Auto-discovery: scripts/build-brand-logos-manifest.mjs lê public/brand-logos/
// e gera _brand-logos-generated.ts em predev/prebuild. Importamos com fallback
// pra dict vazio caso o script não tenha rodado ainda (ex: clone fresh).
import { BRAND_LOGO_FILES } from "./_brand-logos-generated";

/**
 * URL do logo HD local quando existir. Caller deve preferir essa URL ao
 * favicon Google quando ela for não-null. Suporta .svg/.png/.webp/.jpg via
 * priority list no build script.
 */
export function brandLocalLogoUrl(brand: string): string | null {
  const slug = brandSlug(brand);
  return BRAND_LOGO_FILES[slug] ?? null;
}
