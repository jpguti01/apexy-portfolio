import type { ShareCardInput } from "../types";
import {
  CARD_WIDTH, CARD_HEIGHT, COLORS,
  fillDarkGradient, canvasToBlob, setDisplayFont, setBodyFont, loadImage,
} from "./shared/canvas-helpers";
import { drawHeader } from "./shared/header";
import { drawSilhouetteOnCanvas } from "../body-heatmap/silhouette-svg";
import { computeMuscleIntensity } from "../body-heatmap/muscle-intensity";
import { drawFooter } from "./shared/footer";

export async function renderSpotlightCard(input: ShareCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context indisponível");

  ctx.fillStyle = COLORS.lime;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  ctx.fillStyle = "#0e0e12";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  setBodyFont(ctx, 28, 600);
  ctx.fillText(input.patientName, 60, 84);
  ctx.fillStyle = "rgba(14,14,18,0.7)";
  setBodyFont(ctx, 22, 400);
  const dateStr = input.date.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }).replace(".", "");
  ctx.fillText(`${input.workoutTitle}  ·  ${dateStr}`, 60, 114);

  ctx.textAlign = "center";
  ctx.fillStyle = "#0e0e12";
  setDisplayFont(ctx, 96, 700);
  ctx.textBaseline = "alphabetic";
  ctx.fillText(input.highlight.label, CARD_WIDTH / 2, 600);

  setDisplayFont(ctx, 200, 700);
  const lines = wrapText(ctx, input.highlight.detail, CARD_WIDTH - 120);
  let y = 820;
  for (const line of lines) {
    ctx.fillText(line, CARD_WIDTH / 2, y);
    y += 220;
  }

  const intensity = computeMuscleIntensity(input.exercises);
  drawSilhouetteOnCanvas(ctx, intensity, 60, CARD_HEIGHT - 460, 280);

  ctx.fillStyle = "#0e0e12";
  ctx.textAlign = "right";
  setBodyFont(ctx, 24, 500);
  ctx.fillText(input.patientHandle ? `@${input.patientHandle}` : "", CARD_WIDTH - 60, CARD_HEIGHT - 100);
  ctx.fillText("apex.app", CARD_WIDTH - 60, CARD_HEIGHT - 60);

  void drawHeader; void drawFooter; void fillDarkGradient; void loadImage;

  return canvasToBlob(canvas);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}
