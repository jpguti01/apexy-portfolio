import type { SparklinePoint } from "@/lib/marketplace/sparkline-data";
import { smoothPath, type Point } from "@/lib/charts/smooth-path";

interface Props {
  points: SparklinePoint[];
}

export function RatingSparkline({ points }: Props) {
  const validPoints = points.filter((p) => p.avgStars !== null);
  if (validPoints.length < 2) {
    return null;
  }

  const W = 280;
  const H = 60;
  const padX = 12;
  const padY = 8;
  const min = 1;
  const max = 5;

  const xStep = (W - 2 * padX) / (points.length - 1);

  const coords = points.map((p, i) => {
    const x = padX + i * xStep;
    const v = p.avgStars ?? null;
    const y = v === null ? null : H - padY - ((v - min) / (max - min)) * (H - 2 * padY);
    return { x, y, point: p };
  });

  const validCoords: Point[] = coords
    .filter((c): c is { x: number; y: number; point: SparklinePoint } => c.y !== null)
    .map((c) => ({ x: c.x, y: c.y }));

  const linePath = smoothPath(validCoords);
  const areaD =
    validCoords.length >= 2
      ? `${linePath} L ${validCoords[validCoords.length - 1].x.toFixed(2)} ${H - padY} L ${validCoords[0].x.toFixed(2)} ${H - padY} Z`
      : "";

  const lastValid = [...coords].reverse().find((c) => c.y !== null);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-[10px] text-text-muted uppercase tracking-wider">Últimos 6 meses</p>
        {lastValid && (
          <p className="text-[10px] text-text-muted numeric">
            {lastValid.point.avgStars?.toFixed(1)}★ em {lastValid.point.monthLabel}
          </p>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="60" preserveAspectRatio="none" className="block">
        <defs>
          <linearGradient id="sparkGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#facc15" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
          </linearGradient>
        </defs>
        {areaD && <path d={areaD} fill="url(#sparkGrad)" />}
        <path
          d={linePath}
          fill="none"
          stroke="#facc15"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="flex justify-between text-[9px] text-text-muted/60 px-2">
        {points.map((p) => (
          <span key={p.monthKey}>{p.monthLabel}</span>
        ))}
      </div>
    </div>
  );
}
