import { COLORS, CARD_WIDTH, setBodyFont, loadImage } from "./canvas-helpers";

interface HeaderInput {
  patientName: string;
  patientAvatarUrl?: string | null;
  workoutTitle: string;
  date: Date;
}

const HEADER_Y = 84;

export async function drawHeader(ctx: CanvasRenderingContext2D, input: HeaderInput): Promise<void> {
  let nameX = 60;
  if (input.patientAvatarUrl) {
    try {
      const img = await loadImage(input.patientAvatarUrl);
      ctx.save();
      ctx.beginPath();
      ctx.arc(92, HEADER_Y, 32, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, 60, HEADER_Y - 32, 64, 64);
      ctx.restore();
      nameX = 144;
    } catch { /* avatar opcional */ }
  }

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = COLORS.text;
  setBodyFont(ctx, 28, 600);
  ctx.fillText(input.patientName, nameX, HEADER_Y - 12);

  const dateStr = input.date.toLocaleDateString("pt-BR", {
    weekday: "short", day: "2-digit", month: "short",
  }).replace(".", "");
  ctx.fillStyle = COLORS.muted;
  setBodyFont(ctx, 22, 400);
  ctx.fillText(`${input.workoutTitle}  ·  ${dateStr}`, nameX, HEADER_Y + 18);

  void CARD_WIDTH;
}
