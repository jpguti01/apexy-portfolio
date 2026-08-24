import { COLORS, CARD_WIDTH, setDisplayFont, setBodyFont } from "./canvas-helpers";

interface StatsInput {
  durationMin: number;
  totalVolumeKg: number;
  exercisesCount: number;
}

export function drawStatsRow(ctx: CanvasRenderingContext2D, y: number, input: StatsInput): void {
  const cells = [
    { label: "TEMPO", value: `${input.durationMin}min` },
    { label: "VOLUME", value: `${(input.totalVolumeKg / 1000).toFixed(input.totalVolumeKg >= 10000 ? 0 : 1)}t` },
    { label: "EXERCÍCIOS", value: String(input.exercisesCount) },
  ];
  const cellW = CARD_WIDTH / 3;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  cells.forEach((c, i) => {
    const cx = cellW * i + cellW / 2;
    ctx.fillStyle = COLORS.lime;
    setDisplayFont(ctx, 64, 700);
    ctx.fillText(c.value, cx, y);
    ctx.fillStyle = COLORS.muted;
    setBodyFont(ctx, 18, 500);
    ctx.fillText(c.label, cx, y + 32);
  });
}
