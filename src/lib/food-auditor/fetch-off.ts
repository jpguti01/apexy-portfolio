/**
 * Fetch single product do Open Food Facts.
 * Rate-limit aware: caller controla delay entre reqs.
 */

const USER_AGENT = "Apexy-FoodAuditor/1.0 (https://apexy.com.br; contato@apexy.com.br)";

export interface OffSnapshot {
  product_name: string | null;
  brand: string | null;
  categories: string | null;
  kcal_per_100g: number | null;
  protein_g_per_100g: number | null;
  fat_g_per_100g: number | null;
  carbs_g_per_100g: number | null;
  fiber_g_per_100g: number | null;
  sodium_mg_per_100g: number | null;
  raw_status: number;
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function fetchOpenFoodFactsProduct(barcode: string): Promise<OffSnapshot | null> {
  if (!barcode || barcode.length < 6) return null;

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,brands,categories,nutriments,status`;

  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });

    if (res.status === 429) {
      return { ...emptySnapshot(), raw_status: 429 };
    }
    if (!res.ok) return null;

    const json = await res.json() as {
      status?: number;
      product?: {
        product_name?: string;
        brands?: string;
        categories?: string;
        nutriments?: Record<string, unknown>;
      };
    };

    if (json.status !== 1 || !json.product) return null;

    const p = json.product;
    const nu = p.nutriments ?? {};

    const kcal = num(nu["energy-kcal_100g"]) ?? (num(nu.energy_100g) !== null ? Math.round((num(nu.energy_100g) as number) / 4.184) : null);
    const sodium = num(nu.sodium_100g);

    return {
      product_name: p.product_name ?? null,
      brand: p.brands ?? null,
      categories: p.categories ?? null,
      kcal_per_100g: kcal,
      protein_g_per_100g: num(nu.proteins_100g),
      fat_g_per_100g: num(nu.fat_100g),
      carbs_g_per_100g: num(nu.carbohydrates_100g),
      fiber_g_per_100g: num(nu.fiber_100g),
      sodium_mg_per_100g: sodium !== null ? Math.round(sodium * 1000) : null,
      raw_status: res.status,
    };
  } catch {
    return null;
  }
}

function emptySnapshot(): OffSnapshot {
  return {
    product_name: null,
    brand: null,
    categories: null,
    kcal_per_100g: null,
    protein_g_per_100g: null,
    fat_g_per_100g: null,
    carbs_g_per_100g: null,
    fiber_g_per_100g: null,
    sodium_mg_per_100g: null,
    raw_status: 0,
  };
}
