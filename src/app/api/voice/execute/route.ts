// src/app/api/voice/execute/route.ts
//
// Recebe intent estruturado, executa ação no DB. Retorna { ok, summary, undoToken }.
// undoToken permite DESFAZER nos próximos 30s via DELETE /api/voice/execute?undo=<token>.

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { VoiceIntentSchema, summarizeIntent, type VoiceIntent } from "@/lib/voice/parse-intent";

export const maxDuration = 30;
export const runtime = "nodejs";

interface ExecuteBody {
  intent: VoiceIntent;
  transcript: string;
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const sbAuth = await createClient();
  const { data: { user } } = await sbAuth.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Pega patient_id do usuário
  const { data: profile } = await sbAuth
    .from("profiles")
    .select("id, role")
    .eq("user_id", user.id)
    .single();
  if (!profile) return NextResponse.json({ error: "no_profile" }, { status: 404 });

  const { data: patient } = await sbAuth
    .from("patients")
    .select("id")
    .eq("profile_id", profile.id)
    .single();
  if (!patient) {
    return NextResponse.json({ error: "no_patient_record" }, { status: 404 });
  }

  const body = (await req.json().catch(() => null)) as ExecuteBody | null;
  if (!body?.intent) return NextResponse.json({ error: "missing_intent" }, { status: 400 });

