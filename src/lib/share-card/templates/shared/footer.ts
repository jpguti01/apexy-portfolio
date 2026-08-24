import { COLORS, CARD_WIDTH, CARD_HEIGHT, setBodyFont, setDisplayFont } from "./canvas-helpers";

interface FooterInput {
  handle?: string | null;
}

export function drawFooter(ctx: CanvasRenderingContext2D, input: FooterInput): void {
  const y = CARD_HEIGHT - 84;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.text;
  setBodyFont(ctx, 24, 500);
  ctx.fillText(input.handle ? `@${input.handle}` : "", 60, y);

  ctx.textAlign = "center";
  ctx.fillStyle = COLORS.lime;
  setDisplayFont(ctx, 32, 700);
  ctx.fillText("apex.app", CARD_WIDTH / 2, y);

  ctx.fillStyle = COLORS.lime;
  ctx.fillRect(CARD_WIDTH - 116, y - 28, 56, 56);
  ctx.fillStyle = "#0e0e12";
  setBodyFont(ctx, 12, 700);
  ctx.fillText("QR", CARD_WIDTH - 88, y + 1);
}
