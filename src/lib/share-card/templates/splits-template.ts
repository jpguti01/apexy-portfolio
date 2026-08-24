import type { ShareCardInput, MuscleGroup } from "../types";
import {
  CARD_WIDTH, CARD_HEIGHT, COLORS,
  fillDarkGradient, canvasToBlob, setDisplayFont, setBodyFont,
} from "./shared/canvas-helpers";
import { drawHeader } from "./shared/header";
import { drawStatsRow } from "./shared/stats-row";
import { drawHrRow } from "./shared/hr-row";
import { drawFooter } from "./shared/footer";

const GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: "Peito", front_delts: "Ombro frontal", side_delts: "Ombro lateral", rear_delts: "Ombro posterior",
  biceps: "Bíceps", triceps: "Tríceps", forearms: "Antebraço",
  abs: "Abdômen", obliques: "Oblíquos",
  traps: "Trapézio", lats: "Dorsais", lower_back: "Lombar",
  glutes: "Glúteo", quads: "Quadríceps", hamstrings: "Posterior", calves: "Panturrilha",
};

const PIE_COLORS = ["#d4f56a", "#d4f56a", "#7d9cff", "#ff8aa1", "#ffb86b", "#cbb1ff"];

export async function renderSplitsCard(input: ShareCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context indisponível");

  fillDarkGradient(ctx);
  await drawHeader(ctx, {
    patientName: input.patientName,
    patientAvatarUrl: input.patientAvatarUrl,
    workoutTitle: input.workoutTitle,
    date: input.date,
  });

  const loadByGroup: Partial<Record<MuscleGroup, number>> = {};
  for (const ex of input.exercises) {
    let exLoad = 0;
    for (const s of ex.sets) {
      const w = s.weightKg ?? 0; const r = s.reps ?? 0;
      if (w > 0 && r > 0) exLoad += w * r;
    }
    if (exLoad === 0) continue;
    for (const g of ex.primaryMuscles) {
      loadByGroup[g] = (loadByGroup[g] ?? 0) + exLoad;
    }
  }

  const entries = Object.entries(loadByGroup).sort(([, a], [, b]) => b! - a!);
  const top = entries.slice(0, 5);
  const othersSum = entries.slice(5).reduce((s, [, v]) => s + (v ?? 0), 0);
  if (othersSum > 0) top.push(["__others", othersSum]);
  const total = top.reduce((s, [, v]) => s + (v ?? 0), 0);

  const cx = CARD_WIDTH / 2;
  const cy = 620;
  const radius = 280;
  let start = -Math.PI / 2;
  top.forEach(([group, val], i) => {
    const slice = (val! / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, start, start + slice);
    ctx.closePath();
    ctx.fillStyle = PIE_COLORS[i % PIE_COLORS.length] ?? "#888";
    ctx.fill();
    start += slice;
    void group;
  });

  ctx.fillStyle = COLORS.bgTop;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.lime;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setDisplayFont(ctx, 68, 700);
  ctx.fillText(`${(input.totalVolumeKg / 1000).toFixed(1)}t`, cx, cy - 12);
  ctx.fillStyle = COLORS.muted;
  setBodyFont(ctx, 20, 500);
  ctx.fillText("VOLUME TOTAL", cx, cy + 36);

  let legendY = 980;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  top.forEach(([group, val], i) => {
    const pct = Math.round((val! / total) * 100);
    const color = PIE_COLORS[i % PIE_COLORS.length] ?? "#888";
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(140, legendY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.text;
    setBodyFont(ctx, 26, 500);
    const label = group === "__others" ? "Outros" : (GROUP_LABELS[group as MuscleGroup] ?? group);
    ctx.fillText(`${label}  ${pct}%`, 170, legendY);
    legendY += 44;
  });

  drawStatsRow(ctx, 1450, {
    durationMin: input.durationMin,
    totalVolumeKg: input.totalVolumeKg,
    exercisesCount: input.exercisesCount,
  });
  if (input.hr) drawHrRow(ctx, 1540, { avgBpm: input.hr.avgBpm, z4Minutes: input.hr.z4Minutes });

  drawFooter(ctx, { handle: input.patientHandle });

  return canvasToBlob(canvas);
}
