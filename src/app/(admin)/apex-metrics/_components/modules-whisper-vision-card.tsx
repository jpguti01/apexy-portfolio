// Painel dedicado pros 2 módulos multimodais shipados em 2026-05-29:
// Whisper (coach por voz) + Vision (camera de comida).
//
// Lê de tabelas dedicadas (não apex_audit) — telemetria mais precisa de
// latência server-side.

import { Headphones, Camera } from "lucide-react";

export interface ModulesData {
  whisper: {
    count_7d: number;
    p95_latency_ms: number;
    avg_latency_ms: number;
    skipped_pct: number;
    top_persona: { slug: string; count: number } | null;
  };
  vision: {
    count_7d: number;
    p95_latency_ms: number;
    avg_latency_ms: number;
    match_rate_pct: number;       // % de items com library_id linked
    avg_confidence: number;        // 0-1, média de vision_confidence_avg
  };
}

interface Props {
  data: ModulesData;
}

export function ModulesWhisperVisionCard({ data }: Props) {
  return (
    <section
      className="rounded-card border p-5"
      style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
    >
      <header className="mb-4">
        <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
          <span
            className="inline-flex h-1.5 w-1.5 rounded-full"
            style={{ background: "rgb(212 245 106)" }}
          />
          Módulos multimodais
        </h2>
        <p className="text-[11px] text-text-muted">
          Whisper (voz) + Vision (câmera) · janela 7 dias · telemetria de tabelas dedicadas
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Whisper column */}
        <div
          className="rounded-xl border p-4 space-y-3"
          style={{ borderColor: "rgb(176 154 255 / 0.3)", background: "rgb(176 154 255 / 0.04)" }}
        >
          <div className="flex items-center gap-2">
            <Headphones className="h-3.5 w-3.5" style={{ color: "rgb(176 154 255)" }} />
            <span className="text-xs font-semibold text-text-primary">Whisper</span>
            <span className="text-[10px] text-text-muted tabular-nums ml-auto">
              {data.whisper.count_7d.toLocaleString("pt-BR")} falas
            </span>
          </div>

          <MetricRow
            label="Latência p95"
            value={data.whisper.p95_latency_ms > 0 ? `${data.whisper.p95_latency_ms}ms` : "—"}
            warn={data.whisper.p95_latency_ms > 1500}
          />
          <MetricRow
            label="Latência média"
            value={data.whisper.avg_latency_ms > 0 ? `${data.whisper.avg_latency_ms}ms` : "—"}
          />
          <MetricRow
            label="Skip rate"
            value={`${data.whisper.skipped_pct.toFixed(0)}%`}
            warn={data.whisper.skipped_pct > 30}
          />
          <MetricRow
            label="Persona favorita"
            value={
              data.whisper.top_persona
                ? `${data.whisper.top_persona.slug} (${data.whisper.top_persona.count})`
                : "—"
            }
          />
        </div>

        {/* Vision column */}
        <div
          className="rounded-xl border p-4 space-y-3"
          style={{ borderColor: "rgb(64 200 178 / 0.3)", background: "rgb(64 200 178 / 0.04)" }}
        >
          <div className="flex items-center gap-2">
            <Camera className="h-3.5 w-3.5" style={{ color: "rgb(64 200 178)" }} />
            <span className="text-xs font-semibold text-text-primary">Vision</span>
            <span className="text-[10px] text-text-muted tabular-nums ml-auto">
              {data.vision.count_7d.toLocaleString("pt-BR")} scans
            </span>
          </div>

          <MetricRow
            label="Latência p95"
            value={data.vision.p95_latency_ms > 0 ? `${(data.vision.p95_latency_ms / 1000).toFixed(1)}s` : "—"}
            warn={data.vision.p95_latency_ms > 5000}
          />
          <MetricRow
            label="Latência média"
            value={data.vision.avg_latency_ms > 0 ? `${(data.vision.avg_latency_ms / 1000).toFixed(1)}s` : "—"}
          />
          <MetricRow
            label="Match rate library"
            value={`${data.vision.match_rate_pct.toFixed(0)}%`}
            warn={data.vision.match_rate_pct < 60}
          />
          <MetricRow
            label="Confidence média"
            value={`${(data.vision.avg_confidence * 100).toFixed(0)}%`}
            warn={data.vision.avg_confidence < 0.5}
          />
        </div>
      </div>
    </section>
  );
}

function MetricRow({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-text-muted">{label}</span>
      <span
        className={`tabular-nums font-medium ${warn ? "text-amber-400" : "text-text-primary"}`}
      >
        {value}
      </span>
    </div>
  );
}
