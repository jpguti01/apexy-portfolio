import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

import { requireRoleApi } from "@/lib/auth/require";
import { createClient } from "@/lib/supabase/server";
import {
  COMMON_LAB_MARKERS,
  buildDemoLabExamDraft,
  coerceLabExamResults,
  parseLabExamText,
  type LabExamDraft,
} from "@/lib/lab-exams/extraction";
import {
  isAnthropicBillingError,
  isBreakerOpen,
  openBreaker,
} from "@/lib/apex/_shared/billing-guard";

export const runtime = "nodejs";
export const maxDuration = 60;

const useGateway = !!process.env.AI_GATEWAY_API_KEY;
const MODEL = useGateway ? "anthropic/claude-sonnet-4-6" : "claude-sonnet-4-6";
const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_FILE_BYTES = 8 * 1024 * 1024;

const JsonBodySchema = z.object({
  patient_id: z.string().uuid(),
  file_url: z.string().max(1200).optional().nullable(),
  raw_text: z.string().max(20000).optional().nullable(),
  demo: z.boolean().optional().default(false),
});

const AiDraftSchema = z.object({
  exam_date: z.string().optional().nullable(),
  lab_name: z.string().optional().nullable(),
  file_url: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  confidence: z.number().min(0).max(1).optional().nullable(),
  warnings: z.array(z.string()).optional().nullable(),
  results: z.array(
    z.object({
      name: z.string(),
      value: z.union([z.string(), z.number()]).optional().nullable(),
      unit: z.string().optional().nullable(),
      ref_range: z.string().optional().nullable(),
      flag: z.enum(["low", "high", "ok"]).optional().nullable(),
    }),
  ).optional().nullable(),
});

type ParsedPayload = z.infer<typeof JsonBodySchema> & {
  file: File | null;
};

function buildAnthropic(): Anthropic | null {
  if (useGateway) {
    return new Anthropic({
      baseURL: process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh",
      apiKey: process.env.AI_GATEWAY_API_KEY,
    });
  }
  if (!process.env.ANTHROPIC_API_KEY) return null;
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "Não autorizado" : "Acesso negado" },
      { status: auth.status },
    );
  }

  const payload = await readPayload(request);
  if (!payload.ok) {
    return NextResponse.json(payload.body, { status: payload.status });
  }

  const parsed = payload.data;
  let draft: LabExamDraft;

  if (parsed.demo) {
    draft = buildDemoLabExamDraft({ fileUrl: parsed.file_url ?? "", patientName: "paciente demo" });
  } else if (parsed.file && ALLOWED_IMAGE_MIME.includes(parsed.file.type as (typeof ALLOWED_IMAGE_MIME)[number])) {
    draft = await analyzeImageOrFallback(parsed.file, parsed.file_url ?? "", parsed.raw_text ?? "");
  } else if (parsed.raw_text?.trim()) {
    draft = parseLabExamText(parsed.raw_text, { fileUrl: parsed.file_url ?? "" });
  } else if (parsed.file_url?.trim()) {
    draft = parseLabExamText(parsed.file_url, { fileUrl: parsed.file_url });
    draft.warnings = [
      "URL registrada. Para extração completa, envie imagem ou cole o texto do PDF.",
      ...draft.warnings,
    ];
  } else {
    return NextResponse.json(
      { error: "missing_exam_source", message: "Envie uma imagem, URL, texto do laudo ou use a demo." },
      { status: 400 },
    );
  }

  await auditExtraction(auth.ctx.profile.id, parsed.patient_id, draft).catch((err) => {
    console.warn("[lab-exams/analyze] audit failed", err);
  });

  return NextResponse.json({ ok: true, draft });
}

async function readPayload(request: Request): Promise<
  | { ok: true; data: ParsedPayload }
  | { ok: false; status: number; body: { error: string; details?: unknown; message?: string } }
> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return { ok: false, status: 400, body: { error: "invalid_form_data" } };
    }

    const file = form.get("file");
    if (file instanceof File) {
      if (file.size > MAX_FILE_BYTES) {
        return {
          ok: false,
          status: 413,
          body: { error: "file_too_large", message: "Use arquivos de até 8MB." },
        };
      }
      if (!ALLOWED_IMAGE_MIME.includes(file.type as (typeof ALLOWED_IMAGE_MIME)[number])) {
        return {
          ok: false,
          status: 415,
          body: { error: "unsupported_format", message: "A análise automática aceita JPG, PNG ou WEBP." },
        };
      }
    }

    const parsed = JsonBodySchema.safeParse({
      patient_id: String(form.get("patient_id") ?? ""),
      file_url: String(form.get("file_url") ?? ""),
      raw_text: String(form.get("raw_text") ?? ""),
      demo: String(form.get("demo") ?? "false") === "true",
    });
    if (!parsed.success) {
      return { ok: false, status: 400, body: { error: "invalid_body", details: parsed.error.issues } };
    }

    return { ok: true, data: { ...parsed.data, file: file instanceof File ? file : null } };
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return { ok: false, status: 400, body: { error: "invalid_json" } };
  }

  const parsed = JsonBodySchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, status: 400, body: { error: "invalid_body", details: parsed.error.issues } };
  }

  return { ok: true, data: { ...parsed.data, file: null } };
}

