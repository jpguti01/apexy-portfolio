import { COLORS, CARD_WIDTH, setBodyFont } from "./canvas-helpers";

export function drawTonnageLine(ctx: CanvasRenderingContext2D, y: number, translation: string): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = COLORS.muted;
  setBodyFont(ctx, 22, 400);
  ctx.fillText(`≈ ${translation} levantado`, CARD_WIDTH / 2, y);
}
