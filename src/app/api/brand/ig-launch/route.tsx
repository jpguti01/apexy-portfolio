import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

/**
 * Imagem de lançamento Instagram (formato square 1080x1080).
 *
 * URL: https://apexy.app/api/brand/ig-launch
 *
 * V5: VERSAO LIMPA DIAGNOSTICA.
 *
 * Removido tudo que estava criando "efeito halo" ao redor do wordmark:
 *  - Sem radial gradient no background (causava elipse clara central)
 *  - Sem drop-shadow no wordmark (causava glow lime ao redor)
 *  - Background 100% flat dark
 *  - PNG continua processado com sharp pra remover pixels escuros do
 *    proprio asset (mantida do V4)
 *
 * Se nessa versao ainda houver halo visivel, problema e o PNG em si e
 * precisa intervencao de design.
 */

export const runtime = "nodejs";
export const dynamic = "force-static";

const SIZE = 1080;

const BG = "#1a1a1f";
const ACCENT = "#d4f56a";
const TEAL = "#d4f56a";
const TEXT = "#f4f1ea";
const TEXT_MUTED = "rgba(244,241,234,0.55)";

let wordmarkBase64Cached: string | null = null;

async function getCleanWordmarkBase64(): Promise<string> {
  if (wordmarkBase64Cached) return wordmarkBase64Cached;

  const rawBuffer = fs.readFileSync(
    path.join(process.cwd(), "public/brand/apexy-wordmark-t.png"),
  );

  const { data, info } = await sharp(rawBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Mais agressivo agora: qualquer pixel com alpha < 200 OU brightness < 120
  // vira completamente transparente. Pega pixels escuros + semi-transparentes
  // do antialiasing.
  const cleaned = Buffer.from(data);
  for (let i = 0; i < cleaned.length; i += 4) {
    const r = cleaned[i];
    const g = cleaned[i + 1];
    const b = cleaned[i + 2];
    const a = cleaned[i + 3];
    const brightness = (r + g + b) / 3;
    if (brightness < 120 || a < 200) {
      cleaned[i + 3] = 0;
    }
  }

  const cleanedPng = await sharp(cleaned, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();

  wordmarkBase64Cached = `data:image/png;base64,${cleanedPng.toString("base64")}`;
  return wordmarkBase64Cached;
}

export async function GET() {
  const wordmarkBase64 = await getCleanWordmarkBase64();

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
          backgroundColor: BG, // FLAT dark, sem gradient
          position: "relative",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {/* Pill EDIÇÃO DE LANÇAMENTO */}
        <div
          style={{
            position: "absolute",
            top: 80,
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 22px",
            borderRadius: 999,
            backgroundColor: "rgba(212,245,106,0.10)",
            border: "1px solid rgba(212,245,106,0.32)",
          }}
        >
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: 999,
              backgroundColor: ACCENT,
              display: "flex",
            }}
          />
          <span
            style={{
              fontSize: 16,
              letterSpacing: "0.32em",
              textTransform: "uppercase",
              color: ACCENT,
              fontWeight: 600,
            }}
          >
            Edição de lançamento
          </span>
        </div>

        {/* Wordmark — sem drop-shadow, sem nada atras */}
        <img
          src={wordmarkBase64}
          width={640}
          height={116}
          alt="Apexy"
          style={{
            objectFit: "contain",
            marginBottom: 24,
          }}
        />

        {/* Tagline trinity */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            marginTop: 12,
          }}
        >
          <span
            style={{
              fontSize: 30,
              letterSpacing: "0.04em",
              color: TEXT,
              fontWeight: 600,
            }}
          >
            Performance.
          </span>
          <span
            style={{
              fontSize: 30,
              letterSpacing: "0.04em",
              color: ACCENT,
              fontWeight: 700,
            }}
          >
            Saúde.
          </span>
          <span
            style={{
              fontSize: 30,
              letterSpacing: "0.04em",
              color: TEAL,
              fontWeight: 700,
            }}
          >
            Nutrição.
          </span>
        </div>

        {/* Linha decorativa */}
        <div
          style={{
            marginTop: 48,
            width: 80,
            height: 1,
            backgroundColor: "rgba(212,245,106,0.4)",
            display: "flex",
          }}
        />

        {/* Subtexto institucional */}
        <div
          style={{
            marginTop: 32,
            display: "flex",
            justifyContent: "center",
            maxWidth: 760,
            padding: "0 60px",
          }}
        >
          <span
            style={{
              fontSize: 22,
              color: TEXT_MUTED,
              fontWeight: 400,
              textAlign: "center",
              lineHeight: 1.5,
            }}
          >
            A plataforma brasileira de saúde, treino e nutrição construída com especialistas verificados.
          </span>
        </div>

        {/* Domínio rodapé */}
        <div
          style={{
            position: "absolute",
            bottom: 80,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              fontSize: 16,
              letterSpacing: "0.42em",
              textTransform: "uppercase",
              color: "rgba(244,241,234,0.40)",
              fontWeight: 500,
            }}
          >
            apexy.app
          </span>
        </div>

        {/* Acentos */}
        <div
          style={{
            position: "absolute",
            top: 48,
            left: 48,
            width: 10,
            height: 10,
            borderRadius: 999,
            backgroundColor: ACCENT,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 48,
            right: 48,
            width: 10,
            height: 10,
            borderRadius: 999,
            backgroundColor: TEAL,
            display: "flex",
          }}
        />
      </div>
    ),
    {
      width: SIZE,
      height: SIZE,
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=300",
        "Content-Disposition": 'inline; filename="apexy-ig-launch.png"',
      },
    },
  );
}