  // Re-valida o intent shape (defensive — client poderia mandar lixo)
  const parsed = VoiceIntentSchema.safeParse(body.intent);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_intent", detail: parsed.error.message }, { status: 400 });
  }

  // Service role pra escrita sem fricção RLS
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "missing_supabase_env" }, { status: 500 });
  const sbAdmin = createAdminClient(url, key, { auth: { persistSession: false } });

  const intent = parsed.data;

  // Fire-and-forget achievement check pós voice write — disparado uma vez
  // se intent é write-type (log_meal, log_weight, log_workout). Não bloqueia
  // resposta. Erros silenciados (achievement check é nice-to-have).
  const fireVoiceAchievements = () => {
    if (intent.intent !== "log_meal" && intent.intent !== "log_weight" && intent.intent !== "log_workout") return;
    import("@/lib/achievements/check")
      .then(({ checkAchievements }) =>
        checkAchievements(sbAdmin, patient.id, ["platform", "discovery", "journey"]),
      )
      .catch((err) => console.warn("[voice/execute] achievement check failed", err));
  };

  try {
    switch (intent.intent) {
      case "log_meal": {
        // Busca matching items no food_library pra calcular macros
        const items = await Promise.all(
          intent.meal.items.map(async (it) => {
            const { data: matches } = await sbAdmin
              .from("food_library")
              .select("id, name, calories, protein_g, fat_g, carbs_g")
              .eq("is_public", true)
              .ilike("name", `%${it.name.split(" ")[0]}%`)
              .order("name")
              .limit(1);
            const m = matches?.[0];
            if (m) {
              const factor = it.qty_g / 100;
              return {
                name: it.name,
                content_item_id: m.id,
                quantity_g: it.qty_g,
                kcal: Number(m.calories) * factor,
                protein_g: Number(m.protein_g) * factor,
                carb_g: Number(m.carbs_g) * factor,
                fat_g: Number(m.fat_g) * factor,
                origin: "ai_estimate",
              };
            }
            // sem match: estima por heurística (kcal=qty*1.5 average)
            return {
              name: it.name,
              content_item_id: null,
              quantity_g: it.qty_g,
              kcal: it.qty_g * 1.5,
              protein_g: it.qty_g * 0.05,
              carb_g: it.qty_g * 0.15,
              fat_g: it.qty_g * 0.03,
              origin: "ai_estimate",
            };
          }),
        );

        const totals = items.reduce(
          (acc, i) => ({
            kcal: acc.kcal + i.kcal,
            p: acc.p + i.protein_g,
            c: acc.c + i.carb_g,
            f: acc.f + i.fat_g,
          }),
          { kcal: 0, p: 0, c: 0, f: 0 },
        );

        const { data: log, error } = await sbAdmin
          .from("food_logs")
          .insert({
            patient_id: patient.id,
            meal_slot: intent.meal.slot,
            source: "voice",
            confidence: intent.confidence >= 0.8 ? "high" : intent.confidence >= 0.5 ? "medium" : "low",
            total_kcal: Math.round(totals.kcal),
            total_protein_g: Math.round(totals.p * 10) / 10,
            total_carb_g: Math.round(totals.c * 10) / 10,
            total_fat_g: Math.round(totals.f * 10) / 10,
            notes: body.transcript.slice(0, 500),
            ai_raw_response: { transcript: body.transcript, intent, items },
          })
          .select("id")
          .single();

        if (error || !log) {
          return NextResponse.json({ error: "insert_failed", detail: error?.message }, { status: 500 });
        }

        // Insert items
        await sbAdmin.from("food_log_items").insert(
          items.map((i, idx) => ({
            food_log_id: log.id,
            name: i.name,
            content_item_id: i.content_item_id,
            quantity_g: i.quantity_g,
            kcal: Math.round(i.kcal),
            protein_g: Math.round(i.protein_g * 10) / 10,
            carb_g: Math.round(i.carb_g * 10) / 10,
            fat_g: Math.round(i.fat_g * 10) / 10,
            origin: i.origin,
            position: idx,
          })),
        );

        fireVoiceAchievements();
        return NextResponse.json({
          ok: true,
          summary: summarizeIntent(intent) + ` · ${Math.round(totals.kcal)} kcal`,
          undoToken: `meal:${log.id}`,
        });
      }

      case "log_weight": {
        const today = new Date().toISOString().split("T")[0];
        const { data: existing } = await sbAdmin
          .from("daily_checkins")
          .select("id")
          .eq("patient_id", patient.id)
          .eq("date", today)
          .maybeSingle();

        if (existing) {
          await sbAdmin
            .from("daily_checkins")
            .update({ weight_kg: intent.weight_kg, source: "voice" })
            .eq("id", existing.id);
          fireVoiceAchievements();
          return NextResponse.json({
            ok: true,
            summary: summarizeIntent(intent),
            undoToken: `checkin:${existing.id}`,
          });
        }

        const { data: checkin, error } = await sbAdmin
          .from("daily_checkins")
          .insert({
            patient_id: patient.id,
            date: today,
            weight_kg: intent.weight_kg,
            source: "voice",
          })
          .select("id")
          .single();

        if (error || !checkin) {
          return NextResponse.json({ error: "checkin_failed", detail: error?.message }, { status: 500 });
        }

        fireVoiceAchievements();
        return NextResponse.json({
          ok: true,
          summary: summarizeIntent(intent),
          undoToken: `checkin:${checkin.id}`,
        });
      }

      case "log_workout": {
        // MVP: cria um simple workout_completion sem plan vinculado
        // (workout_completions tem plan_id obrigatório — pra MVP salvamos
        // no notes do daily_checkins do dia como workout livre)
        const today = new Date().toISOString().split("T")[0];
        const note = `Treino voz: ${intent.workout.muscle_groups.join(", ")}${intent.workout.duration_min ? ` (${intent.workout.duration_min}min)` : ""}`;

        const { data: existing } = await sbAdmin
          .from("daily_checkins")
          .select("id, mood")
          .eq("patient_id", patient.id)
          .eq("date", today)
          .maybeSingle();

        if (existing) {
          await sbAdmin
            .from("daily_checkins")
            .update({ trained: true, source: "voice", mood: existing.mood ?? "good" })
            .eq("id", existing.id);
          fireVoiceAchievements();
          return NextResponse.json({
            ok: true,
            summary: summarizeIntent(intent),
            undoToken: `workout:${existing.id}`,
          });
        }

        const { data: ck, error } = await sbAdmin
          .from("daily_checkins")
          .insert({
            patient_id: patient.id,
            date: today,
            trained: true,
            source: "voice",
            mood: "good",
          })
          .select("id")
          .single();

        if (error || !ck) {
          return NextResponse.json({ error: "workout_failed", detail: error?.message, note }, { status: 500 });
        }

        fireVoiceAchievements();
        return NextResponse.json({
          ok: true,
          summary: summarizeIntent(intent),
          undoToken: `workout:${ck.id}`,
        });
      }

      case "query_stats": {
        // Não escreve no DB — só retorna OK pro cliente fazer redirect/abrir aba
        return NextResponse.json({
          ok: true,
          summary: "Abrindo seu " + intent.query,
          action: "navigate",
          target: intent.query === "today" ? "/hoje" : intent.query === "week" ? "/historico" : "/hoje",
        });
      }

      case "play_tutorial": {
        // Busca o melhor match em tutorials via search endpoint (semântico + keyword)
        try {
          const origin = req.nextUrl.origin;
          const searchRes = await fetch(`${origin}/api/academy/search`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              // Passa o cookie do usuário pra search respeitar RLS
              cookie: req.headers.get("cookie") ?? "",
            },
            body: JSON.stringify({ query: intent.query, audience: profile.role ?? "patient" }),
          });
          if (!searchRes.ok) {
            return NextResponse.json({
              ok: false,
              summary: `Tutorial não encontrado: ${intent.query}`,
              error: "tutorial_not_found",
            }, { status: 404 });
          }
          const searchData = await searchRes.json() as {
            found?: boolean;
            tutorial_slug?: string;
            deep_link?: string;
            title?: string;
            fallback_message?: string;
          };
          if (!searchData.found || !searchData.deep_link) {
            return NextResponse.json({
              ok: false,
              summary: searchData.fallback_message ?? `Tutorial não encontrado: ${intent.query}`,
              error: "tutorial_not_found",
            }, { status: 404 });
          }
          return NextResponse.json({
            ok: true,
            summary: `Abrindo: ${searchData.title ?? intent.query}`,
            action: "navigate",
            target: searchData.deep_link,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "search_failed";
          return NextResponse.json({
            ok: false,
            summary: "Erro buscando tutorial",
            error: msg,
          }, { status: 500 });
        }
      }

      case "customize_layout": {
        // Voice-driven layout customization — cliente dispatcha event no /hoje
        // que o VoiceCustomizeListener captura e aplica via EditModeProvider.
        return NextResponse.json({
          ok: true,
          summary: summarizeIntent(intent),
          action: "customize_layout",
          payload: {
            action: intent.action,
            presetId: intent.presetId,
            panelId: intent.panelId,
          },
          target: "/hoje",
        });
      }

      case "unknown":
        return NextResponse.json({
          ok: false,
          summary: summarizeIntent(intent),
          error: "unknown_intent",
        }, { status: 400 });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "execute_failed", detail: msg.slice(0, 500) }, { status: 500 });
  }
}

