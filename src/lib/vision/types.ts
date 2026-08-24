// Apex Vision v1 — types compartilhados client + server.
//
// Spec: docs/superpowers/specs/2026-05-29-apex-vision-v1-design.md

export type VisionConfidence = "high" | "medium" | "low";

export type MealSlot = "cafe" | "almoco" | "lanche" | "jantar" | "outro";

export const MEAL_SLOTS = ["cafe", "almoco", "lanche", "jantar", "outro"] as const;

/** Item detectado pelo Claude vision (antes de matching com food_library). */
export interface VisionItem {
  /** Nome em pt-BR lowercase, como o Claude retornou. */
  name: string;
  /** Quantidade estimada visualmente em gramas. */
  qty_g: number;
  /** Confidence do Claude. */
  confidence: VisionConfidence;
}

/** Resultado raw do parse do output Claude. */
export interface VisionScanResult {
  items: VisionItem[];
  meal_slot_guess: MealSlot;
  notes?: string;
}

/**
 * Item enriquecido com match contra food_library + macros calculados.
 * É o que o cliente recebe + edita em /api/vision/scan response.
 */
export interface VisionEnrichedItem extends VisionItem {
  /** Match contra food_library — null se não achou bom match (score < threshold). */
  matched: {
    /** ID em food_library (content_item_id no schema food_log_items). */
    library_id: string;
    /** Nome canônico do library row. */
    canonical_name: string;
    /** Score 0-1 do match (similarity). */
    score: number;
  } | null;
  /** Macros por 100g (da library quando matched, do Claude quando não). */
  per_100g: {
    kcal: number;
    protein_g: number;
    carb_g: number;
    fat_g: number;
  };
  /** Macros calculados pra qty_g atual. */
  computed: {
    kcal: number;
    protein_g: number;
    carb_g: number;
    fat_g: number;
  };
}

export interface VisionScanResponse {
  items: VisionEnrichedItem[];
  meal_slot_guess: MealSlot;
  notes?: string;
  totals: {
    kcal: number;
    protein_g: number;
    carb_g: number;
    fat_g: number;
  };
  /** Path do upload temporário em Supabase Storage (passado pro /save). */
  image_path: string;
  /** SHA-256 hex da imagem (audit). */
  image_hash: string;
  /** Latência total (Claude vision + matching) em ms. */
  inference_ms: number;
  /** Confidence médio (numérico 0-1) computado dos items. */
  confidence_avg: number;
}

/** Payload pra /api/vision/save após edits do user. */
export interface VisionSaveRequest {
  items: Array<{
    name: string;
    qty_g: number;
    library_id: string | null;
    per_100g: {
      kcal: number;
      protein_g: number;
      carb_g: number;
      fat_g: number;
    };
  }>;
  meal_slot: MealSlot;
  image_path: string;
  image_hash: string;
  inference_ms: number;
  confidence_avg: number;
  notes?: string;
}

export interface VisionSaveResponse {
  food_log_id: string;
}

/**
 * Converte VisionConfidence pra valor numérico (pra média).
 */
export function confidenceToNumber(c: VisionConfidence): number {
  switch (c) {
    case "high": return 0.9;
    case "medium": return 0.65;
    case "low": return 0.35;
  }
}
