import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { searchListedDoctors } from '@/lib/marketplace/queries';
import { createBrief, persistMatches, type DoctorMatch } from '@/lib/marketplace/matchmaking';
import { isAnthropicBillingError, isBreakerOpen, openBreaker } from '@/lib/apex/_shared/billing-guard';
import { consumeApiRateLimit, rateLimitResponse } from '@/lib/security/rate-limit';

const Body = z.object({
  specialty: z.enum(['nutricionista','personal_trainer','medico','psicologo','fisioterapeuta']),
  goal: z.string().min(5).max(500),
  restrictions: z.string().max(1000).nullable().optional(),
  preferences: z.string().max(500).nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  consultation_mode: z.enum(['online','presencial','any']).nullable().optional(),
  budget_max_cents: z.number().int().min(0).nullable().optional(),
  anon_session_id: z.string().min(8).max(128).nullable().optional(),
});

const SYSTEM_PROMPT = `Você é Apex, assistente de matchmaking de saúde no app Apexy.

Recebe um BRIEF de paciente (objetivo, restrições, preferências) e uma LISTA de profissionais candidatos.

Sua missão: ranquear top 5 candidatos com score 0-100 e razão curta (uma frase) explicando o match.

REGRAS:
- Score reflete: alinhamento com objetivo > restrições atendidas > preferências de modo/cidade > preço dentro do orçamento
- Razão: máx 1 frase em PT-BR, voz ativa, mencione 1-2 fatores específicos do candidato (ex: "anos de experiência em diabetes + atendimento online")
- NUNCA invente dados que não estão no candidato. Se candidato não tem informação relevante, score baixo.
- Diversifica: se 2 candidatos parecem iguais, prefira o com mais anos de experiência ou bio mais detalhada.

Use a tool 'rank_candidates' pra retornar output estruturado.`;

const RANK_TOOL = {
  name: 'rank_candidates',
  description: 'Retorna ranking de doctors candidatos com score e razão.',
  input_schema: {
    type: 'object' as const,
    properties: {
      ranking: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            doctor_id: { type: 'string', description: 'UUID do doctor candidato.' },
            score: { type: 'integer', description: 'Score 0-100.' },
            reason: { type: 'string', description: 'Razão curta (1 frase).' },
          },
          required: ['doctor_id', 'score', 'reason'],
        },
        maxItems: 5,
        description: 'Top 5 candidatos ordenados por score desc.',
      },
    },
    required: ['ranking'],
  },
};

export async function POST(req: Request) {
  const rateLimit = await consumeApiRateLimit(req, {
    scope: 'matchmaking-score',
    limit: 12,
    windowSeconds: 60 * 60,
    failClosed: true,
  });
  if (!rateLimit.allowed) return rateLimitResponse(rateLimit);

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: 'invalid_body', details: String(e) }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'api_key_not_configured' }, { status: 500 });
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  let patientProfileId: string | null = null;
  if (auth.user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', auth.user.id)
      .maybeSingle();
    patientProfileId = profile?.id ?? null;
  }

  // 1. Cria brief
  const admin = createAdminClient();
  const brief = await createBrief(admin, {
    specialty: body.specialty,
    goal: body.goal,
    restrictions: body.restrictions,
    preferences: body.preferences,
    city: body.city,
    consultation_mode: body.consultation_mode,
    budget_max_cents: body.budget_max_cents,
    patient_id: patientProfileId,
    anon_session_id: patientProfileId ? null : (body.anon_session_id ?? null),
  });

  // 2. Carrega top 30 candidatos pra dar pro modelo
  const candidates = await searchListedDoctors(admin, {
    specialty: body.specialty,
    city: body.city ?? undefined,
    mode: body.consultation_mode === 'any' ? undefined : (body.consultation_mode ?? undefined),
    priceMaxCents: body.budget_max_cents ?? undefined,
    pageSize: 30,
    sort: 'relevance',
  });

  if (candidates.items.length === 0) {
    return NextResponse.json({
      brief_id: brief.id,
      ranking: [],
      empty: true,
    });
  }

  // 3. Compacta features dos candidatos pro modelo
  const candidatesData = candidates.items.map((d) => ({
    id: d.id,
    name: d.profile_name,
    tagline: d.settings_tagline,
    bio: d.settings_bio?.slice(0, 200),
    years: d.settings_years_experience,
    city: d.public_city,
    mode: d.public_consultation_mode,
    price_first_cents: d.settings_price_primeira_consulta,
    tags: d.tags.map((t) => t.label).slice(0, 8),
  }));

  // 4. Chama Claude com tool
  const anthropic = new Anthropic({ apiKey });
  const userPrompt = `BRIEF DO PACIENTE:
- Especialidade: ${body.specialty}
- Objetivo: ${body.goal}
${body.restrictions ? `- Restrições: ${body.restrictions}` : ''}
${body.preferences ? `- Preferências: ${body.preferences}` : ''}
${body.city ? `- Cidade: ${body.city}` : ''}
${body.consultation_mode ? `- Modalidade: ${body.consultation_mode}` : ''}
${body.budget_max_cents ? `- Orçamento máx: R$ ${(body.budget_max_cents / 100).toFixed(2)}` : ''}

CANDIDATOS (${candidatesData.length}):
${JSON.stringify(candidatesData, null, 2)}

Use rank_candidates pra retornar top 5.`;

  if (isBreakerOpen()) {
    return NextResponse.json({ error: 'ai_unavailable', detail: 'Matchmaking IA temporariamente indisponível.' }, { status: 503 });
  }

  let response;
  try {
    response = await anthropic.messages.create({
      model: process.env.APEX_MODEL ?? 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      tools: [RANK_TOOL],
      tool_choice: { type: 'tool', name: 'rank_candidates' },
      messages: [{ role: 'user', content: userPrompt }],
    });
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      return NextResponse.json({ error: 'ai_unavailable' }, { status: 503 });
    }
    throw err;
  }

  // 5. Extrai output
  const toolUse = response.content.find((c) => c.type === 'tool_use');
  if (!toolUse || toolUse.type !== 'tool_use') {
    return NextResponse.json({ error: 'no_tool_response' }, { status: 502 });
  }

  const rankingRaw = (toolUse.input as { ranking?: Array<{ doctor_id: string; score: number; reason: string }> }).ranking ?? [];
  const validIds = new Set(candidatesData.map((c) => c.id));

  const matches: DoctorMatch[] = rankingRaw
    .filter((r) => validIds.has(r.doctor_id))
    .slice(0, 5)
    .map((r, idx) => ({
      doctor_id: r.doctor_id,
      score: Math.max(0, Math.min(100, Math.round(r.score))),
      rank: idx + 1,
      reason: r.reason.slice(0, 500),
    }));

  // 6. Persiste matches
  if (matches.length > 0) {
    await persistMatches(admin, brief.id, matches);
  }

  // 7. Retorna ranking enriquecido com info dos doctors
  const enriched = matches.map((m) => {
    const doctor = candidates.items.find((d) => d.id === m.doctor_id);
    return {
      ...m,
      doctor: doctor ? {
        id: doctor.id,
        name: doctor.profile_name,
        slug: doctor.public_slug,
        photo: doctor.settings_photo_url ?? doctor.profile_avatar_url,
        tagline: doctor.settings_tagline,
        years: doctor.settings_years_experience,
        price_first_cents: doctor.settings_price_primeira_consulta,
        city: doctor.public_city,
      } : null,
    };
  });

  return NextResponse.json({
    brief_id: brief.id,
    ranking: enriched,
    empty: false,
  });
}
