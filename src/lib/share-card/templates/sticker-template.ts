/**
 * Renderiza o ADESIVO (sticker) compacto pro Instagram Story.
 *
 * Diferente dos templates Heatmap/Spotlight/Splits que renderizam o card
 * inteiro (1080×1920), esse template renderiza só o BLOCO de informações
 * (logo Apex + métricas-chave) com fundo TRANSPARENTE — pra ser sobreposto
 * em cima da selfie/foto que o paciente escolher no Story do Instagram.
 *
 * Modelo de inspiração: adesivo do Strava (Distância/Ritmo/Tempo + logo).
 *
 * Dimensão alvo: 640×1100 (recomendação IG pra sticker vertical compacto).
 * PNG com alpha — fundo do card é transparente; o "card body" interno tem
 * um backdrop semi-transparente pra contraste sobre qualquer foto.
 */
import type { ShareCardInput } from "../types";
import { canvasToBlob, setDisplayFont, setBodyFont, roundRect } from "./shared/canvas-helpers";

const STICKER_W = 640;
const STICKER_H = 1100;

function estimateCaloriesKcal(durationMin: number, weightKg = 75): number {
  // MET 5 (strength training) × kg × hours
  return Math.round((5 * weightKg * durationMin) / 60);
}

function intensityLabel(volumeKg: number, durationMin: number): string {
  if (durationMin <= 0) return "—";
  const density = volumeKg / durationMin;
  if (density < 50) return "LEVE";
  if (density < 150) return "MODERADA";
  return "ALTA";
}

function formatTonnage(kg: number): string {
  if (kg >= 1000) return `${(kg / 1000).toFixed(kg >= 10000 ? 0 : 1)}t`;
  return `${kg.toLocaleString("pt-BR")}kg`;
}

export async function renderStickerCard(input: ShareCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = STICKER_W;
  canvas.height = STICKER_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context indisponível");

  // ── Backdrop semi-transparente do corpo do sticker (90% do canvas) ──
  const padX = 24;
  const padY = 80;
  const innerW = STICKER_W - padX * 2;
  const innerH = STICKER_H - padY * 2;

  // Glow externo sutil pra destacar contra qualquer foto
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "rgba(14,14,18,0.78)";
  roundRect(ctx, padX, padY, innerW, innerH, 36);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Borda lime sutil
  ctx.strokeStyle = "rgba(212,245,106,0.35)";
  ctx.lineWidth = 2;
  roundRect(ctx, padX, padY, innerW, innerH, 36);
  ctx.stroke();

  // ── Logo Apex + handle do paciente ──
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#d4f56a";
  setDisplayFont(ctx, 60, 800);
  ctx.fillText("apex", STICKER_W / 2, padY + 110);

  ctx.fillStyle = "#9a988f";
  setBodyFont(ctx, 22, 500);
  const tag = input.patientHandle ? `@${input.patientHandle}` : "apex.app";
  ctx.fillText(tag.toUpperCase(), STICKER_W / 2, padY + 150);

  // Divisor
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX + 60, padY + 195);
  ctx.lineTo(STICKER_W - padX - 60, padY + 195);
  ctx.stroke();

  // ── Métricas em formato Strava-like (label cinza, valor grande) ──
  const calories = estimateCaloriesKcal(input.durationMin);
  const intensity = intensityLabel(input.totalVolumeKg, input.durationMin);

  const metrics: Array<{ label: string; value: string; color?: string }> = [
    { label: "TEMPO", value: `${input.durationMin}min` },
    { label: "VOLUME", value: formatTonnage(input.totalVolumeKg) },
    { label: "CALORIAS", value: `${calories} kcal` },
    { label: "INTENSIDADE", value: intensity },
  ];

  let y = padY + 260;
  const spacing = 142;
  for (const m of metrics) {
    ctx.fillStyle = "#9a988f";
    setBodyFont(ctx, 22, 600);
    ctx.fillText(m.label, STICKER_W / 2, y);
    ctx.fillStyle = "#f4f1ea";
    setDisplayFont(ctx, 64, 800);
    ctx.fillText(m.value, STICKER_W / 2, y + 60);
    y += spacing;
  }

  // ── Destaque (PR/streak) se houver — banda lime curtinha no rodapé ──
  const showHighlight =
    input.highlight.type !== "generic" && input.highlight.detail.length > 0;
  if (showHighlight) {
    const bandY = padY + innerH - 130;
    ctx.fillStyle = "#d4f56a";
    roundRect(ctx, padX + 30, bandY, innerW - 60, 88, 18);
    ctx.fill();

    ctx.fillStyle = "#0e0e12";
    setDisplayFont(ctx, 24, 800);
    ctx.fillText(input.highlight.label, STICKER_W / 2, bandY + 38);
    setBodyFont(ctx, 20, 600);
    const detail = input.highlight.detail.length > 36
      ? input.highlight.detail.slice(0, 33) + "..."
      : input.highlight.detail;
    ctx.fillText(detail, STICKER_W / 2, bandY + 66);
  } else {
    // Footer simples "treinando no Apex"
    ctx.fillStyle = "#6e6c66";
    setBodyFont(ctx, 20, 500);
    ctx.fillText("treinando no apex.app", STICKER_W / 2, padY + innerH - 50);
  }

  return canvasToBlob(canvas);
}
