import type { MuscleGroup } from "../types";

interface MusclePath {
  group: MuscleGroup;
  side: "front" | "back";
  d: string;
}

// Paths simplificados (polígonos) — coordenadas viewBox 460×880 por silhueta.
const PATHS: readonly MusclePath[] = [
  // ===== FRONT =====
  { group: "chest", side: "front", d: "M180 200 L280 200 L300 280 L160 280 Z" },
  { group: "front_delts", side: "front", d: "M130 195 L180 200 L165 250 L120 240 Z" },
  { group: "front_delts", side: "front", d: "M280 200 L330 195 L340 240 L295 250 Z" },
  { group: "side_delts", side: "front", d: "M110 200 L130 195 L120 240 L105 245 Z" },
  { group: "side_delts", side: "front", d: "M330 195 L350 200 L355 245 L340 240 Z" },
  { group: "biceps", side: "front", d: "M105 250 L130 250 L125 330 L100 330 Z" },
  { group: "biceps", side: "front", d: "M330 250 L355 250 L360 330 L335 330 Z" },
  { group: "forearms", side: "front", d: "M95 335 L130 335 L135 430 L100 430 Z" },
  { group: "forearms", side: "front", d: "M330 335 L365 335 L360 430 L325 430 Z" },
  { group: "abs", side: "front", d: "M195 285 L265 285 L260 430 L200 430 Z" },
  { group: "obliques", side: "front", d: "M160 290 L195 290 L200 410 L165 405 Z" },
  { group: "obliques", side: "front", d: "M265 290 L300 290 L295 405 L260 410 Z" },
  { group: "quads", side: "front", d: "M160 460 L225 460 L220 660 L155 655 Z" },
  { group: "quads", side: "front", d: "M235 460 L300 460 L305 655 L240 660 Z" },
  { group: "calves", side: "front", d: "M170 700 L220 700 L215 820 L175 820 Z" },
  { group: "calves", side: "front", d: "M240 700 L290 700 L285 820 L245 820 Z" },

  // ===== BACK =====
  { group: "traps", side: "back", d: "M180 170 L280 170 L275 230 L185 230 Z" },
  { group: "rear_delts", side: "back", d: "M130 195 L180 200 L170 245 L125 240 Z" },
  { group: "rear_delts", side: "back", d: "M280 200 L330 195 L335 240 L290 245 Z" },
  { group: "lats", side: "back", d: "M155 240 L305 240 L295 380 L165 380 Z" },
  { group: "lower_back", side: "back", d: "M195 380 L265 380 L260 440 L200 440 Z" },
  { group: "triceps", side: "back", d: "M105 250 L130 250 L125 330 L100 330 Z" },
  { group: "triceps", side: "back", d: "M330 250 L355 250 L360 330 L335 330 Z" },
  { group: "forearms", side: "back", d: "M95 335 L130 335 L135 430 L100 430 Z" },
  { group: "forearms", side: "back", d: "M330 335 L365 335 L360 430 L325 430 Z" },
  { group: "glutes", side: "back", d: "M160 445 L230 445 L225 525 L160 525 Z" },
  { group: "glutes", side: "back", d: "M230 445 L300 445 L300 525 L235 525 Z" },
  { group: "hamstrings", side: "back", d: "M160 530 L225 530 L220 695 L155 690 Z" },
  { group: "hamstrings", side: "back", d: "M235 530 L300 530 L305 690 L240 695 Z" },
  { group: "calves", side: "back", d: "M170 700 L220 700 L215 820 L175 820 Z" },
  { group: "calves", side: "back", d: "M240 700 L290 700 L285 820 L245 820 Z" },
];

const BODY_OUTLINE_FRONT = "M230 80 a40 40 0 1 0 0.1 0 z M170 160 L290 160 L350 200 L370 440 L300 460 L290 700 L300 820 L240 820 L235 700 L225 700 L220 820 L160 820 L170 700 L160 460 L90 440 L110 200 L170 160 Z";
const BODY_OUTLINE_BACK = "M230 80 a40 40 0 1 0 0.1 0 z M170 160 L290 160 L350 200 L370 440 L300 460 L290 700 L300 820 L240 820 L235 700 L225 700 L220 820 L160 820 L170 700 L160 460 L90 440 L110 200 L170 160 Z";

const OUTLINE = { front: BODY_OUTLINE_FRONT, back: BODY_OUTLINE_BACK };

interface Props {
  intensityByGroup: Partial<Record<MuscleGroup, number>>;
}

export function SilhouetteSvg({ intensityByGroup }: Props) {
  return (
    <svg viewBox="0 0 940 880" role="img" aria-label="Heatmap muscular do treino">
      <g transform="translate(0,0)">
        <path d={OUTLINE.front} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
        {PATHS.filter(p => p.side === "front").map((p, i) => (
          <path
            key={`front-${i}`}
            d={p.d}
            fill={`rgba(212,245,106,${intensityByGroup[p.group] ?? 0})`}
          />
        ))}
      </g>
      <g transform="translate(480,0)">
        <path d={OUTLINE.back} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
        {PATHS.filter(p => p.side === "back").map((p, i) => (
          <path
            key={`back-${i}`}
            d={p.d}
            fill={`rgba(212,245,106,${intensityByGroup[p.group] ?? 0})`}
          />
        ))}
      </g>
    </svg>
  );
}

export function drawSilhouetteOnCanvas(
  ctx: CanvasRenderingContext2D,
  intensityByGroup: Partial<Record<MuscleGroup, number>>,
  x: number, y: number, w: number,
): void {
  const aspect = 940 / 880;
  const h = w / aspect;
  const scale = w / 940;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 1.5;
  for (const side of ["front", "back"] as const) {
    const offsetX = side === "back" ? 480 : 0;
    ctx.save();
    ctx.translate(offsetX, 0);
    const p = new Path2D(OUTLINE[side]);
    ctx.fill(p);
    ctx.stroke(p);
    ctx.restore();
  }

  for (const path of PATHS) {
    const offsetX = path.side === "back" ? 480 : 0;
    const opacity = intensityByGroup[path.group] ?? 0;
    if (opacity === 0) continue;
    ctx.save();
    ctx.translate(offsetX, 0);
    ctx.fillStyle = `rgba(212,245,106,${opacity})`;
    ctx.fill(new Path2D(path.d));
    ctx.restore();
  }

  ctx.restore();
  void h;
}
