export * from "./types";
export { translateTonnage } from "./tonnage-translator";
export { buildCaption } from "./caption-template";
export { detectHighlight, type DetectorInput } from "./highlight-detector";
export { buildInstagramStoryUrl, detectPlatform, type Platform } from "./instagram-deep-link";
export { computeMuscleIntensity } from "./body-heatmap/muscle-intensity";
export { resolveMuscleGroup, resolveMany } from "./body-heatmap/alias-map";
export { SilhouetteSvg } from "./body-heatmap/silhouette-svg";

export { renderHeatmapCard } from "./templates/heatmap-template";
export { renderSpotlightCard } from "./templates/spotlight-template";
export { renderSplitsCard } from "./templates/splits-template";
export { renderStickerCard } from "./templates/sticker-template";

import type { Variant, ShareCardInput } from "./types";
import { renderHeatmapCard } from "./templates/heatmap-template";
import { renderSpotlightCard } from "./templates/spotlight-template";
import { renderSplitsCard } from "./templates/splits-template";

export async function renderShareCardByVariant(
  variant: Variant,
  input: ShareCardInput,
): Promise<Blob> {
  switch (variant) {
    case "heatmap":   return renderHeatmapCard(input);
    case "spotlight": return renderSpotlightCard(input);
    case "splits":    return renderSplitsCard(input);
  }
}
