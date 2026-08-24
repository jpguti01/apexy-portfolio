import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const WIDTH = 1600;
const HEIGHT = 533;

const TEXT = "#f6f3ec";
const TEXT_MUTED = "rgba(246,243,236,0.6)";

type Theme = {
  accent: string;
  accentRgb: string;
  second: string;
  secondRgb: string;
  label: string;
  bg: string;
  bgGradient: string;
  pattern: "nutri" | "personal" | "medico";
};

const NUTRI_THEME: Theme = {
  accent: "#b8e84a",
  accentRgb: "184,232,74",
  second: "#5fb37a",
  secondRgb: "95,179,122",
  label: "Nutrição",
  bg: "#0b1410",
  bgGradient:
    "linear-gradient(120deg, #142519 0%, #0a1410 50%, #0d1812 100%)",
  pattern: "nutri",
};

const PERSONAL_THEME: Theme = {
  accent: "#ff7d3f",
  accentRgb: "255,125,63",
  second: "#ffc26b",
  secondRgb: "255,194,107",
  label: "Treinamento",
  bg: "#140d0a",
  bgGradient:
    "linear-gradient(120deg, #1f1410 0%, #0e0a08 50%, #1a1208 100%)",
  pattern: "personal",
};

const MEDICO_THEME: Theme = {
  accent: "#d4f56a",
  accentRgb: "212,245,106",
  second: "#7eb8ff",
  secondRgb: "126,184,255",
  label: "Medicina",
  bg: "#081414",
  bgGradient:
    "linear-gradient(120deg, #0d2424 0%, #08120e 50%, #0a161a 100%)",
  pattern: "medico",
};

function getTheme(specialty: string | null | undefined): Theme {
  switch (specialty) {
    case "personal_trainer":
      return PERSONAL_THEME;
    case "medico":
      return MEDICO_THEME;
    default:
      return NUTRI_THEME;
  }
}

const LOCAL_ALLOWED = /^\/demo\/avatars\/[a-z0-9._-]+\.(png|jpg|jpeg|webp)$/i;

