import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ApexyIconTone = "lime" | "orange" | "purple" | "red" | "gold" | "slate";
export type ApexyIconSize = "xs" | "sm" | "md" | "lg" | "xl";

const TONE_RGB: Record<ApexyIconTone, string> = {
  lime: "var(--color-primary-rgb)",
  orange: "245 135 74",
  purple: "168 85 247",
  red: "239 68 68",
  gold: "212 175 95",
  slate: "148 163 184",
};

const SIZE_CLASS: Record<ApexyIconSize, string> = {
  xs: "h-5 w-5 rounded-[9px]",
  sm: "h-7 w-7 rounded-[12px]",
  md: "h-9 w-9 rounded-[16px]",
  lg: "h-11 w-11 rounded-[18px]",
  xl: "h-14 w-14 rounded-[22px]",
};

const ICON_SIZE: Record<ApexyIconSize, number> = {
  xs: 10,
  sm: 12,
  md: 15,
  lg: 18,
  xl: 22,
};

const ACCENT_WORDS: Array<[needle: string, tone: ApexyIconTone]> = [
  ["168 85 247", "purple"],
  ["181 124 245", "purple"],
  ["147 51 234", "purple"],
  ["245 135 74", "orange"],
  ["245 158 11", "orange"],
  ["249 115 22", "orange"],
  ["234 179 8", "gold"],
  ["212 175 95", "gold"],
  ["239 68 68", "red"],
  ["245 90 90", "red"],
  ["220 38 38", "red"],
  ["236 72 153", "purple"],
  ["100 116 139", "slate"],
  ["148 163 184", "slate"],
];

export function apexyIconToneFromRgb(rgb?: string): ApexyIconTone {
  if (!rgb || rgb.includes("--color-primary")) return "lime";
  const normalized = rgb.replace(/\s+/g, " ").trim();
  return ACCENT_WORDS.find(([needle]) => normalized.includes(needle))?.[1] ?? "lime";
}

interface ApexyIconBadgeProps {
  icon: LucideIcon;
  tone?: ApexyIconTone;
  rgb?: string;
  size?: ApexyIconSize;
  active?: boolean;
  label?: string;
  className?: string;
  iconClassName?: string;
}

export function ApexyIconBadge({
  icon: Icon,
  tone = "lime",
  rgb,
  size = "md",
  active = false,
  label,
  className,
  iconClassName,
}: ApexyIconBadgeProps) {
  const channels = rgb ?? TONE_RGB[tone];
  const style = {
    color: `rgb(${channels})`,
    background:
      `radial-gradient(circle at 32% 20%, rgba(255,255,255,0.18), transparent 26%), ` +
      `linear-gradient(145deg, rgb(${channels} / 0.2), rgb(${channels} / 0.045) 58%, rgba(255,255,255,0.025))`,
    borderColor: `rgb(${channels} / ${active ? "0.58" : "0.3"})`,
    boxShadow: active
      ? `0 0 0 1px rgb(${channels} / 0.22), 0 0 26px -8px rgb(${channels} / 0.7), inset 0 0 18px rgb(${channels} / 0.09)`
      : `inset 0 0 18px rgb(${channels} / 0.07)`,
  } satisfies CSSProperties;

  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden border transition-transform duration-300",
        active && "scale-[1.03]",
        SIZE_CLASS[size],
        className,
      )}
      style={style}
    >
      <span
        aria-hidden
        className="absolute -left-1 top-1/2 h-[2px] w-[76%] -translate-y-1/2 -rotate-[24deg] rounded-full bg-current opacity-35 blur-[0.15px]"
      />
      <span
        aria-hidden
        className="absolute bottom-[18%] right-[15%] h-1 w-1 rounded-full bg-current opacity-60 shadow-[0_0_10px_currentColor]"
      />
      <span
        aria-hidden
        className="absolute inset-[3px] rounded-[inherit] border border-white/5"
      />
      <Icon
        size={ICON_SIZE[size]}
        strokeWidth={active ? 2.25 : 2}
        className={cn("relative z-10 drop-shadow-[0_0_8px_currentColor]", iconClassName)}
      />
    </span>
  );
}
