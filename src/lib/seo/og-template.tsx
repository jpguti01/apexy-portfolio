import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

/**
 * Helper compartilhado pra gerar Open Graph images com identidade visual
 * Apexy consistente.
 *
 * Usado por todas as rotas que tem opengraph-image.tsx:
 *  - /blog/[slug]/opengraph-image.tsx (tag "Blog" + post meta)
 *  - /nutricionista-online/opengraph-image.tsx (tag "Landing")
 *  - /app-de-dieta/opengraph-image.tsx (tag "Landing")
 *  - etc.
 *
 * Por que existir um template central:
 *  Sem ele, cada opengraph-image.tsx tinha ~150 linhas de JSX duplicado.
 *  Mudar o design = caçar N arquivos. Com o helper, mudar 1 arquivo
 *  atualiza visual de todas as OG da plataforma simultaneamente.
 */

const SIZE = { width: 1200, height: 630 };

const BG = "#1a1a1f";
const ACCENT = "#d4f56a";
const TEAL = "#d4f56a";
const TEXT = "#f4f1ea";
const TEXT_MUTED = "rgba(244,241,234,0.55)";

export type OgMetaItem = {
  /** Texto principal do item (ex: "Equipe Apexy", "27 de maio de 2026") */
  text: string;
  /** True pra texto em branco bold (default = muted) */
  emphasis?: boolean;
  /** Cor do bullet ANTES desse item (lime ou teal). undefined = sem bullet */
  bulletColor?: "lime" | "teal";
};

/**
 * Carrega o wordmark Apexy oficial (apexy-wordmark-t.png — "APEXY" em
 * lime) e processa com sharp pra remover halo/antialiasing escuro.
 *
 * Por que wordmark em vez de icon:
 *  - Em renderizacao pequena (48px), o icon (triangulo + folha) lia
 *    visualmente como warning sign
 *  - Wordmark com letras "APEXY" e inequivoco e auto-identifica marca
 *  - Mesmo asset usado em /api/brand/ig-launch
 *
 * Cacheado no escopo do modulo — roda uma vez por instancia da Function.
 */
let wordmarkBase64Cached: string | null = null;

async function getCleanWordmarkBase64(): Promise<string> {
  if (wordmarkBase64Cached) return wordmarkBase64Cached;

  const raw = fs.readFileSync(
    path.join(process.cwd(), "public/brand/apexy-wordmark-t.png"),
  );

  // Pixel-level cleanup: forca pixels escuros + semi-transparentes a alpha 0
  const { data, info } = await sharp(raw)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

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
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();

  wordmarkBase64Cached = `data:image/png;base64,${cleanedPng.toString("base64")}`;
  return wordmarkBase64Cached;
}

export type OgTemplateProps = {
  /**
   * Texto curto do pill no topo direito (ex: "Blog", "Landing", "Press").
   * Cor lime sempre.
   */
  tag: string;

  /** Titulo grande do meio (h1). Trunca em ~80 chars. */
  title: string;

  /**
   * Itens de meta no rodape esquerdo (autor + data + reading time, etc).
   * Bullets coloridos entre items pra ritmo visual.
   */
  meta?: OgMetaItem[];
};

/**
 * Renderiza o ImageResponse padrao Apexy. Use dentro do `default export`
 * do opengraph-image.tsx.
 *
 * Async porque carrega o icone Apexy oficial via sharp (limpa halo).
 */
export async function renderOgTemplate(props: OgTemplateProps): Promise<ImageResponse> {
  const { tag, title, meta } = props;
  const wordmarkBase64 = await getCleanWordmarkBase64();

  // Trunca titulos longos pra nao quebrar layout
  const displayTitle = title.length > 80 ? `${title.slice(0, 77)}...` : title;
  const titleFontSize = displayTitle.length > 55 ? 58 : 72;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: BG,
          backgroundImage: `radial-gradient(ellipse 65% 50% at 50% 30%, rgba(212,245,106,0.16) 0%, rgba(212,245,106,0.06) 40%, transparent 75%)`,
          position: "relative",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: 60,
        }}
      >
        {/* Vinheta inferior */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(180deg, transparent 0%, transparent 70%, rgba(0,0,0,0.50) 100%)",
            display: "flex",
          }}
        />

        {/* Top: Brand + Tag */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 1,
          }}
        >
          {/* Apexy wordmark oficial (apexy-wordmark-t.png limpo via sharp) */}
          {/* Width/height como NUMERO — string falha silenciosamente em @vercel/og */}
          { }
          <img
            src={wordmarkBase64}
            width={220}
            height={40}
            alt="Apexy"
            style={{ objectFit: "contain", display: "flex" }}
          />

          {/* Tag pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 18px",
              borderRadius: 999,
              backgroundColor: "rgba(212,245,106,0.12)",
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
                fontSize: 14,
                letterSpacing: "0.32em",
                textTransform: "uppercase",
                color: ACCENT,
                fontWeight: 700,
              }}
            >
              {tag}
            </span>
          </div>
        </div>

        {/* Middle: Title — protagonista visual */}
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            zIndex: 1,
            marginTop: 20,
          }}
        >
          <h1
            style={{
              fontSize: titleFontSize,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
              color: TEXT,
              margin: 0,
              textWrap: "balance" as const,
            }}
          >
            {displayTitle}
          </h1>
        </div>

        {/* Bottom: Meta + URL */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 1,
            marginTop: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 18,
              color: TEXT_MUTED,
            }}
          >
            {meta?.map((item, i) => (
              <div
                key={i}
                style={{ display: "flex", alignItems: "center", gap: 14 }}
              >
                {item.bulletColor && (
                  <span
                    style={{
                      color: item.bulletColor === "lime" ? ACCENT : TEAL,
                      fontSize: 8,
                    }}
                  >
                    ●
                  </span>
                )}
                <span
                  style={{
                    color: item.emphasis ? TEXT : TEXT_MUTED,
                    fontWeight: item.emphasis ? 600 : 400,
                  }}
                >
                  {item.text}
                </span>
              </div>
            ))}
          </div>

          <span
            style={{
              fontSize: 14,
              letterSpacing: "0.42em",
              textTransform: "uppercase",
              color: "rgba(244,241,234,0.40)",
              fontWeight: 600,
            }}
          >
            apexy.app
          </span>
        </div>

        {/* Acento decorativo canto superior direito */}
        <div
          style={{
            position: "absolute",
            top: 60,
            right: 60,
            width: 6,
            height: 6,
            borderRadius: 999,
            backgroundColor: TEAL,
            display: "flex",
            zIndex: 0,
          }}
        />
      </div>
    ),
    { ...SIZE },
  );
}

/**
 * Constants reusaveis pra opengraph-image.tsx files.
 * Cada file deve exportar: alt, size, contentType.
 */
export const OG_SIZE = SIZE;
export const OG_CONTENT_TYPE = "image/png" as const;
