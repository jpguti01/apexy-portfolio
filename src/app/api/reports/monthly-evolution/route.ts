import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";

export const dynamic = "force-dynamic";

type PatientProfile = { name: string | null; avatar_url: string | null; phone: string | null } | null;
type DoctorProfile = { name: string | null; phone: string | null } | null;
type DoctorSettings = {
  brand_logo_url: string | null;
  accent_color: string | null;
  tagline: string | null;
  bio: string | null;
} | null;

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function formatDate(dateLike: string | null | undefined) {
  if (!dateLike) return "-";
  const date = new Date(dateLike.includes("T") ? dateLike : `${dateLike}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function formatNumber(value: number, digits = 0) {
  return value.toLocaleString("pt-BR", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function pct(value: number, total: number) {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / total) * 100)));
}

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function firstOf<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export async function GET(request: NextRequest) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "Nao autorizado" }, { status: auth.status });
  }

  const patientId = request.nextUrl.searchParams.get("patient_id");
  if (!patientId) {
    return NextResponse.json({ error: "patient_id obrigatorio" }, { status: 400 });
  }

  const admin = createAdminClient();
  const today = new Date();
  const start = addDays(today, -30);
  const startIso = isoDate(start);
  const todayIso = isoDate(today);

  const { data: doctor } = await admin
    .from("doctors")
    .select(`
      id, specialty, public_slug,
      profiles!doctors_profile_id_fkey(name, phone),
      doctor_settings(brand_logo_url, accent_color, tagline, bio)
    `)
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();

  if (!doctor && auth.ctx.profile.role !== "admin") {
    return NextResponse.json({ error: "Especialista nao encontrado" }, { status: 404 });
  }

  let patientQuery = admin
    .from("patients")
    .select("id, goal, assigned_doctor_id, profiles!patients_profile_id_fkey(name, avatar_url, phone)")
    .eq("id", patientId);

  if (auth.ctx.profile.role === "doctor") {
    patientQuery = patientQuery.eq("assigned_doctor_id", doctor?.id ?? "");
  }

  const { data: patient } = await patientQuery.maybeSingle();
  if (!patient) {
    return NextResponse.json({ error: "Paciente nao encontrado ou fora da sua carteira" }, { status: 404 });
  }

  const [
    checkinsRes,
    foodLogsRes,
    bodyCompsRes,
    photosRes,
    plansRes,
    workoutCompletionsRes,
  ] = await Promise.all([
    admin
      .from("daily_checkins")
      .select("date, weight_kg, sleep_hours, trained, mood")
      .eq("patient_id", patientId)
      .gte("date", startIso)
      .order("date", { ascending: true }),
    admin
      .from("food_logs")
      .select("date, meal_slot, total_kcal, total_protein_g, total_carb_g, total_fat_g, logged_at")
      .eq("patient_id", patientId)
      .gte("date", startIso)
      .order("date", { ascending: true }),
    admin
      .from("body_compositions")
      .select("recorded_at, weight_kg, body_fat_pct, muscle_mass_kg")
      .eq("patient_id", patientId)
      .gte("recorded_at", addDays(today, -90).toISOString())
      .order("recorded_at", { ascending: true }),
    admin
      .from("progress_photos")
      .select("taken_at, image_url")
      .eq("patient_id", patientId)
      .gte("taken_at", addDays(today, -90).toISOString())
      .order("taken_at", { ascending: false })
      .limit(4),
    admin
      .from("nutrition_plans")
      .select("title, valid_from, valid_until")
      .eq("patient_id", patientId)
      .order("valid_from", { ascending: false })
      .limit(1),
    admin
      .from("workout_completions")
      .select("date, duration_min, title")
      .eq("patient_id", patientId)
      .gte("date", startIso)
      .order("date", { ascending: true }),
  ]);

  const patientProfile = firstOf(patient.profiles) as PatientProfile;
  const doctorProfile = firstOf(doctor?.profiles) as DoctorProfile;
  const doctorSettings = firstOf(doctor?.doctor_settings) as DoctorSettings;
  const checkins = checkinsRes.data ?? [];
  const foodLogs = foodLogsRes.data ?? [];
  const bodyComps = bodyCompsRes.data ?? [];
  const photos = photosRes.data ?? [];
  const activePlan = (plansRes.data ?? [])[0] ?? null;
  const workouts = workoutCompletionsRes.data ?? [];

  const checkinDates = new Set(checkins.map((item) => item.date));
  const trainedDays = checkins.filter((item) => item.trained).length + workouts.length;
  const sleepRows = checkins.filter((item) => item.sleep_hours != null);
  const avgSleep = sleepRows.length > 0
    ? sleepRows.reduce((sum, item) => sum + Number(item.sleep_hours ?? 0), 0) / sleepRows.length
    : 0;
  const loggedMeals = foodLogs.length;
  const mealTarget30d = 30 * 4;
  const mealAdherence = pct(loggedMeals, mealTarget30d);
  const checkinAdherence = pct(checkinDates.size, 30);
  const workoutAdherence = pct(trainedDays, 16);
  const overallScore = Math.round((mealAdherence * 0.38) + (checkinAdherence * 0.34) + (workoutAdherence * 0.28));
  const kcalAvg = foodLogs.length > 0
    ? foodLogs.reduce((sum, item) => sum + Number(item.total_kcal ?? 0), 0) / foodLogs.length
    : 0;
  const latestComp = bodyComps[bodyComps.length - 1] ?? null;
  const firstComp = bodyComps[0] ?? null;
  const weightDelta = latestComp?.weight_kg != null && firstComp?.weight_kg != null
    ? Number(latestComp.weight_kg) - Number(firstComp.weight_kg)
    : null;
  const bodyFatDelta = latestComp?.body_fat_pct != null && firstComp?.body_fat_pct != null
    ? Number(latestComp.body_fat_pct) - Number(firstComp.body_fat_pct)
    : null;
  const accent = doctorSettings?.accent_color || "#d4f56a";
  const reportTitle = `Relatorio mensal - ${patientProfile?.name ?? "Paciente"}`;

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(reportTitle)}</title>
  <style>
    :root { --accent: ${escapeHtml(accent)}; --bg: #050607; --panel: rgba(255,255,255,.055); --line: rgba(255,255,255,.12); --muted: #9a9a9f; --text: #f8f7f2; }
    * { box-sizing: border-box; }
    body { margin: 0; background: radial-gradient(circle at 80% 0%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 36%), #050607; color: var(--text); font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .page { max-width: 1040px; margin: 0 auto; padding: 42px 28px 56px; }
    .topbar { display: flex; align-items: center; justify-content: space-between; gap: 24px; margin-bottom: 26px; }
    .brand { display: flex; align-items: center; gap: 14px; min-width: 0; }
    .logo { width: 54px; height: 54px; border-radius: 18px; border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent); background: rgba(0,0,0,.42); display: grid; place-items: center; overflow: hidden; box-shadow: 0 18px 50px color-mix(in srgb, var(--accent) 16%, transparent); }
    .logo img { width: 100%; height: 100%; object-fit: contain; padding: 8px; }
    .logo span { color: var(--accent); font-weight: 900; font-size: 22px; }
    .eyebrow { color: var(--accent); font-size: 11px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; }
    h1 { margin: 8px 0 0; font-size: clamp(34px, 5vw, 58px); line-height: .96; letter-spacing: -.04em; }
    h2 { margin: 0; font-size: 18px; }
    p { color: var(--muted); line-height: 1.55; }
    .print { border: 1px solid var(--line); background: var(--accent); color: #101306; border-radius: 999px; padding: 12px 18px; font-weight: 900; cursor: pointer; }
    .hero { border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--line)); border-radius: 30px; padding: 30px; background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 10%, transparent), rgba(255,255,255,.035) 44%, rgba(0,0,0,.24)); box-shadow: inset 0 1px 0 rgba(255,255,255,.08); }
    .hero-grid { display: grid; grid-template-columns: 1.1fr .9fr; gap: 22px; align-items: stretch; }
    .score { border: 1px solid var(--line); border-radius: 28px; padding: 24px; background: rgba(0,0,0,.24); display: flex; flex-direction: column; justify-content: space-between; }
    .score-ring { width: 150px; height: 150px; border-radius: 50%; display: grid; place-items: center; margin-left: auto; background: conic-gradient(var(--accent) ${overallScore}%, rgba(255,255,255,.08) 0); box-shadow: 0 0 36px color-mix(in srgb, var(--accent) 16%, transparent); }
    .score-ring div { width: 118px; height: 118px; border-radius: 50%; background: #070809; display: grid; place-items: center; text-align: center; border: 1px solid rgba(255,255,255,.08); }
    .score-ring strong { font-size: 42px; line-height: 1; }
    .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
    .card { border: 1px solid var(--line); border-radius: 24px; padding: 18px; background: var(--panel); box-shadow: inset 0 1px 0 rgba(255,255,255,.06); }
    .value { margin-top: 8px; font-size: 30px; font-weight: 900; letter-spacing: -.03em; }
    .metric-label { color: var(--muted); font-size: 10px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
    .bar { height: 7px; border-radius: 99px; background: rgba(255,255,255,.08); overflow: hidden; margin-top: 12px; }
    .bar span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 55%, white)); }
    .section { margin-top: 22px; }
    .timeline { display: grid; gap: 10px; }
    .row { display: grid; grid-template-columns: 112px 1fr auto; gap: 16px; align-items: center; border: 1px solid rgba(255,255,255,.08); border-radius: 18px; padding: 12px 14px; background: rgba(255,255,255,.032); }
    .pill { border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent); color: var(--accent); border-radius: 999px; padding: 5px 9px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .1em; }
    .photos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    .photo { aspect-ratio: 4/5; border-radius: 22px; border: 1px solid var(--line); background: linear-gradient(135deg, rgba(255,255,255,.08), rgba(255,255,255,.02)); display: grid; place-items: center; color: var(--muted); font-size: 12px; overflow: hidden; }
    .photo img { width: 100%; height: 100%; object-fit: cover; }
    @media (max-width: 760px) { .hero-grid, .grid, .photos { grid-template-columns: 1fr; } .topbar { align-items: flex-start; flex-direction: column; } .row { grid-template-columns: 1fr; } .score-ring { margin-left: 0; } }
    @media print { body { background: #050607; } .print { display: none; } .page { padding: 24px; } .card, .hero { break-inside: avoid; } }
  </style>
</head>
<body>
  <main class="page">
    <div class="topbar">
      <div class="brand">
        <div class="logo">${doctorSettings?.brand_logo_url ? `<img src="${escapeHtml(doctorSettings.brand_logo_url)}" alt="" />` : "<span>A</span>"}</div>
        <div>
          <div class="eyebrow">Apexy Performance Report</div>
          <strong>${escapeHtml(doctorProfile?.name ?? "Especialista")}</strong>
          <p style="margin:2px 0 0">${escapeHtml(doctorSettings?.tagline ?? "Relatorio de evolucao e adesao mensal")}</p>
        </div>
      </div>
      <button class="print" onclick="window.print()">Salvar em PDF</button>
    </div>

    <section class="hero">
      <div class="hero-grid">
        <div>
          <div class="eyebrow">${formatDate(startIso)} - ${formatDate(todayIso)}</div>
          <h1>${escapeHtml(patientProfile?.name ?? "Paciente")}</h1>
          <p>${escapeHtml(patient.goal ?? "Acompanhamento de performance, adesao e evolucao corporal nos ultimos 30 dias.")}</p>
          <div class="grid" style="grid-template-columns: repeat(3, minmax(0, 1fr));">
            <div class="card"><div class="metric-label">Plano ativo</div><div class="value" style="font-size:18px">${escapeHtml(activePlan?.title ?? "Sem plano ativo")}</div></div>
            <div class="card"><div class="metric-label">Validade</div><div class="value" style="font-size:18px">${formatDate(activePlan?.valid_until)}</div></div>
            <div class="card"><div class="metric-label">Fotos</div><div class="value">${photos.length}</div></div>
          </div>
        </div>
        <div class="score">
          <div>
            <div class="metric-label">Score de adesao mensal</div>
            <p>Composto por check-ins, refeicoes registradas e treino concluido.</p>
          </div>
          <div class="score-ring"><div><strong>${overallScore}</strong><span>%</span></div></div>
        </div>
      </div>
    </section>

    <section class="grid section">
      <div class="card"><div class="metric-label">Check-ins</div><div class="value">${checkinDates.size}/30</div><div class="bar"><span style="width:${checkinAdherence}%"></span></div></div>
      <div class="card"><div class="metric-label">Refeicoes</div><div class="value">${loggedMeals}</div><p style="margin:6px 0 0">media ${formatNumber(kcalAvg)} kcal</p><div class="bar"><span style="width:${mealAdherence}%"></span></div></div>
      <div class="card"><div class="metric-label">Treinos</div><div class="value">${trainedDays}</div><div class="bar"><span style="width:${workoutAdherence}%"></span></div></div>
      <div class="card"><div class="metric-label">Sono medio</div><div class="value">${avgSleep ? `${formatNumber(avgSleep, 1)}h` : "-"}</div><p style="margin:6px 0 0">${sleepRows.length} noites medidas</p></div>
    </section>

    <section class="grid section" style="grid-template-columns: repeat(3, minmax(0, 1fr));">
      <div class="card"><div class="metric-label">Peso</div><div class="value">${latestComp?.weight_kg != null ? `${formatNumber(Number(latestComp.weight_kg), 1)} kg` : "-"}</div><p>${weightDelta == null ? "sem comparativo" : `${weightDelta >= 0 ? "+" : ""}${formatNumber(weightDelta, 1)} kg no periodo`}</p></div>
      <div class="card"><div class="metric-label">Gordura corporal</div><div class="value">${latestComp?.body_fat_pct != null ? `${formatNumber(Number(latestComp.body_fat_pct), 1)}%` : "-"}</div><p>${bodyFatDelta == null ? "sem comparativo" : `${bodyFatDelta >= 0 ? "+" : ""}${formatNumber(bodyFatDelta, 1)} p.p.`}</p></div>
      <div class="card"><div class="metric-label">Massa magra</div><div class="value">${latestComp?.muscle_mass_kg != null ? `${formatNumber(Number(latestComp.muscle_mass_kg), 1)} kg` : "-"}</div><p>baseado nos registros de composicao</p></div>
    </section>

    <section class="section card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px">
        <div>
          <div class="eyebrow">Timeline 30 dias</div>
          <h2>Eventos principais</h2>
        </div>
        <span class="pill">Apex 360</span>
      </div>
      <div class="timeline">
        ${[
          ...checkins.slice(-5).map((item) => ({ date: item.date, title: "Check-in registrado", desc: `${item.weight_kg ? `${item.weight_kg} kg · ` : ""}${item.sleep_hours ? `${item.sleep_hours}h sono · ` : ""}${item.trained ? "treinou" : "sem treino marcado"}`, tag: "check-in" })),
          ...foodLogs.slice(-5).map((item) => ({ date: item.logged_at ?? item.date, title: "Refeicao registrada", desc: `${item.meal_slot ?? "refeicao"} · ${item.total_kcal ?? 0} kcal`, tag: "nutricao" })),
          ...workouts.slice(-4).map((item) => ({ date: item.date, title: "Treino concluido", desc: `${item.title ?? "sessao"}${item.duration_min ? ` · ${item.duration_min} min` : ""}`, tag: "treino" })),
        ]
          .sort((a, b) => String(b.date).localeCompare(String(a.date)))
          .slice(0, 10)
          .map((event) => `<div class="row"><strong>${formatDate(event.date)}</strong><div><b>${escapeHtml(event.title)}</b><p style="margin:2px 0 0">${escapeHtml(event.desc)}</p></div><span class="pill">${escapeHtml(event.tag)}</span></div>`)
          .join("") || `<p>Registre check-ins, refeicoes e treinos para montar a timeline automatica.</p>`}
      </div>
    </section>

    <section class="section">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px">
        <div>
          <div class="eyebrow">Evolucao visual</div>
          <h2>Fotos recentes</h2>
        </div>
      </div>
      <div class="photos">
        ${photos.map((photo) => /^https?:\/\//i.test(photo.image_url)
          ? `<div class="photo"><img src="${escapeHtml(photo.image_url)}" alt="Foto de progresso" /></div>`
          : `<div class="photo">${formatDate(photo.taken_at)}</div>`).join("") || `<div class="photo">Sem fotos recentes</div>`}
      </div>
    </section>
  </main>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Content-Disposition": `inline; filename="relatorio-${patientId}.html"`,
    },
  });
}