function loadLocalImage(publicPath: string): string | null {
  if (!LOCAL_ALLOWED.test(publicPath)) return null;
  try {
    const publicRoot = path.resolve(process.cwd(), "public");
    const full = path.resolve(publicRoot, publicPath.replace(/^\//, ""));
    if (full !== publicRoot && !full.startsWith(publicRoot + path.sep)) return null;
    const buf = fs.readFileSync(full);
    const ext = path.extname(full).slice(1).toLowerCase();
    const mime = ext === "jpg" ? "jpeg" : ext;
    return `data:image/${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

const SUPABASE_HOST = (() => {
  try {
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!u) return null;
    return new URL(u).hostname.toLowerCase();
  } catch {
    return null;
  }
})();

async function loadRemoteImage(url: string): Promise<string | null> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (!SUPABASE_HOST) return null;
  const host = parsed.hostname.toLowerCase();
  if (host !== SUPABASE_HOST && !host.endsWith("." + SUPABASE_HOST)) return null;
  try {
    const res = await fetch(parsed.toString(), { cache: "no-store", redirect: "manual" });
    if (res.status !== 200) return null;
    const ct = (res.headers.get("content-type") ?? "").toLowerCase();
    if (!ct.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${ct};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

async function loadPhoto(photoUrl: string | null | undefined): Promise<string | null> {
  if (!photoUrl) return null;
  if (photoUrl.startsWith("/")) return loadLocalImage(photoUrl);
  return loadRemoteImage(photoUrl);
}

// =============================================================
// SVG decorativos por especialidade — composição editorial.
// Posicionados em camadas com blur/opacidade pra dar profundidade.
// =============================================================

function NutriDecor({ theme }: { theme: Theme }) {
  return (
    <svg
      width="1600"
      height="533"
      viewBox="0 0 1600 533"
      style={{ position: "absolute", inset: 0, display: "flex" }}
    >
      {/* Folha gigante de fundo, blur, atrás de tudo */}
      <g style={{ filter: "blur(1.5px)" }} opacity="0.7">
        <path
          d="M-60 580 C 80 380, 220 280, 420 250 C 540 235, 620 270, 660 360 C 690 430, 600 510, 460 540 C 280 580, 120 590, -60 580 Z"
          fill={`rgba(${theme.accentRgb},0.10)`}
        />
        <path
          d="M-60 580 Q 220 420, 660 360"
          stroke={`rgba(${theme.accentRgb},0.18)`}
          strokeWidth="1.8"
          fill="none"
        />
      </g>
      {/* Folhas menores camada média */}
      <g opacity="0.85">
        <path
          d="M120 100 C 240 70, 340 130, 360 240 C 320 270, 220 290, 160 250 C 110 220, 90 160, 120 100 Z"
          fill={`rgba(${theme.secondRgb},0.16)`}
          stroke={`rgba(${theme.secondRgb},0.35)`}
          strokeWidth="1.2"
        />
        <path d="M120 100 Q 240 180, 360 240" stroke={`rgba(${theme.secondRgb},0.4)`} strokeWidth="1.2" fill="none" />
      </g>
      {/* Talo orgânico tela toda */}
      <path
        d="M-40 350 Q 180 260, 380 280 T 720 240 T 1040 280 T 1380 220"
        stroke={`rgba(${theme.accentRgb},0.16)`}
        strokeWidth="1.4"
        fill="none"
      />
      {/* Sementes / frutas dispersas */}
      <g>
        <circle cx="280" cy="380" r="11" fill={`rgba(${theme.accentRgb},0.32)`} />
        <circle cx="340" cy="420" r="6" fill={`rgba(${theme.secondRgb},0.4)`} />
        <circle cx="220" cy="440" r="14" fill={`rgba(${theme.accentRgb},0.18)`} />
        <circle cx="180" cy="360" r="4" fill={`rgba(${theme.secondRgb},0.5)`} />
      </g>
      {/* Avocado/oval no topo direito (atrás do retrato) */}
      <g opacity="0.4">
        <ellipse cx="1280" cy="80" rx="120" ry="55" fill={`rgba(${theme.accentRgb},0.15)`} transform="rotate(-18 1280 80)" />
        <ellipse cx="1280" cy="80" rx="70" ry="30" fill={`rgba(${theme.secondRgb},0.18)`} transform="rotate(-18 1280 80)" />
      </g>
      {/* Linha minimal embaixo */}
      <path
        d="M64 480 L 1536 480"
        stroke={`rgba(${theme.accentRgb},0.14)`}
        strokeWidth="1"
        fill="none"
        strokeDasharray="2 8"
      />
    </svg>
  );
}

function PersonalDecor({ theme }: { theme: Theme }) {
  return (
    <svg
      width="1600"
      height="533"
      viewBox="0 0 1600 533"
      style={{ position: "absolute", inset: 0, display: "flex" }}
    >
      {/* Plano de fundo: streaks energéticos diagonais */}
      <g style={{ filter: "blur(2px)" }} opacity="0.5">
        <path
          d="M-80 480 L 600 200 L 660 240 L -20 540 Z"
          fill={`rgba(${theme.accentRgb},0.08)`}
        />
        <path
          d="M-80 580 L 720 280 L 780 320 L -20 640 Z"
          fill={`rgba(${theme.secondRgb},0.06)`}
        />
      </g>
      {/* Halter rotacionado lado superior esquerdo (grande, fundo) */}
      <g transform="translate(80, 80) rotate(-22)" opacity="0.65">
        <rect x="80" y="32" width="280" height="22" rx="6" fill={`rgba(${theme.accentRgb},0.16)`} />
        <rect x="50" y="14" width="46" height="58" rx="9" fill={`rgba(${theme.accentRgb},0.22)`} />
        <rect x="346" y="14" width="46" height="58" rx="9" fill={`rgba(${theme.accentRgb},0.22)`} />
        <rect x="38" y="24" width="14" height="38" rx="4" fill={`rgba(${theme.accentRgb},0.32)`} />
        <rect x="392" y="24" width="14" height="38" rx="4" fill={`rgba(${theme.accentRgb},0.32)`} />
      </g>
      {/* Disco grande embaixo esquerda */}
      <g opacity="0.8">
        <circle cx="180" cy="430" r="78" stroke={`rgba(${theme.accentRgb},0.32)`} strokeWidth="2.2" fill="none" />
        <circle cx="180" cy="430" r="50" stroke={`rgba(${theme.secondRgb},0.4)`} strokeWidth="1.6" fill="none" />
        <circle cx="180" cy="430" r="22" stroke={`rgba(${theme.accentRgb},0.5)`} strokeWidth="1.4" fill="none" />
        <circle cx="180" cy="430" r="4" fill={`rgba(${theme.accentRgb},0.8)`} />
      </g>
      {/* Linhas de movimento centro */}
      <g opacity="0.7">
        <path d="M300 360 L 560 320" stroke={`rgba(${theme.accentRgb},0.4)`} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M320 390 L 620 340" stroke={`rgba(${theme.secondRgb},0.32)`} strokeWidth="2" strokeLinecap="round" />
        <path d="M340 420 L 680 360" stroke={`rgba(${theme.accentRgb},0.24)`} strokeWidth="1.6" strokeLinecap="round" />
      </g>
      {/* Cronômetro decorativo direita (atrás do retrato) */}
      <g opacity="0.32" transform="translate(1270, 70)">
        <circle cx="60" cy="60" r="58" stroke={`rgba(${theme.accentRgb},0.5)`} strokeWidth="2" fill="none" />
        <circle cx="60" cy="60" r="50" stroke={`rgba(${theme.secondRgb},0.4)`} strokeWidth="1" fill="none" strokeDasharray="3 4" />
        <line x1="60" y1="60" x2="60" y2="20" stroke={`rgba(${theme.accentRgb},0.55)`} strokeWidth="2" strokeLinecap="round" />
        <line x1="60" y1="60" x2="86" y2="60" stroke={`rgba(${theme.accentRgb},0.45)`} strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <path
        d="M64 480 L 1536 480"
        stroke={`rgba(${theme.accentRgb},0.14)`}
        strokeWidth="1"
        fill="none"
        strokeDasharray="2 8"
      />
    </svg>
  );
}

function MedicoDecor({ theme }: { theme: Theme }) {
  return (
    <svg width="1600" height="533" viewBox="0 0 1600 533" style={{ position: "absolute", inset: 0, display: "flex" }}>
      {/* ECG full-width centrado */}
      <g opacity="0.55">
        <path
          d="M-40 280 L 300 280 L 340 280 L 360 230 L 400 340 L 440 200 L 480 280 L 1240 280"
          stroke={`rgba(${theme.accentRgb},0.55)`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
      {/* Cruz minimalista esquerda */}
      <g transform="translate(120, 80)" opacity="0.7">
        <rect x="42" y="0" width="36" height="120" rx="6" fill={`rgba(${theme.accentRgb},0.18)`} />
        <rect x="0" y="42" width="120" height="36" rx="6" fill={`rgba(${theme.accentRgb},0.18)`} />
      </g>
      {/* Onda/molécula direita atrás do retrato */}
      <g opacity="0.4" transform="translate(1240, 80)">
        <circle cx="50" cy="50" r="14" fill={`rgba(${theme.accentRgb},0.5)`} />
        <circle cx="120" cy="100" r="10" fill={`rgba(${theme.secondRgb},0.5)`} />
        <circle cx="80" cy="140" r="8" fill={`rgba(${theme.accentRgb},0.5)`} />
        <line x1="50" y1="50" x2="120" y2="100" stroke={`rgba(${theme.accentRgb},0.4)`} strokeWidth="1.4" />
        <line x1="120" y1="100" x2="80" y2="140" stroke={`rgba(${theme.secondRgb},0.4)`} strokeWidth="1.4" />
      </g>
      <path
        d="M64 480 L 1536 480"
        stroke={`rgba(${theme.accentRgb},0.14)`}
        strokeWidth="1"
        fill="none"
        strokeDasharray="2 8"
      />
    </svg>
  );
}

function DecorFor({ theme }: { theme: Theme }) {
  if (theme.pattern === "personal") return <PersonalDecor theme={theme} />;
  if (theme.pattern === "medico") return <MedicoDecor theme={theme} />;
  return <NutriDecor theme={theme} />;
}

export async function GET(_req: Request, { params }: { params: Promise<{ doctorId: string }> }) {
  const { doctorId } = await params;

  const supabase = createAdminClient();
  const { data: doctor } = await supabase
    .from("doctors")
    .select("profile_id, specialty, public_city")
    .eq("id", doctorId)
    .maybeSingle();

  const [{ data: profile }, { data: settings }] = await Promise.all([
    doctor?.profile_id
      ? supabase.from("profiles").select("name, avatar_url").eq("id", doctor.profile_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("doctor_settings").select("tagline, photo_url, years_experience").eq("doctor_id", doctorId).maybeSingle(),
  ]);

  const rawName = (profile as { name?: string | null } | null)?.name ?? "Especialista";
  const displayName = rawName.replace(/^Dra?\.\s+/i, "").trim();
  const firstName = displayName.split(/\s+/)[0] ?? displayName;
  const tagline = (settings as { tagline?: string | null } | null)?.tagline ?? "Especialista verificado";
  const city = (doctor as { public_city?: string | null } | null)?.public_city ?? "";
  const years = (settings as { years_experience?: number | null } | null)?.years_experience ?? null;
  const specialty = (doctor as { specialty?: string | null } | null)?.specialty ?? null;
  const theme = getTheme(specialty);

  const photoUrl =
    (settings as { photo_url?: string | null } | null)?.photo_url ??
    (profile as { avatar_url?: string | null } | null)?.avatar_url ??
    null;
  const photoBase64 = await loadPhoto(photoUrl);

  // Tamanho dinâmico — nome longo encolhe pra evitar overflow.
  const nameLen = firstName.length;
  const nameSize = nameLen <= 6 ? 188 : nameLen <= 9 ? 156 : nameLen <= 12 ? 128 : 104;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: theme.bg,
          backgroundImage: theme.bgGradient,
          position: "relative",
          fontFamily: "system-ui, sans-serif",
          overflow: "hidden",
        }}
      >
        {/* Halo de luz atrás do retrato */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `radial-gradient(circle at 80% 50%, rgba(${theme.accentRgb},0.22) 0%, rgba(${theme.secondRgb},0.05) 30%, transparent 60%)`,
            display: "flex",
          }}
        />

        {/* Pattern editorial da especialidade */}
        <DecorFor theme={theme} />

        {/* Coluna texto esquerda */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "64px 64px 64px 80px",
            width: "65%",
            position: "relative",
            zIndex: 2,
          }}
        >
          {/* Eyebrow / badge */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 28,
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: theme.accent,
                boxShadow: `0 0 16px rgba(${theme.accentRgb},0.95)`,
                display: "flex",
              }}
            />
            <span
              style={{
                fontSize: 18,
                letterSpacing: "0.38em",
                textTransform: "uppercase",
                color: TEXT,
                fontWeight: 600,
              }}
            >
              {theme.label}
              {city ? `  ·  ${city}` : ""}
            </span>
          </div>

          {/* Primeiro nome — grande pra impacto editorial */}
          <span
            style={{
              fontSize: nameSize,
              fontWeight: 800,
              color: TEXT,
              letterSpacing: "-0.045em",
              lineHeight: 0.9,
              textShadow: `0 0 50px rgba(${theme.accentRgb},0.28)`,
            }}
          >
            {firstName}
          </span>

          {/* Nome completo (se sobrenome) — sutil abaixo */}
          {displayName.length > firstName.length && (
            <span
              style={{
                fontSize: 30,
                fontWeight: 500,
                color: TEXT_MUTED,
                marginTop: 12,
                letterSpacing: "0.02em",
              }}
            >
              {displayName.split(/\s+/).slice(1).join(" ")}
            </span>
          )}

          {/* Tagline */}
          <span
            style={{
              fontSize: 28,
              color: `rgba(${theme.accentRgb},0.9)`,
              fontWeight: 500,
              marginTop: 24,
              letterSpacing: "0.005em",
            }}
          >
            {tagline}
          </span>

          {/* Linha de credenciais (anos) */}
          {years && years > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                marginTop: 22,
              }}
            >
              <div style={{ width: 28, height: 1, backgroundColor: `rgba(${theme.accentRgb},0.5)`, display: "flex" }} />
              <span
                style={{
                  fontSize: 16,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: TEXT_MUTED,
                  fontWeight: 500,
                }}
              >
                {years} {years === 1 ? "ano" : "anos"} de experiência
              </span>
            </div>
          )}
        </div>

        {/* Retrato circular direita */}
        {photoBase64 && (
          <div
            style={{
              position: "absolute",
              right: 96,
              top: "50%",
              transform: "translateY(-50%)",
              width: 380,
              height: 380,
              borderRadius: 999,
              overflow: "hidden",
              border: `4px solid rgba(${theme.accentRgb},0.6)`,
              boxShadow: `0 0 120px rgba(${theme.accentRgb},0.35), 0 0 0 12px rgba(${theme.accentRgb},0.08), inset 0 0 0 1px rgba(255,255,255,0.05)`,
              display: "flex",
              zIndex: 3,
            }}
          >
            <img
              src={photoBase64}
              width={380}
              height={380}
              alt=""
              style={{ objectFit: "cover", width: "100%", height: "100%" }}
            />
          </div>
        )}

        {/* Vinheta inferior pra textura editorial */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(180deg, transparent 0%, transparent 65%, rgba(0,0,0,0.55) 100%)",
            display: "flex",
            zIndex: 1,
          }}
        />
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      headers: {
        "Cache-Control": "no-store, max-age=0, must-revalidate",
        Pragma: "no-cache",
      },
    },
  );
}
