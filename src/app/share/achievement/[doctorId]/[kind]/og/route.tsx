import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/server";
import { ACHIEVEMENT_DEFS, type AchievementKind } from "@/lib/rewards/achievements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ doctorId: string; kind: string }> },
) {
  const { doctorId, kind } = await params;
  const def = ACHIEVEMENT_DEFS[kind as AchievementKind];

  if (!def) {
    return new Response("not found", { status: 404 });
  }

  const admin = createAdminClient();
  const { data: doctorRow } = await admin
    .from("doctors")
    .select("profile_id, profiles!inner(name)")
    .eq("id", doctorId)
    .maybeSingle();

  type ProfileShape = { name?: string } | { name?: string }[] | null;
  const profile = (doctorRow as { profiles: ProfileShape } | null)?.profiles;
  const profilesArr = Array.isArray(profile) ? profile : profile ? [profile] : [];
  const doctorName = profilesArr[0]?.name?.split(" ")[0] ?? "Profissional";

  const rgb = def.rgb;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: `radial-gradient(ellipse at top, rgba(${rgb.split(" ").join(",")},0.18), #070B14 60%), #070B14`,
          color: "#F8FAFC",
          fontFamily: "system-ui, sans-serif",
          padding: "60px",
          position: "relative",
        }}
      >
        {/* Apex logo top-left */}
        <div
          style={{
            position: "absolute",
            top: 40,
            left: 60,
            fontSize: 28,
            fontWeight: 800,
            color: `rgb(${rgb})`,
            letterSpacing: "-0.02em",
            display: "flex",
          }}
        >
          Apex Rewards
        </div>

        {/* Selo visual da conquista */}
        <div
          style={{
            width: 210,
            height: 210,
            borderRadius: 56,
            marginBottom: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: `rgb(${rgb})`,
            border: `2px solid rgba(${rgb.split(" ").join(",")},0.55)`,
            background: `radial-gradient(circle at 28% 20%, rgba(255,255,255,0.2), transparent 28%), linear-gradient(145deg, rgba(${rgb.split(" ").join(",")},0.22), rgba(${rgb.split(" ").join(",")},0.06))`,
            boxShadow: `0 0 60px rgba(${rgb.split(" ").join(",")},0.35)`,
            fontSize: 50,
            fontWeight: 900,
            letterSpacing: "-0.03em",
          }}
        >
          APEX
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: 72,
            fontWeight: 800,
            color: "#F8FAFC",
            letterSpacing: "-0.025em",
            textAlign: "center",
            lineHeight: 1.05,
            marginBottom: 16,
            display: "flex",
          }}
        >
          {def.title}
        </div>

        {/* Subtitle "desbloqueado por X" */}
        <div
          style={{
            fontSize: 28,
            color: "#94a3b8",
            textAlign: "center",
            display: "flex",
            gap: "8px",
            alignItems: "center",
          }}
        >
          <span>Conquistado por</span>
          <span style={{ color: `rgb(${rgb})`, fontWeight: 700 }}>{doctorName}</span>
        </div>

        {/* Footer URL */}
        <div
          style={{
            position: "absolute",
            bottom: 40,
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: 22,
            color: "#64748b",
          }}
        >
          <span>apexy.com.br</span>
          <span style={{ color: `rgb(${rgb})` }}>·</span>
          <span>Programa de fidelidade pra nutricionistas</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
