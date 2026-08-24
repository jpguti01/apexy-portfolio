"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Instagram, Camera, X, Check } from "lucide-react";
import {
  type Variant, type ShareCardInput,
  renderShareCardByVariant, renderStickerCard,
  buildCaption, buildInstagramStoryUrl, detectPlatform,
} from "@/lib/share-card";
import { VariantTile } from "./variant-tile";
import { PumpShotCapture } from "./pump-shot-capture";
import { CaptionCopyButton } from "./caption-copy-button";

interface Props {
  open: boolean;
  onClose: () => void;
  input: Omit<ShareCardInput, "pumpShotDataUrl">;
}

const VARIANTS: Variant[] = ["heatmap", "spotlight", "splits"];

export function ShareCardModal({ open, onClose, input: baseInput }: Props) {
  const [variant, setVariant] = useState<Variant>("heatmap");
  const [pumpShot, setPumpShot] = useState<string | null>(null);
  const [pumpOpen, setPumpOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [postShareHint, setPostShareHint] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const fullInput: ShareCardInput = { ...baseInput, pumpShotDataUrl: pumpShot };

  async function handleShare() {
    if (sharing) return;
    setSharing(true);
    setPostShareHint(null);
    try {
      const caption = buildCaption({
        durationMin: fullInput.durationMin,
        tonnageKg: fullInput.totalVolumeKg,
        highlight: fullInput.highlight,
        handle: fullInput.patientHandle,
      });

      const appId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
      const platform = detectPlatform(typeof navigator !== "undefined" ? navigator.userAgent : "");
      const isMobile = platform === "ios" || platform === "android";

      // Copia legenda pro clipboard sempre (user cola depois)
      try { await navigator.clipboard.writeText(caption); } catch {}

      // CAMINHO 1 (Strava-like): IG Story deep link com SÓ o sticker.
      // User escolhe a própria foto como fundo no IG. Requer FB App ID.
      if (appId && isMobile) {
        const stickerBlob = await renderStickerCard(fullInput);
        const stickerUrl = URL.createObjectURL(stickerBlob);
        const revokeSticker = () => setTimeout(() => URL.revokeObjectURL(stickerUrl), 15_000);

        const igUrl = buildInstagramStoryUrl({
          platform,
          appId,
          // Sem backgroundImage → IG abre câmera, user escolhe foto
          // (passamos string vazia porque o tipo exige; IG ignora vazio)
          backgroundImageUrl: "",
          stickerImageUrl: stickerUrl,
          // Cores do gradient se o user pular a foto e usar fundo de cor
          topBackgroundColor: "1a1a1f",
          bottomBackgroundColor: "0e0e12",
        });

        if (igUrl) {
          window.location.href = igUrl;
          revokeSticker();
          return;
        }
        revokeSticker();
      }

      // CAMINHO 2 (fallback sem App ID): renderiza card completo + Web Share API
      const blob = await renderShareCardByVariant(variant, fullInput);
      const file = new File([blob], "treino-apex.png", { type: "image/png" });
      const blobUrl = URL.createObjectURL(blob);
      const revokeBlob = () => setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);

      if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text: caption });
          if (isMobile) {
            setPostShareHint(
              "Legenda copiada. Se quiser fazer estilo Strava (selfie + adesivo), me peça pra configurar o redirect direto.",
            );
          }
        } finally { revokeBlob(); }
        return;
      }

      // CAMINHO 3: desktop — download + clipboard
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = "treino-apex.png";
      a.click();
      setPostShareHint("PNG baixado e legenda copiada — abra o Instagram pra postar.");
      revokeBlob();
    } catch (e) {
      console.error("share failed", e);
      setPostShareHint("Algo deu errado no compartilhamento — tenta de novo.");
    } finally {
      setSharing(false);
    }
  }

  if (!open || !mounted) return null;

  const modalContent = (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="flex flex-col bg-app-bg"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 10000,
        }}
      >
        <header className="flex justify-between items-center px-4 py-3 border-b border-[var(--color-border)]">
          <h2 className="font-syne text-lg text-text-primary">Compartilhar treino</h2>
          <button onClick={onClose} className="w-10 h-10 rounded-full flex items-center justify-center text-text-muted" aria-label="Fechar">
            <X size={20} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-4 -mx-4 px-4">
            {VARIANTS.map((v) => (
              <button
                key={v}
                onClick={() => setVariant(v)}
                className="snap-center shrink-0"
                aria-label={`Selecionar variante ${v}`}
              >
                <VariantTile variant={v} input={fullInput} active={variant === v} />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPumpOpen(true)}
            className="w-full h-12 rounded-card border border-[var(--color-border)] text-text-primary flex items-center justify-center gap-2 text-sm mt-4"
          >
            <Camera size={14} />
            {pumpShot ? "Trocar foto de fundo" : "Tirar foto pra entrar no fundo"}
          </button>
        </div>

        <footer
          className="px-4 border-t border-[var(--color-border)] flex flex-col gap-3"
          style={{
            paddingTop: "0.75rem",
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
        >
          {postShareHint && (
            <div className="rounded-card bg-brand-primary-soft-15 border border-brand-primary-soft-30 px-3 py-2 text-xs text-text-primary flex items-center gap-2">
              <Check size={14} className="text-brand-primary shrink-0" />
              <span>{postShareHint}</span>
            </div>
          )}
          <CaptionCopyButton caption={buildCaption({
            durationMin: baseInput.durationMin,
            tonnageKg: baseInput.totalVolumeKg,
            highlight: baseInput.highlight,
            handle: baseInput.patientHandle,
          })} />
          <button
            type="button"
            onClick={handleShare}
            disabled={sharing}
            className="w-full h-14 rounded-card bg-brand-primary text-app-bg font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            style={{ boxShadow: "0 0 28px rgba(212,245,106,0.3)" }}
          >
            <Instagram size={16} />
            {sharing ? "Gerando…" : "Postar no Story do Instagram"}
          </button>
        </footer>
      </motion.div>

      <AnimatePresence>
        {pumpOpen && (
          <PumpShotCapture
            open
            onClose={() => setPumpOpen(false)}
            onCapture={(url) => { setPumpShot(url); setPumpOpen(false); }}
          />
        )}
      </AnimatePresence>
    </>
  );

  return createPortal(modalContent, document.body);
}
