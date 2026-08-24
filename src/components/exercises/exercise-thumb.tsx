"use client";

import Image from "next/image";
import { createElement } from "react";
import {
  Activity,
  Anchor,
  Circle,
  Dumbbell,
  Footprints,
  Hexagon,
  Layers,
  Move,
  Target,
  TrendingUp,
  User,
  Wind,
  Zap,
} from "lucide-react";
import { isHumanReferenceAsset } from "@/lib/exercises/media";

interface Props {
  src: string | null;
  previewSrc?: string | null;
  name: string;
  muscleGroup?: string | null;
  equipment?: string | null;
  size?: number;
  className?: string;
}

type GroupStyle = {
  from: string;
  to: string;
  ring: string;
  iconClass: string;
};

const DEFAULT_STYLE: GroupStyle = {
  from: "rgba(212,245,106,0.20)",
  to: "rgba(212,245,106,0.04)",
  ring: "rgba(212,245,106,0.28)",
  iconClass: "text-brand-primary",
};

const GROUP_STYLES: Record<string, GroupStyle> = {
  peito: { from: "rgba(255,158,90,0.28)", to: "rgba(255,90,90,0.08)", ring: "rgba(255,158,90,0.32)", iconClass: "text-[#ff9e5a]" },
  costas: { from: "rgba(212,245,106,0.26)", to: "rgba(212,245,106,0.08)", ring: "rgba(212,245,106,0.32)", iconClass: "text-[#d4f56a]" },
  ombro: { from: "rgba(192,132,252,0.26)", to: "rgba(168,85,247,0.08)", ring: "rgba(192,132,252,0.32)", iconClass: "text-[#c084fc]" },
  biceps: { from: "rgba(212,245,106,0.30)", to: "rgba(212,245,106,0.06)", ring: "rgba(212,245,106,0.36)", iconClass: "text-brand-primary" },
  triceps: { from: "rgba(212,245,106,0.30)", to: "rgba(212,245,106,0.06)", ring: "rgba(212,245,106,0.36)", iconClass: "text-brand-primary" },
  quadriceps: { from: "rgba(125,211,252,0.26)", to: "rgba(56,189,248,0.08)", ring: "rgba(125,211,252,0.32)", iconClass: "text-[#7dd3fc]" },
  posterior: { from: "rgba(252,211,77,0.26)", to: "rgba(245,158,11,0.08)", ring: "rgba(252,211,77,0.32)", iconClass: "text-[#fcd34d]" },
  gluteo: { from: "rgba(251,113,133,0.26)", to: "rgba(239,68,68,0.08)", ring: "rgba(251,113,133,0.32)", iconClass: "text-[#fb7185]" },
  panturrilha: { from: "rgba(147,197,253,0.26)", to: "rgba(212,245,106,0.08)", ring: "rgba(147,197,253,0.32)", iconClass: "text-[#93c5fd]" },
  abdomen: { from: "rgba(134,239,172,0.26)", to: "rgba(212,245,106,0.08)", ring: "rgba(134,239,172,0.32)", iconClass: "text-[#86efac]" },
  funcional: { from: "rgba(212,245,106,0.30)", to: "rgba(212,245,106,0.06)", ring: "rgba(212,245,106,0.32)", iconClass: "text-brand-primary" },
  mobilidade: { from: "rgba(212,245,106,0.26)", to: "rgba(125,211,252,0.06)", ring: "rgba(212,245,106,0.32)", iconClass: "text-[#d4f56a]" },
  antebraco: { from: "rgba(255,158,90,0.22)", to: "rgba(252,211,77,0.06)", ring: "rgba(255,158,90,0.28)", iconClass: "text-[#ff9e5a]" },
  trapezio: { from: "rgba(192,132,252,0.22)", to: "rgba(168,85,247,0.06)", ring: "rgba(192,132,252,0.28)", iconClass: "text-[#c084fc]" },
  cardio: { from: "rgba(251,113,133,0.30)", to: "rgba(239,68,68,0.08)", ring: "rgba(251,113,133,0.34)", iconClass: "text-[#fb7185]" },
  estabilidade: { from: "rgba(252,211,77,0.26)", to: "rgba(245,158,11,0.06)", ring: "rgba(252,211,77,0.30)", iconClass: "text-[#fcd34d]" },
};

const EQUIPMENT_ICON_BY_KEY: Record<string, typeof Dumbbell> = {
  barra: Dumbbell,
  halteres: Dumbbell,
  anilha: Hexagon,
  kettlebell: Circle,
  maquina: Layers,
  smith: Layers,
  "hack-machine": Layers,
  polia: TrendingUp,
  "peso corporal": User,
  "peso-corporal": User,
  banda: Move,
  elastico: Move,
  fitas: Move,
  trx: Move,
  "swiss-ball": Circle,
  "swiss-bar": Dumbbell,
  "trap-bar": Dumbbell,
  landmine: Dumbbell,
  slider: Wind,
  sled: Wind,
  "battle-rope": Activity,
  corda: Activity,
  "slam-ball": Circle,
  "medicine-ball": Circle,
  "foam-roller": Anchor,
  esteira: Activity,
  bike: Activity,
  ergometro: Activity,
  "ergometro-remo": Activity,
  "salto-caixa": Zap,
  parallettes: Anchor,
  "agility-ladder": Footprints,
  cone: Target,
  banco: Layers,
  "banco-declinado": Layers,
  ghd: Layers,
  leg_press: Layers,
  "leg-press": Layers,
};

