"use client";

interface VoiceWaveformProps {
  /** Histórico de níveis (0..1) — esperado ~32 samples. */
  levels: number[];
  /** Cor das barras. Default branco translúcido. */
  color?: string;
  /** Largura total em px. */
  width?: number;
  /** Altura em px. */
  height?: number;
}

export function VoiceWaveform({
  levels,
  color = "rgb(255 255 255 / 0.9)",
  width = 140,
  height = 32,
}: VoiceWaveformProps) {
  const barCount = 24;
  // Pega últimos `barCount` samples, pad com 0 se faltar
  const padded = levels.length >= barCount
    ? levels.slice(-barCount)
    : [...Array(barCount - levels.length).fill(0), ...levels];

  const barW = (width - (barCount - 1) * 2) / barCount;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      {padded.map((lvl, i) => {
        const h = Math.max(2, lvl * height);
        const x = i * (barW + 2);
        const y = (height - h) / 2;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={barW}
            height={h}
            rx={barW / 2}
            fill={color}
            style={{ transition: "height 80ms ease-out, y 80ms ease-out" }}
          />
        );
      })}
    </svg>
  );
}
