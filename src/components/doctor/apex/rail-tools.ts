import { Activity, CalendarPlus, ChartLine, ClipboardEdit, Dumbbell, FileText, ListChecks, Mail, MessageCircle, RefreshCcw, Send, Target, Utensils, Wallet, type LucideIcon } from "lucide-react";

export type RailTool = {
  id: string;
  icon: LucideIcon;
  label: string;
  body: string;
  /** RGB channels ("R G B" ou "var(--color-primary-rgb)"). Compõe `rgb(${rgb} / α)`. */
  rgb: string;
  requiresPatient: boolean;
};

export const PATIENT_RAIL_TOOLS: RailTool[] = [
  {
    id: "atualizar-anamnese",
    icon: FileText,
    label: "Atualizar anamnese",
    rgb: "100 116 139",
    requiresPatient: true,
    body: "Atualize a anamnese do paciente selecionado com base no que conversamos. Se faltar algum dado importante, me pergunte antes de salvar.",
  },
  {
    id: "criar-plano-nutricional",
    icon: Utensils,
    label: "Criar plano nutricional",
    rgb: "var(--color-primary-rgb)",
    requiresPatient: true,
    body: "Crie um plano nutricional pro paciente selecionado. Use o objetivo registrado e a última composição. Se faltar dado-chave (peso atual, restrições, preferências), me pergunte antes.",
  },
  {
    id: "criar-plano-treino",
    icon: Dumbbell,
    label: "Criar plano de treino",
    rgb: "168 85 247",
    requiresPatient: true,
    body: "Monte um plano de treino A/B/C pro paciente selecionado. Considere nível, objetivo e qualquer limitação anotada. Antes de gerar, me confirma se é hipertrofia, resistência ou recomp.",
  },
  {
    id: "registrar-composicao",
    icon: Activity,
    label: "Registrar composição",
    rgb: "212 245 106",
    requiresPatient: true,
    body: "Registre uma nova composição corporal pro paciente selecionado. Vou colar os dados:\n\n- Peso (kg): \n- Altura (cm): \n- % gordura: \n- Massa muscular (kg): \n- Método: \n- Data: hoje",
  },
];

export const LEAD_RAIL_TOOLS: RailTool[] = [
  {
    id: "qualificar-lead",
    icon: ClipboardEdit,
    label: "Qualificar lead",
    rgb: "100 116 139",
    requiresPatient: true,
    body: "Qualifique o lead selecionado com base no que conversamos. Adicione observação útil pra futuro contato. Mínimo 10 caracteres.",
  },
  {
    id: "agendar-followup",
    icon: CalendarPlus,
    label: "Agendar follow-up",
    rgb: "168 85 247",
    requiresPatient: true,
    body: "Agende um follow-up pro lead selecionado. Considere a última nota e o stage atual. Se faltar dado, me pergunte.",
  },
  {
    id: "draft-whatsapp",
    icon: MessageCircle,
    label: "Draft mensagem WhatsApp",
    rgb: "37 211 102",
    requiresPatient: true,
    body: "Gere uma mensagem WhatsApp curta (≤200 chars) pro lead selecionado. Considere stage, objetivo e notas recentes. Tom acolhedor, sem pressionar.",
  },
  {
    id: "enviar-whatsapp",
    icon: Send,
    label: "Enviar WhatsApp (após draft)",
    rgb: "212 245 106",
    requiresPatient: true,
    body: "Envie o draft de mensagem WhatsApp pro lead. Confirme o telefone e o texto antes de aprovar.",
  },
  {
    id: "listar-leads",
    icon: ListChecks,
    label: "Listar meus leads",
    rgb: "245 158 11",
    requiresPatient: false,
    body: "Liste meus leads pendentes — agrupados por stage. Destaca os mais antigos sem follow-up.",
  },
];

export const FINANCIAL_RAIL_TOOLS: RailTool[] = [
  {
    id: "listar-pagamentos",
    icon: Wallet,
    label: "Listar pagamentos",
    rgb: "212 245 106",
    requiresPatient: false,
    body: "Liste meus pagamentos pendentes e vencidos dos últimos 30 dias. Inclua nome do paciente, valor e quanto tempo desde a cobrança.",
  },
  {
    id: "resumo-receita",
    icon: ChartLine,
    label: "Resumo de receita",
    rgb: "212 245 106",
    requiresPatient: false,
    body: "Faça um resumo da receita do mês atual: pago, pendente, vencido, comparado ao mês anterior. Identifique tendências.",
  },
  {
    id: "draft-cobranca",
    icon: Mail,
    label: "Draft cobrança",
    rgb: "245 158 11",
    requiresPatient: true,
    body: "Drafte uma mensagem de cobrança pro pagamento selecionado. Considere quantos dias atrasado, se já foi cobrado antes, e ajuste o tom.",
  },
  {
    id: "enviar-cobranca",
    icon: Send,
    label: "Enviar cobrança WhatsApp",
    rgb: "168 85 247",
    requiresPatient: true,
    body: "Envie a cobrança preparada via WhatsApp pro paciente. Confirma valor, telefone e texto antes de aprovar.",
  },
  {
    id: "sugerir-refund",
    icon: RefreshCcw,
    label: "Sugerir ação refund",
    rgb: "239 68 68",
    requiresPatient: true,
    body: "Analisa esse pagamento e sugere a melhor ação (refund full, parcial, manter, escalar humano). Considere histórico do paciente, motivo, riscos.",
  },
];

export const AUTOFILL_RAIL_TOOLS: RailTool[] = [
  {
    id: "criar-paciente-intake",
    icon: ClipboardEdit,
    label: "Criar paciente (intake)",
    rgb: "168 85 247",
    requiresPatient: false,
    body: "Vou colar texto bruto (conversa WhatsApp, notas de consulta, formulário). Extrai todos os dados estruturados pra criar paciente novo. Se faltar CPF, me pergunte.",
  },
  {
    id: "intake-rapido",
    icon: Target,
    label: "Intake mínimo",
    rgb: "212 245 106",
    requiresPatient: false,
    body: "Quero criar paciente com o mínimo: nome, CPF, telefone. Te passo logo. Pronto pra extrair e criar?",
  },
  {
    id: "criar-appointment-intake",
    icon: CalendarPlus,
    label: "Agendar via texto",
    rgb: "245 158 11",
    requiresPatient: false,
    body: "Quero agendar uma consulta. Te falo: paciente, data e horário. Você cuida do resto (cobrança PIX + WhatsApp).",
  },
];

export type EntityType = "patient" | "lead" | "cfo" | "autofill" | null;
export type ContextEntityType = "patient" | "lead" | "payment";

export function apexModeToEntityType(mode: 'patient' | 'lead' | 'cfo' | 'autofill'): ContextEntityType | null {
  if (mode === 'cfo') return 'payment';
  if (mode === 'autofill') return null;
  return mode;
}

export function entityTypeToApexMode(et: ContextEntityType): 'patient' | 'lead' | 'cfo' {
  if (et === 'payment') return 'cfo';
  return et;
}

export function getRailToolsForEntity(entityType: EntityType): RailTool[] {
  if (entityType === "lead") return LEAD_RAIL_TOOLS;
  if (entityType === "patient") return PATIENT_RAIL_TOOLS;
  if (entityType === "cfo") return FINANCIAL_RAIL_TOOLS;
  if (entityType === "autofill") return AUTOFILL_RAIL_TOOLS;
  return [];
}