function pickGroupStyle(group: string | null | undefined): GroupStyle {
  if (!group) return DEFAULT_STYLE;
  return GROUP_STYLES[group.toLowerCase()] ?? DEFAULT_STYLE;
}

function pickEquipmentIcon(equipment: string | null | undefined): typeof Dumbbell {
  if (!equipment) return Dumbbell;
  const norm = equipment.toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return EQUIPMENT_ICON_BY_KEY[norm] ?? Dumbbell;
}

function isVideo(url?: string | null): boolean {
  return !!url && /\.(webm|mp4|mov)(\?|$)/i.test(url);
}

function AvatarPlaceholder({
  name,
  muscleGroup,
  equipment,
  size,
  className,
}: Required<Pick<Props, "name" | "size">> & Pick<Props, "muscleGroup" | "equipment" | "className">) {
  const style = pickGroupStyle(muscleGroup);
  const equipmentIcon = pickEquipmentIcon(equipment);
  const iconSize = Math.max(10, Math.round(size * 0.22));

  return (
    <div
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 50% 38%, ${style.from}, ${style.to})`,
        boxShadow: `inset 0 0 0 1px ${style.ring}`,
      }}
      className={className ?? "rounded-input flex items-center justify-center flex-shrink-0 relative overflow-hidden"}
      aria-label={`Avatar demonstrativo de ${name}`}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative" style={{ width: "46%", height: "62%" }}>
          <span className="absolute left-1/2 top-0 h-[18%] aspect-square -translate-x-1/2 rounded-full bg-text-primary/80" />
          <span className="absolute left-1/2 top-[20%] h-[34%] w-[22%] -translate-x-1/2 rounded-full bg-text-primary/80" />
          <span className="absolute left-[14%] top-[27%] h-[8%] w-[34%] -rotate-12 rounded-full bg-text-primary/70" />
          <span className="absolute right-[14%] top-[27%] h-[8%] w-[34%] rotate-12 rounded-full bg-text-primary/70" />
          <span className="absolute left-[30%] bottom-[2%] h-[36%] w-[9%] rotate-6 rounded-full bg-text-primary/70" />
          <span className="absolute right-[30%] bottom-[2%] h-[36%] w-[9%] -rotate-6 rounded-full bg-text-primary/70" />
        </div>
      </div>
      <div className="absolute bottom-1 right-1 rounded-full bg-app-bg/70 p-1">
        {createElement(equipmentIcon, { size: iconSize, "aria-hidden": true, className: style.iconClass, strokeWidth: 1.75 })}
      </div>
    </div>
  );
}

export function ExerciseThumb({ src, previewSrc, name, muscleGroup, equipment, size = 48, className }: Props) {
  const safeSrc = isHumanReferenceAsset(src) ? null : src;
  const safePreviewSrc = isHumanReferenceAsset(previewSrc) ? null : previewSrc;
  const primaryImageSrc = safeSrc ?? safePreviewSrc;
  const dims = { width: size, height: size };
  const srcIsVideo = isVideo(safeSrc);
  const previewIsVideo = isVideo(safePreviewSrc);
  const hasTwoFrames = !srcIsVideo && !previewIsVideo && !!safeSrc && !!safePreviewSrc && safeSrc !== safePreviewSrc;

  if (previewIsVideo && safePreviewSrc) {
    return (
      <div
        style={dims}
        className={className ?? "rounded-input bg-app-bg border border-[var(--color-border)] overflow-hidden flex-shrink-0 relative"}
        aria-label={name}
      >
        {safeSrc && !srcIsVideo ? (
          <Image src={safeSrc} alt="" aria-hidden="true" fill unoptimized sizes={`${size}px`} className="object-cover" />
        ) : null}
        <video
          src={safePreviewSrc}
          poster={safeSrc && !srcIsVideo ? safeSrc : undefined}
          autoPlay
          loop
          muted
          playsInline
          aria-label={name}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
    );
  }

  if (srcIsVideo && safeSrc) {
    return (
      <div
        style={dims}
        className={className ?? "rounded-input bg-app-bg border border-[var(--color-border)] overflow-hidden flex-shrink-0 relative"}
        aria-label={name}
      >
        <video src={safeSrc} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" aria-label={name} />
      </div>
    );
  }

  if (hasTwoFrames) {
    return (
      <div
        style={dims}
        className={className ?? "rounded-input bg-app-bg border border-[var(--color-border)] overflow-hidden flex-shrink-0 relative"}
        aria-label={name}
      >
        <Image
          src={safeSrc}
          alt={name}
          fill
          unoptimized
          sizes={`${size}px`}
          className="object-cover"
        />
        <Image
          src={safePreviewSrc}
          alt=""
          aria-hidden="true"
          fill
          unoptimized
          sizes={`${size}px`}
          className="exercise-frame-alternate object-cover"
        />
      </div>
    );
  }

  if (primaryImageSrc) {
    return (
      <Image
        src={primaryImageSrc}
        alt={name}
        width={size}
        height={size}
        unoptimized
        style={dims}
        className={className ?? "rounded-input bg-app-bg border border-[var(--color-border)] object-cover flex-shrink-0"}
      />
    );
  }

  return (
    <AvatarPlaceholder
      name={name}
      muscleGroup={muscleGroup}
      equipment={equipment}
      size={size}
      className={className}
    />
  );
}