async function analyzeImageOrFallback(file: File, fileUrl: string, rawText: string): Promise<LabExamDraft> {
  if (rawText.trim()) {
    return parseLabExamText(rawText, { fileUrl });
  }

  const anthropic = buildAnthropic();
  if (!anthropic || isBreakerOpen()) {
    return {
      ...buildDemoLabExamDraft({ fileUrl }),
      warnings: [
        "Modo demo usado porque a credencial de IA não está disponível neste ambiente.",
        "Em produção, a mesma rota usa visão computacional para ler a imagem enviada.",
      ],
    };
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  let response: string;
  try {
    response = await callAnthropic(anthropic, file, bytes);
  } catch (err) {
    return {
      ...buildDemoLabExamDraft({ fileUrl }),
      warnings: [
        err instanceof Error && err.message === "anthropic_billing"
          ? "Modo demo usado porque o provedor de IA pausou por crédito baixo."
          : "Modo demo usado porque a leitura de imagem não respondeu com segurança.",
        "O fluxo permanece testável; em produção, revise credenciais e tente novamente.",
      ],
    };
  }

  const parsed = parseAiDraft(response, fileUrl);

  return {
    ...parsed,
    warnings: [
      "Apex IA extraiu dados da imagem. Valide contra o laudo original antes de salvar.",
      ...parsed.warnings,
    ],
  };
}

async function callAnthropic(anthropic: Anthropic, file: File, bytes: Buffer): Promise<string> {
  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1600,
      temperature: 0.1,
      system: [
        "Você é o extrator de exames laboratoriais da Apexy.",
        "Retorne apenas JSON válido, sem markdown.",
        "Não diagnostique. Extraia dados visíveis e sinalize baixo/alto/ok somente quando o laudo ou referência deixar claro.",
      ].join(" "),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: file.type as "image/jpeg" | "image/png" | "image/webp",
                data: bytes.toString("base64"),
              },
            },
            {
              type: "text",
              text: [
                "Extraia do laudo: data do exame, laboratório, observações do médico/laudo, URL se houver e marcadores.",
                `Use estes nomes canônicos quando bater: ${COMMON_LAB_MARKERS.join(", ")}.`,
                "Formato obrigatório:",
                '{"exam_date":"YYYY-MM-DD ou null","lab_name":"","notes":"","confidence":0.0,"warnings":[],"results":[{"name":"","value":"","unit":"","ref_range":"","flag":"low|high|ok|null"}]}',
              ].join("\n"),
            },
          ],
        },
      ],
    });

    return response.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n");
  } catch (err) {
    if (isAnthropicBillingError(err)) {
      openBreaker();
      throw new Error("anthropic_billing");
    }
    throw err;
  }
}

function parseAiDraft(raw: string, fileUrl: string): LabExamDraft {
  let json: unknown;
  try {
    json = extractJson(raw);
  } catch {
    const fallback = parseLabExamText(raw, { fileUrl });
    return {
      ...fallback,
      source: "heuristic",
      warnings: ["IA retornou texto sem JSON. A Apex aplicou parser heurístico.", ...fallback.warnings],
    };
  }

  const parsed = AiDraftSchema.safeParse(json);
  if (!parsed.success) {
    const fallback = parseLabExamText(raw, { fileUrl });
    return {
      ...fallback,
      source: "heuristic",
      warnings: ["IA retornou formato parcial. A Apex aplicou parser heurístico.", ...fallback.warnings],
    };
  }

  const data = parsed.data;
  return {
    exam_date: data.exam_date ?? new Date().toISOString().slice(0, 10),
    lab_name: data.lab_name ?? "",
    file_url: data.file_url ?? fileUrl,
    notes: data.notes ?? "Importado por Apex IA. Revise o laudo original antes de salvar.",
    results: coerceLabExamResults(data.results ?? []).map((row) => ({ ...row, source: "ocr" })),
    confidence: data.confidence ?? 0.7,
    warnings: data.warnings ?? [],
    source: "ocr",
  };
}

function extractJson(raw: string): unknown {
  const stripped = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf("{");
    const end = stripped.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(stripped.slice(start, end + 1));
    }
    throw new Error("invalid_ai_json");
  }
}

async function auditExtraction(profileId: string, patientId: string, draft: LabExamDraft): Promise<void> {
  const supabase = await createClient();
  await supabase.from("apex_audit").insert({
    profile_id: profileId,
    scope: "lab_exams",
    tool_name: "lab_exam_extract",
    tool_input: {
      patient_id: patientId,
      source: draft.source,
      markers: draft.results.length,
      confidence: draft.confidence,
      warnings: draft.warnings.length,
    },
    success: true,
  });
}
