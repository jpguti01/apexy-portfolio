import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  icon?: LucideIcon;
  /** Rich SVG/JSX illustration. It takes precedence over icon. */
  illustration?: ReactNode;
  /**
   * Accent color as RGB channel string ("R G B"). Defaults to
   * `var(--color-primary-rgb)` so it follows the active design flag/accent.
   * Pass static channels like `"245 158 11"` for non-brand status colors.
   */
  accentRgb?: string;
  title: string;
  description?: string;
  eyebrow?: string;
  align?: "center" | "left";
  compact?: boolean;
  className?: string;
  action?:
    | { label: string; href: string; variant?: "primary" | "secondary" }
    | { label: string; onClick: () => void; variant?: "primary" | "secondary" };
  secondaryAction?: { label: string; href: string } | { label: string; onClick: () => void };
}

export function EmptyState({
  icon: Icon,
  illustration,
  accentRgb = "var(--color-primary-rgb)",
  title,
  description,
  eyebrow,
  align = "center",
  compact = false,
  className,
  action,
  secondaryAction,
}: Props) {
  const renderAction = () => {
    if (!action) return null;
    const variant = action.variant ?? "primary";
    const className =
      variant === "primary"
        ? "group/action inline-flex items-center gap-2 rounded-input bg-brand-primary px-4 py-2.5 text-xs font-semibold text-on-primary shadow-[0_12px_28px_rgb(var(--color-primary-rgb)/0.2)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
        : "group/action inline-flex items-center gap-2 rounded-input border border-[var(--color-border)] bg-[var(--material-control)] px-4 py-2.5 text-xs font-semibold text-text-primary transition-colors hover:bg-[var(--material-active)]";

    const content = (
      <>
        <span>{action.label}</span>
        {variant === "primary" && <ArrowRight size={13} className="transition-transform group-hover/action:translate-x-0.5" />}
      </>
    );

    if ("href" in action) return <Link href={action.href} className={className}>{content}</Link>;
    return <button type="button" onClick={action.onClick} className={className}>{content}</button>;
  };

  const renderSecondary = () => {
    if (!secondaryAction) return null;
    const className = "text-xs font-medium text-text-muted transition-colors hover:text-text-primary";
    if ("href" in secondaryAction) return <Link href={secondaryAction.href} className={className}>{secondaryAction.label}</Link>;
    return <button type="button" onClick={secondaryAction.onClick} className={className}>{secondaryAction.label}</button>;
  };

  const accentStyle = {
    "--empty-accent": accentRgb,
  } as CSSProperties;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-card border border-[var(--color-border)] bg-surface",
        compact ? "px-5 py-7" : "px-6 py-12",
        align === "center" ? "flex flex-col items-center text-center" : "text-left",
        className,
      )}
      style={accentStyle}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-80"
        style={{
          background:
            `radial-gradient(circle at 50% 0%, rgb(${accentRgb} / 0.11), transparent 34%), ` +
            "linear-gradient(180deg, rgba(255,255,255,0.035), transparent 38%)",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute left-6 right-6 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute bottom-4 right-5 grid grid-cols-5 gap-1 opacity-25">
        {Array.from({ length: 15 }).map((_, index) => (
          <span key={index} className="h-1 w-1 rounded-full bg-current" style={{ color: `rgb(${accentRgb})` }} />
        ))}
      </div>

      {illustration ? (
        <div className={cn("relative", compact ? "mb-4" : "mb-5", align === "left" && "inline-flex")} style={{ color: `rgb(${accentRgb})` }}>
          <div className="absolute inset-0 rounded-full opacity-30 blur-3xl" style={{ background: `rgb(${accentRgb})` }} />
          <div className="relative">{illustration}</div>
        </div>
      ) : Icon ? (
        <div
          className={cn("relative flex items-center justify-center rounded-[20px]", compact ? "mb-4 h-12 w-12" : "mb-5 h-14 w-14")}
          style={{
            background: `rgb(${accentRgb} / 0.078)`,
            border: `1px solid rgb(${accentRgb} / 0.188)`,
            boxShadow: `inset 0 0 22px rgb(${accentRgb} / 0.08)`,
          }}
        >
          <div className="absolute inset-0 rounded-full opacity-30 blur-xl" style={{ background: `rgb(${accentRgb})` }} />
          <Icon size={22} style={{ color: `rgb(${accentRgb})`, position: "relative" }} strokeWidth={1.8} />
        </div>
      ) : null}

      {eyebrow && (
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: `rgb(${accentRgb})` }}>
          {eyebrow}
        </p>
      )}
      <h3 className={cn("font-syne font-bold text-text-primary", compact ? "text-sm" : "text-base")} style={{ letterSpacing: "-0.01em" }}>
        {title}
      </h3>
      {description && (
        <p className={cn("mt-2 max-w-sm text-xs leading-relaxed text-text-muted", align === "center" && "mx-auto")}>
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className={cn("mt-5 flex flex-wrap items-center gap-3", align === "center" && "justify-center")}>
          {renderAction()}
          {renderSecondary()}
        </div>
      )}
    </div>
  );
}
