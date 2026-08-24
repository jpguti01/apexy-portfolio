"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { ApexyIconBadge, type ApexyIconTone } from "@/components/brand/apexy-icon-badge";

export type AlertItem = {
  type: "yellow" | "orange" | "red" | "teal" | "purple" | "info" | "warning";
  icon?: string;
  title: string;
  body?: string;
  message?: string;
};

interface Props {
  alerts: AlertItem[];
}

const COLOR_MAP: Record<AlertItem["type"], { bg: string; border: string; text: string }> = {
  yellow: { bg: "rgba(212,245,106,0.05)", border: "rgba(212,245,106,0.2)", text: "#d4f56a" },
  orange: { bg: "rgba(245,135,74,0.05)",  border: "rgba(245,135,74,0.2)",  text: "#f5874a" },
  red:    { bg: "rgba(245,90,90,0.05)",   border: "rgba(245,90,90,0.2)",   text: "#f55a5a" },
  teal:   { bg: "rgba(212,245,106,0.05)", border: "rgba(212,245,106,0.2)", text: "#d4f56a" },
  purple: { bg: "rgba(181,124,245,0.05)", border: "rgba(181,124,245,0.2)", text: "#b57cf5" },
  info:   { bg: "rgba(212,245,106,0.05)", border: "rgba(212,245,106,0.2)", text: "#d4f56a" },
  warning:{ bg: "rgba(245,135,74,0.05)",  border: "rgba(245,135,74,0.2)",  text: "#f5874a" },
};

const ICON_MAP: Record<AlertItem["type"], { icon: LucideIcon; tone: ApexyIconTone }> = {
  yellow: { icon: Bell, tone: "gold" },
  orange: { icon: AlertTriangle, tone: "orange" },
  red: { icon: ShieldAlert, tone: "red" },
  teal: { icon: Info, tone: "lime" },
  purple: { icon: Info, tone: "purple" },
  info: { icon: Info, tone: "lime" },
  warning: { icon: AlertTriangle, tone: "orange" },
};

export function AlertsBanner({ alerts }: Props) {
  const [open, setOpen] = useState(false);

  if (!alerts || alerts.length === 0) return null;

  return (
    <div className="space-y-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between bg-surface border border-[var(--color-border)] rounded-card px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <ApexyIconBadge icon={AlertTriangle} tone="orange" size="xs" active />
          <p className="text-sm font-semibold text-text-primary">Alertas e Suplementos</p>
          <span className="text-[10px] bg-[var(--material-active)] px-2 py-0.5 rounded-badge text-text-muted">
            {alerts.length}
          </span>
        </div>
        {open ? (
          <ChevronUp size={14} className="text-text-muted" />
        ) : (
          <ChevronDown size={14} className="text-text-muted" />
        )}
      </button>

      {open && (
        <div className="space-y-2 pt-2">
          {alerts.map((alert, i) => {
            const c = COLOR_MAP[alert.type];
            const meta = ICON_MAP[alert.type];
            const body = alert.body ?? alert.message ?? "";
            return (
              <div
                key={i}
                className="flex gap-3 items-start rounded-card px-4 py-3 border"
                style={{ background: c.bg, borderColor: c.border }}
              >
                <ApexyIconBadge icon={meta.icon} tone={meta.tone} size="sm" active />
                <div>
                  <p className="text-sm font-bold" style={{ color: c.text }}>
                    {alert.title}
                  </p>
                  <p
                    className="text-xs mt-1 leading-relaxed text-text-muted"
                    dangerouslySetInnerHTML={{ __html: body }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
