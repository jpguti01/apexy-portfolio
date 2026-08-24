import { COLORS, CARD_WIDTH, setBodyFont } from "./canvas-helpers";

interface HrInput {
  avgBpm: number;
  z4Minutes: number;
}

export function drawHrRow(ctx: CanvasRenderingContext2D, y: number, input: HrInput): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = COLORS.text;
  setBodyFont(ctx, 26, 500);
  const txt = `${input.avgBpm} bpm méd  ·  ${input.z4Minutes}min em Z4`;
  ctx.fillText(txt, CARD_WIDTH / 2, y);
}
