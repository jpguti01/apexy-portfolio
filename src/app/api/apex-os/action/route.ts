import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRoleApi } from "@/lib/auth/require";

const ModuleSchema = z.enum(["vision", "squad", "whisper", "genome"]);

const ActionSchema = z.enum([
  "vision_approve",
  "vision_refine",
  "vision_refoto",
  "squad_start_live",
  "squad_send_invites",
  "squad_sync_rank",
  "whisper_prime",
  "whisper_test_line",
  "whisper_push_checkin",
  "genome_import_exam",
  "genome_generate_protocol",
  "genome_schedule_retest",
]);

const BodySchema = z.object({
  module: ModuleSchema,
  action: ActionSchema,
  patientName: z.string().trim().min(1).max(120).optional(),
  context: z.string().trim().max(240).optional(),
});

type ApexOsModule = z.infer<typeof ModuleSchema>;
type ApexOsAction = z.infer<typeof ActionSchema>;

const ACTION_MODULE: Record<ApexOsAction, ApexOsModule> = {
  vision_approve: "vision",
  vision_refine: "vision",
  vision_refoto: "vision",
  squad_start_live: "squad",
  squad_send_invites: "squad",
  squad_sync_rank: "squad",
  whisper_prime: "whisper",
  whisper_test_line: "whisper",
  whisper_push_checkin: "whisper",
  genome_import_exam: "genome",
  genome_generate_protocol: "genome",
  genome_schedule_retest: "genome",
};

const ACTION_COPY: Record<
  ApexOsAction,
  { title: string; message: string; next: string; severity: "success" | "review" | "automation" }
> = {
  vision_approve: {
    title: "Scan aprovado",
    message: "A refeicao foi validada e ficou pronta para entrar no diario alimentar com revisao profissional.",
    next: "Enviar devolutiva curta ao paciente e acompanhar aderencia da proxima refeicao.",
    severity: "success",
  },
  vision_refine: {
    title: "Macros recalculados",
    message: "O Apex Vision abriu uma revisao guiada para ajustar porcao, alimento equivalente e confianca.",
    next: "Comparar substitutos e aprovar somente depois de conferir porcao.",
    severity: "review",
  },
  vision_refoto: {
    title: "Refoto solicitada",
    message: "Foi preparada uma mensagem pedindo nova foto com luz melhor e angulo superior.",
    next: "Paciente recebe orientacao objetiva para melhorar a leitura do prato.",
    severity: "automation",
  },
  squad_start_live: {
    title: "Sala Squad pronta",
    message: "A sessao ao vivo foi armada com ranking, aquecimento e metas por frequencia cardiaca.",
    next: "Abrir sala, confirmar presenca e iniciar cronometro da turma.",
    severity: "success",
  },
  squad_send_invites: {
    title: "Convites personalizados",
    message: "Apex preparou convites por objetivo, disponibilidade e nivel de cada paciente.",
    next: "Revisar lote e disparar pelo canal preferido.",
    severity: "automation",
  },
  squad_sync_rank: {
    title: "Ranking sincronizado",
    message: "Pontuacao, streaks e bonus de participacao foram recalculados para o squad.",
    next: "Publicar placar e destacar quem esta em recuperacao.",
    severity: "success",
  },
  whisper_prime: {
    title: "Whisper armado",
    message: "A proxima sessao recebeu falas de aquecimento, descanso e tecnica com tom selecionado.",
    next: "Paciente ouve no treino e o historico fica auditavel.",
    severity: "success",
  },
  whisper_test_line: {
    title: "Fala de teste gerada",
    message: "Uma fala curta foi criada para validar idioma, tom e timing antes do treino real.",
    next: "Ajustar persona se o tom estiver agressivo ou informal demais.",
    severity: "review",
  },
  whisper_push_checkin: {
    title: "Check-in por voz pronto",
    message: "Apex montou um roteiro hands-free para coletar energia, dor, sono e percepcao de esforco.",
    next: "Enviar ao paciente antes do proximo treino.",
    severity: "automation",
  },
  genome_import_exam: {
    title: "Exame preparado",
    message: "O cofre criou uma ficha de marcadores para upload e extracao assistida dos principais valores.",
    next: "Validar unidade, data do exame e origem antes de usar na conduta.",
    severity: "review",
  },
  genome_generate_protocol: {
    title: "Conduta revisavel criada",
    message: "O Apex Genome cruzou marcadores, sintomas e objetivo para sugerir prioridades nutricionais.",
    next: "Revisao humana obrigatoria antes de comunicar qualquer orientacao.",
    severity: "success",
  },
  genome_schedule_retest: {
    title: "Reexame agendado",
    message: "Foi criado um lembrete de acompanhamento para comparar marcadores em 45 dias.",
    next: "Confirmar data com paciente e anexar pedido medico quando existir.",
    severity: "automation",
  },
};

function idFor(module: string) {
  return `${module}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function POST(req: Request): Promise<NextResponse> {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) {
    return NextResponse.json({ error: "unauthorized" }, { status: auth.status });
  }

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch (err) {
    return NextResponse.json(
      { error: "invalid_body", detail: err instanceof Error ? err.message : String(err) },
      { status: 400 },
    );
  }

  if (ACTION_MODULE[body.action] !== body.module) {
    return NextResponse.json(
      { error: "action_module_mismatch", expectedModule: ACTION_MODULE[body.action] },
      { status: 400 },
    );
  }

  const copy = ACTION_COPY[body.action];
  const patient = body.patientName ?? "Paciente selecionado";

  return NextResponse.json({
    ok: true,
    event: {
      id: idFor(body.module),
      module: body.module,
      action: body.action,
      patientName: patient,
      title: copy.title,
      message: copy.message,
      next: copy.next,
      severity: copy.severity,
      createdAt: new Date().toISOString(),
      reviewer: auth.ctx.profile.name,
      context: body.context ?? null,
    },
  });
}
