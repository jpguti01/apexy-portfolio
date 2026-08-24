// JSX type augmentation para <model-viewer> (Web Component do Google).
// Carregado via next/dynamic; só precisa do tipo JSX intrínseco.

import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": DetailedHTMLProps<
        HTMLAttributes<HTMLElement> & {
          src?: string;
          poster?: string;
          alt?: string;
          "camera-controls"?: boolean | "";
          "auto-rotate"?: boolean | "";
          autoplay?: boolean | "";
          "animation-name"?: string;
          "time-scale"?: string | number;
          "shadow-intensity"?: string | number;
          "exposure"?: string | number;
          "interaction-prompt"?: "auto" | "when-focused" | "none";
          "loading"?: "auto" | "lazy" | "eager";
          "reveal"?: "auto" | "interaction" | "manual";
          "camera-orbit"?: string;
          "min-camera-orbit"?: string;
          "max-camera-orbit"?: string;
          "auto-rotate-delay"?: string | number;
          "rotation-per-second"?: string;
          "environment-image"?: string;
          "ar"?: boolean | "";
          "ar-modes"?: string;
        },
        HTMLElement
      >;
    }
  }
}

export {};
