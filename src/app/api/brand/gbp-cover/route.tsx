import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";

/**
 * Capa horizontal pra Google Business Profile.
 *
 * Dimensoes: 1080x608 (recomendado oficial). Suficiente pra desktop, mobile
 * crop e Knowledge Panel sem perder elementos importantes.
 *
 * URL pra download: https://apexy.app/api/brand/gbp-cover
 *
 * Composicao centrada porque GBP corta lateral em formatos mobile. Logo
 * + tagline + URL no centro vertical. Acentos lime/teal nos cantos pra
 * indicar marca sem competir com o centro.
 */

export const runtime = "nodejs";
export const dynamic = "force-static";

const WIDTH = 1080;
const HEIGHT = 608;

// Design 2.0 tokens (hardcoded — CSS vars não funcionam no runtime do OG)
const BG = "#1a1a1f";
const ACCENT = "#d4f56a";
const TEAL = "#d4f56a";
const TEXT = "#f4f1ea";
const TEXT_MUTED = "rgba(244,241,234,0.65)";

const wordmarkBase64 = `data:image/png;base64,${fs
  .readFileSync(path.join(process.cwd(), "public/brand/apexy-wordmark-t.png"))
  .toString("base64")}`;

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: BG,
          backgroundImage: `radial-gradient(ellipse 55% 65% at 50% 55%, rgba(212,245,106,0.18) 0%, rgba(212,245,106,0.07) 38%, transparent 75%)`,
          position: "relative",
          padding: 48,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {/* Vinheta superior+inferior pra dar profundidade */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, transparent 25%, transparent 75%, rgba(0,0,0,0.40) 100%)",
            display: "flex",
          }}
        />

        {/* Linha decorativa horizontal de fundo */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            height: 1,
            backgroundImage:
              "linear-gradient(90deg, transparent 0%, rgba(212,245,106,0.18) 50%, transparent 100%)",
            display: "flex",
          }}
        />

        {/* Wordmark */}
        <img
          src={wordmarkBase64}
          width={520}
          height={94}
          alt="Apexy"
          style={{
            objectFit: "contain",
            filter: "drop-shadow(0 0 28px rgba(212,245,106,0.22))",
            marginBottom: 8,
          }}
        />

        {/* Tagline + acentos */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            marginTop: 18,
          }}
        >
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              backgroundColor: ACCENT,
              boxShadow: `0 0 12px rgba(212,245,106,0.7)`,
              display: "flex",
            }}
          />
          <span
            style={{
              fontSize: 21,
              letterSpacing: "0.42em",
              textTransform: "uppercase",
              color: TEXT,
              fontWeight: 500,
            }}
          >
            Performance
          </span>
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              backgroundColor: TEAL,
              boxShadow: `0 0 12px rgba(212,245,106,0.7)`,
              display: "flex",
            }}
          />
        </div>

        {/* Subline */}
        <div
          style={{
            marginTop: 22,
            display: "flex",
            justifyContent: "center",
            maxWidth: 700,
          }}
        >
          <span
            style={{
              fontSize: 19,
              color: TEXT_MUTED,
              fontWeight: 400,
              textAlign: "center",
              lineHeight: 1.4,
            }}
          >
            Saúde, treino e nutrição com especialistas verificados
          </span>
        </div>

        {/* Domínio rodapé */}
        <div
          style={{
            position: "absolute",
            bottom: 36,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              fontSize: 14,
              letterSpacing: "0.36em",
              textTransform: "uppercase",
              color: "rgba(244,241,234,0.42)",
              fontWeight: 500,
            }}
          >
            apexy.app
          </span>
        </div>

        {/* Cantos: bolinhas decorativas */}
        <div
          style={{
            position: "absolute",
            top: 36,
            left: 36,
            width: 8,
            height: 8,
            borderRadius: 999,
            backgroundColor: ACCENT,
            boxShadow: `0 0 18px rgba(212,245,106,0.55)`,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 36,
            right: 36,
            width: 8,
            height: 8,
            borderRadius: 999,
            backgroundColor: TEAL,
            boxShadow: `0 0 18px rgba(212,245,106,0.55)`,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 36,
            left: 36,
            width: 8,
            height: 8,
            borderRadius: 999,
            backgroundColor: TEAL,
            boxShadow: `0 0 18px rgba(212,245,106,0.55)`,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 36,
            right: 36,
            width: 8,
            height: 8,
            borderRadius: 999,
            backgroundColor: ACCENT,
            boxShadow: `0 0 18px rgba(212,245,106,0.55)`,
            display: "flex",
          }}
        />
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
        "Content-Disposition": 'inline; filename="apexy-gbp-cover.png"',
      },
    },
  );
}
