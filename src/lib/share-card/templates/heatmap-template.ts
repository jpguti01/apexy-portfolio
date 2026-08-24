import type { ShareCardInput } from "../types";
import {
  CARD_WIDTH, CARD_HEIGHT, COLORS,
  fillDarkGradient, canvasToBlob, roundRect, setDisplayFont, setBodyFont, loadImage,
} from "./shared/canvas-helpers";
import { drawHeader } from "./shared/header";
import { drawStatsRow } from "./shared/stats-row";
import { drawHrRow } from "./shared/hr-row";
import { drawFooter } from "./shared/footer";
import { drawTonnageLine } from "./shared/tonnage-line";
import { drawSilhouetteOnCanvas } from "../body-heatmap/silhouette-svg";
import { computeMuscleIntensity } from "../body-heatmap/muscle-intensity";
import { translateTonnage } from "../tonnage-translator";

export async function renderHeatmapCard(input: ShareCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context indisponível");

  if (input.pumpShotDataUrl) {
    try {
      const bg = await loadImage(input.pumpShotDataUrl);
      ctx.drawImage(bg, 0, 0, CARD_WIDTH, CARD_HEIGHT);
      ctx.fillStyle = "rgba(14,14,18,0.55)";
      ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
    } catch {
      fillDarkGradient(ctx);
    }
  } else {
    fillDarkGradient(ctx);
  }

  await drawHeader(ctx, {
    patientName: input.patientName,
    patientAvatarUrl: input.patientAvatarUrl,
    workoutTitle: input.workoutTitle,
    date: input.date,
  });

  const intensity = computeMuscleIntensity(input.exercises);
  const heroW = 880;
  const heroX = (CARD_WIDTH - heroW) / 2;
  const heroY = 220;
  drawSilhouetteOnCanvas(ctx, intensity, heroX, heroY, heroW);

  const bandY = 1170;
  const bandH = 140;
  ctx.fillStyle = COLORS.lime;
  roundRect(ctx, 60, bandY, CARD_WIDTH - 120, bandH, 22);
  ctx.fill();
  ctx.fillStyle = "#0e0e12";
  setDisplayFont(ctx, 38, 700);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(input.highlight.label, CARD_WIDTH / 2, bandY + 56);
  setBodyFont(ctx, 26, 500);
  ctx.fillText(input.highlight.detail || "—", CARD_WIDTH / 2, bandY + 100);

  drawStatsRow(ctx, 1410, {
    durationMin: input.durationMin,
    totalVolumeKg: input.totalVolumeKg,
    exercisesCount: input.exercisesCount,
  });

  if (input.hr) {
    drawHrRow(ctx, 1500, { avgBpm: input.hr.avgBpm, z4Minutes: input.hr.z4Minutes });
  }

  const tonnage = translateTonnage(
    input.totalVolumeKg,
    input.patientHandle ?? input.patientName,
    input.date.toISOString().slice(0, 10),
  );
  if (tonnage) drawTonnageLine(ctx, input.hr ? 1560 : 1500, tonnage);

  drawFooter(ctx, { handle: input.patientHandle });

  return canvasToBlob(canvas);
}
