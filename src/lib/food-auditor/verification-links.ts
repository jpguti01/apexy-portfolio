/**
 * Gera links de fontes brasileiras confiáveis pra admin verificar manualmente
 * o nome e a tabela nutricional de cada alimento.
 *
 * Fontes incluídas:
 *  - TBCA USP (Tabela Brasileira de Composição de Alimentos) — gold standard atual
 *  - IBGE POF 2008-2009 (Pesquisa de Orçamentos Familiares) — referência oficial
 *  - ANVISA (busca regulatória + rotulagem nutricional)
 *  - Open Food Facts (rótulo declarado, quando há barcode)
 *  - USDA FoodData Central (fallback internacional)
 */

export interface VerificationLink {
  label: string;
  url: string;
  kind: "tbca" | "ibge" | "anvisa" | "off" | "usda";
  description: string;
}

interface FoodIdentity {
  name: string;
  brand?: string | null;
  barcode?: string | null;
}

const TBCA_BASE = "http://www.tbca.net.br/base-dados/composicao_alimentos.php";
const IBGE_POF_BASE = "https://censoagro2017.ibge.gov.br/1992-novo-portal/edicao/9063-2008-2009-tabelas-de-composicao-nutricional-dos-alimentos-consumidos-no-brasil-pof2009.html";
const ANVISA_BASE = "https://consultas.anvisa.gov.br/#/alimentos/produtos/";
const OFF_BASE = "https://world.openfoodfacts.org";
const USDA_BASE = "https://fdc.nal.usda.gov/fdc-app.html#/food-search";

export function buildVerificationLinks(food: FoodIdentity): VerificationLink[] {
  const links: VerificationLink[] = [];
  const cleanName = food.name.trim();
  const searchTerm = encodeURIComponent(cleanName);

  // TBCA USP — search por nome. URL aceita query string que filtra o catálogo.
  links.push({
    label: "TBCA USP",
    url: `${TBCA_BASE}?pagina=1&atuacao=&filtro=${searchTerm}`,
    kind: "tbca",
    description: "Tabela Brasileira de Composição de Alimentos (USP) — ~5.000 itens, atualizada 2023",
  });

  // IBGE POF 2008-2009 — sem search por alimento (página única com PDFs). Útil pra
  // referência cruzada de hábitos de consumo brasileiros.
  links.push({
    label: "IBGE POF 2008-2009",
    url: IBGE_POF_BASE,
    kind: "ibge",
    description: "Pesquisa de Orçamentos Familiares — tabelas oficiais de composição nutricional",
  });

  // ANVISA — busca regulatória (rotulagem, registros). Útil pra produtos industrializados.
  if (food.brand || food.barcode) {
    const anvisaTerm = food.brand
      ? encodeURIComponent(`${food.brand} ${cleanName}`)
      : searchTerm;
    links.push({
      label: "ANVISA",
      url: `${ANVISA_BASE}?nomeProduto=${anvisaTerm}`,
      kind: "anvisa",
      description: "Consulta a produtos registrados na ANVISA (rotulagem nutricional)",
    });
  }

  // Open Food Facts — direto se tem barcode, senão search.
  if (food.barcode) {
    links.push({
      label: "Open Food Facts",
      url: `${OFF_BASE}/product/${encodeURIComponent(food.barcode)}`,
      kind: "off",
      description: `Rótulo declarado (barcode ${food.barcode})`,
    });
  } else {
    links.push({
      label: "Open Food Facts (busca)",
      url: `${OFF_BASE}/cgi/search.pl?search_terms=${searchTerm}&search_simple=1&action=process`,
      kind: "off",
      description: "Catálogo colaborativo internacional de produtos alimentícios",
    });
  }

  // USDA FoodData Central — fallback internacional pra alimentos sem match BR
  links.push({
    label: "USDA FoodData",
    url: `${USDA_BASE}?query=${searchTerm}`,
    kind: "usda",
    description: "Referência internacional (USA Department of Agriculture)",
  });

  return links;
}