/** DELETE /api/voice/execute?undo=<token> — desfaz a última ação. */
export async function DELETE(req: NextRequest): Promise<NextResponse> {
  const sbAuth = await createClient();
  const { data: { user } } = await sbAuth.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "missing_supabase_env" }, { status: 500 });
  const sbAdmin = createAdminClient(url, key, { auth: { persistSession: false } });

  const { searchParams } = new URL(req.url);
  const token = searchParams.get("undo");
  if (!token) return NextResponse.json({ error: "missing_token" }, { status: 400 });

  const [kind, id] = token.split(":");
  if (!kind || !id) return NextResponse.json({ error: "bad_token" }, { status: 400 });

  if (kind === "meal") {
    await sbAdmin.from("food_log_items").delete().eq("food_log_id", id);
    await sbAdmin.from("food_logs").delete().eq("id", id);
    return NextResponse.json({ ok: true });
  }
  if (kind === "checkin" || kind === "workout") {
    // pra workout desfaz só trained=false (mantém row se já tinha outros dados)
    if (kind === "workout") {
      await sbAdmin.from("daily_checkins").update({ trained: false }).eq("id", id);
    } else {
      await sbAdmin.from("daily_checkins").delete().eq("id", id);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "unknown_kind" }, { status: 400 });
}
