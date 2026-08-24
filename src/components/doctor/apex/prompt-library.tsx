"use client";

import {
  Activity, BellRing, Brain, Calendar, CalendarPlus, ChartColumn, ClipboardEdit, Droplet,
  Dumbbell, FileText, FileSearch, Flame, FlaskConical, HeartHandshake, HeartPulse, Hourglass, Mail,
  MessageCircle, Microscope, Moon, Pill, Salad, Scale, Search,
  Snowflake, Sparkles, Stethoscope, Syringe, Target, TestTube, TrendingDown,
  TriangleAlert, Utensils, Waves, Wheat, CalendarClock, ChartBar, CreditCard, Cherry,
  type LucideIcon,
} from "lucide-react";
import { useLocale } from "next-intl";
import { ApexyIconBadge, apexyIconToneFromRgb } from "@/components/brand/apexy-icon-badge";

export type Prompt = {
  id: string;
  icon: LucideIcon;
  label: string;
  body: string;
  /** RGB channels ("R G B" ou "var(--color-primary-rgb)"). Compõe `rgb(${rgb} / α)`. */
  rgb: string;
  /** Renomeado de `requiresPatient` pra refletir generalização (Patient OR Lead). */
  requiresEntity?: boolean;
};

export const PATIENT_PROMPTS: Prompt[] = [
  // Grupo de prompts
  { id: "necessidade-energetica", icon: FlaskConical, label: "Calcular necessidade energética", rgb: "var(--color-primary-rgb)", requiresEntity: true,
    body: "Calcule a necessidade energética do paciente selecionado: use Mifflin-St Jeor (ou Katch-McArdle se houver %gordura confiável), aplique fator de atividade adequado e ajuste pro objetivo. Cite a fórmula no resultado e proponha split de macros (proteína em g/kg, gordura em % das kcal, carbo no restante) com base nas referências ISSN 2017 e IOM AMDR 2005." },
  { id: "plano-cutting-cientifico", icon: Utensils, label: "Cutting com preservação de massa magra", rgb: "var(--color-primary-rgb)", requiresEntity: true,
    body: "Antes de qualquer prescrição, consulte os protocolos `deficit-calorico-preservacao` e `macronutrientes-distribuicao`. Em seguida calcule a necessidade energética e gere um plano nutricional hipocalórico (déficit moderado) dividido em 5 refeições, proteína em 2,0 g/kg, alimentos brasileiros comuns. Cite as fontes." },
  { id: "plano-bulking", icon: TrendingDown, label: "Bulking lean - ganho de massa", rgb: "168 85 247", requiresEntity: true,
    body: "Consulte o protocolo `hipertrofia-bulking`. Calcule GET via `calcular_necessidades_nutricionais` e prescreva surplus apropriado ao nível de treino do paciente. Plano nutricional 4-5 refeições, proteína 1.8 g/kg, carbo periodizado ao redor do treino. Justifique o surplus escolhido." },
  { id: "macros-customizados", icon: Salad, label: "Distribuição de macros AMDR", rgb: "212 245 106", requiresEntity: true,
    body: "Consulte `macronutrientes-distribuicao`. Para o objetivo e nível de atividade desse paciente, proponha distribuição de macronutrientes dentro das faixas AMDR/IOM, justificando: proteína em g/kg específica, gordura em %, carbo no restante. Mencione mínimo de fibra e EPA+DHA recomendados." },
  // Grupo de prompts
  { id: "treino-volume-hipertrofia", icon: Dumbbell, label: "Treino hipertrofia (volume Schoenfeld)", rgb: "168 85 247", requiresEntity: true,
    body: "Consulte `volume-treino-hipertrofia`. Monte um treino A/B/C ou ABCD pro paciente baseado em frequência semanal viável (peça info se não souber). Distribua 10-20 séries efetivas por grupo muscular/semana conforme nível. Inclua RIR-alvo e tempo de descanso por exercício. Cite Schoenfeld 2017." },
  { id: "recomp-corporal", icon: HeartPulse, label: "Recomposição corporal", rgb: "212 245 106", requiresEntity: true,
    body: "Monte estratégia de recomposição corporal pro paciente: plano nutricional em manutenção a déficit leve com proteína 2,0 g/kg, treino full-body resistido 3x/semana com progressão de carga. Embase com `hipertrofia-bulking` e `deficit-calorico-preservacao`. Mais indicado pra iniciantes e retorno-treinados; menos eficiente em avançados." },
  { id: "rtp-pos-lesao", icon: Stethoscope, label: "Retorno ao treino pós-lesão", rgb: "239 68 68", requiresEntity: true,
    body: "Consulte `volta-treino-pos-lesao`. Vou descrever o tipo de lesão (grau, segmento, tempo). Monte plano gradual de retorno respeitando critérios objetivos (dor 0-2/10, força 90% contralateral, regra dos 10% de progressão semanal).\n\n[descreva a lesão aqui]" },
  // Grupo de prompts
  { id: "low-fodmap-fase-1", icon: Wheat, label: "Low-FODMAP - fase 1 (eliminação)", rgb: "249 115 22", requiresEntity: true,
    body: "Consulte `dieta-low-fodmap`. Gere orientações da fase 1 (eliminação 2-6 semanas) pro paciente: lista de alimentos a evitar agrupados por categoria FODMAP, alimentos liberados em porções controladas, exemplos de 3 dias de refeições brasileiras. Cite Monash e ASBRAN. Inclua o disclaimer de fase temporária." },
  { id: "dash-hipertensao", icon: HeartPulse, label: "Plano DASH - hipertensão", rgb: "239 68 68", requiresEntity: true,
    body: "Consulte `dieta-dash-hipertensao`. Para esse paciente hipertenso, monte plano alimentar seguindo padrão DASH com 2300 mg Na/dia (ou 1500 se indicação adicional). Inclua porções diárias por grupo, alimentos a priorizar/evitar, expectativa de queda de PA citando Appel 1997 e SBC 2020." },
  { id: "dm2-conduta", icon: Syringe, label: "DM2 - manejo nutricional", rgb: "236 72 153", requiresEntity: true,
    body: "Consulte `diabetes-tipo-2-nutricao`. Monte plano alimentar pro paciente DM2 considerando: HbA1c, medicação atual, IMC. Use padrão Mediterrâneo ou low-carb conforme perfil. Distribuição 3 refeições + 1-2 lanches, fibra >=30 g/dia. Cite ADA 2024 e SBD." },
  { id: "dislipidemia-conduta", icon: Droplet, label: "Dislipidemia - conduta", rgb: "245 158 11", requiresEntity: true,
    body: "Consulte `dislipidemia`. Vou colar perfil lipídico do paciente. Classifique cada marcador conforme metas SBC 2017, identifique padrão dominante (LDL alto / TG alto / HDL baixo) e proponha conduta nutricional priorizada com expectativa de resposta percentual.\n\n[cole o lipidograma aqui]" },
  { id: "sarcopenia-idoso", icon: Activity, label: "Sarcopenia - manejo no idoso", rgb: "100 116 139", requiresEntity: true,
    body: "Consulte `sarcopenia-idoso`. Para esse paciente idoso, aplique critérios EWGSOP2 (SARC-F, handgrip, sit-to-stand). Proponha plano com proteína 1,2-1,5 g/kg distribuída em 4-5 refeições com >25 g por refeição, vitamina D e ômega-3, e treino resistido 2-3x/semana." },
  { id: "anemia-ferropriva", icon: TestTube, label: "Anemia ferropriva - protocolo", rgb: "239 68 68", requiresEntity: true,
    body: "Consulte `anemia-ferropriva`. Vou colar hemograma + ferritina + transferrina. Classifique deficiência, calcule reposição (sulfato ferroso 100-200 mg ferro elementar/dia em jejum com vit C) e oriente fontes alimentares com biodisponibilidade, mais inibidores a afastar das refeições.\n\n[cole os exames aqui]" },
  { id: "hipotireoidismo", icon: Brain, label: "Hipotireoidismo - manejo", rgb: "168 85 247", requiresEntity: true,
    body: "Consulte `hipotireoidismo-nutricao`. Esse paciente está em uso de levotiroxina (LT4) - oriente timing (jejum, afastar 60 min do café e 4 h de cálcio/ferro/soja), garanta cofatores (selênio, zinco, ferro, vitamina D), e desmistifique restrições desnecessárias (glúten universal, bocígenos cozidos)." },
  { id: "sop-conduta", icon: Cherry, label: "SOP - conduta integrada", rgb: "236 72 153", requiresEntity: true,
    body: "Consulte `sop-sindrome-ovarios-policisticos`. Aplique critérios Rotterdam, classifique fenótipo, e monte plano com perda de 5-10% do peso (pilar 1), padrão Mediterrâneo ou baixo IG, treino resistido 2x/sem + aeróbico 150 min/sem, e suplementação com inositol 4 g/dia + vitamina D conforme nível sérico." },
  { id: "gestacao-cuidados", icon: HeartHandshake, label: "Gestação - orientação nutricional", rgb: "245 158 11", requiresEntity: true,
    body: "Consulte `gestacao-nutricao`. Para essa paciente gestante (informe trimestre), oriente ganho de peso conforme IMC pré-gestacional (IOM 2009), kcal adicionais por trimestre, proteína 1,1 g/kg, suplementação essencial (ácido fólico, ferro, iodo, vit D, DHA) e alimentos a evitar (mercúrio, listeriose, toxoplasmose)." },
  // Grupo de prompts
  { id: "stack-suplementacao", icon: Pill, label: "Stack de suplementação mínima-efetiva", rgb: "236 72 153", requiresEntity: true,
    body: "Consulte os protocolos `creatina`, `whey-protein`, `vitamina-d`, `omega-3` e `cafeina-ergogenicos`. Com base na anamnese e objetivo do paciente, sugira stack mínima-efetiva (3-5 itens) com dose, timing, forma recomendada e contraindicações. Sem fórmulas mágicas - apenas suplementos com evidência ISSN/EFSA." },
  { id: "creatina-protocolo", icon: FlaskConical, label: "Creatina - protocolo individualizado", rgb: "212 245 106", requiresEntity: true,
    body: "Consulte `creatina`. Esse paciente é candidato à suplementação de creatina? Defina dose (3-5 g/dia padrão ou carregamento 20 g/d x 5-7 dias), forma (monohidratada), timing irrelevante, e endereçe os mitos comuns (lesão renal, queda de cabelo, retenção de água). Cite Kreider 2017." },
  { id: "vitd-conduta", icon: Sparkles, label: "Vitamina D - interpretar e suplementar", rgb: "245 158 11", requiresEntity: true,
    body: "Vou colar valor de 25(OH)D do paciente. Consulte `vitamina-d`. Classifique status segundo Endocrine Society + SBEM, proponha dose de ataque e manutenção, e oriente cofatores (magnésio, K2). Sinalize se obesidade exigir dose maior.\n\n[valor 25(OH)D: ]" },
  // Grupo de prompts
  { id: "screening-tca", icon: Brain, label: "Screening TCA (SCOFF + DSM-5)", rgb: "239 68 68", requiresEntity: true,
    body: "Consulte `screening-tca-dsm5`. Vou descrever comportamentos alimentares observados nesse paciente. Aplique SCOFF (5 perguntas), avalie sinais de alerta (IMC, eletrólitos, bradicardia) e oriente conduta (encaminhamento psiquiatria/CAPS, não prescrever dieta restritiva).\n\n[descreva os comportamentos]" },
  { id: "sono-recovery", icon: Moon, label: "Sono e recuperação", rgb: "100 116 139", requiresEntity: true,
    body: "O paciente relata sono ruim ou treino estagnado. Oriente higiene do sono baseada em evidência (horários consistentes, exposição à luz pela manhã, ambiente escuro/frio, evitar cafeína >8 h antes de dormir) e relacione com performance e perda de massa magra em déficit." },
  // Grupo de prompts
  { id: "peri-treino", icon: Waves, label: "Estratégia peri-treino", rgb: "212 245 106", requiresEntity: true,
    body: "Consulte `nutricao-peri-treino`. Monte estratégia pré/durante/pós-treino pro paciente conforme modalidade e duração. Inclua hidratação (ACSM 2007), eletrólitos se >60 min, carbo em g/h se prolongado, e janela proteica pós com 0,25-0,4 g/kg." },
  { id: "hidratacao-protocolo", icon: Droplet, label: "Hidratação individualizada", rgb: "212 245 106", requiresEntity: true,
    body: "Consulte `hidratacao`. Calcule necessidade hídrica do paciente (30-35 mL/kg basal + ajuste por sudorese estimada se atleta), proponha distribuição ao longo do dia e durante treino, sinalize sinais de desidratação (cor da urina, perda de peso aguda)." },
  // Grupo de prompts
  { id: "interpretar-exame-completo", icon: Microscope, label: "Interpretar painel laboratorial", rgb: "245 158 11", requiresEntity: true,
    body: "Consulte `interpretacao-exames-rotina`. Vou colar resultados laboratoriais do paciente (glicemia, lipidograma, hemograma, função hepática/renal, vit D, B12, ferritina, TSH). Interprete padrão dominante, sinalize alterações relevantes, proponha condutas nutricionais e indique quando encaminhar ao médico.\n\n[cole os exames aqui]" },
  { id: "consultar-evidencia", icon: FileSearch, label: "Consultar diretriz por tema", rgb: "var(--color-primary-rgb)", requiresEntity: false,
    body: "Quero saber a recomendação atual sobre [TEMA]. Use `consultar_diretriz` com slug='_list' pra ver todos os protocolos disponíveis na biblioteca interna, então recupere o(s) protocolo(s) relevante(s) e me responda com as fontes citadas no formato (Autor, ano)." },
  // Grupo de prompts
  { id: "delta-pos-consulta", icon: ClipboardEdit, label: "Extrair delta pós-consulta", rgb: "168 85 247", requiresEntity: true,
    body: "Vou colar minhas notas brutas da consulta de hoje. Detecte TODAS as mudanças cross-tabela (peso/composição -> registrar; alergia/medicamento/queixa -> atualizar anamnese; novo plano -> criar plano). Resuma o delta ANTES de propor tools. Encadeie aprovação individual.\n\n[cole as notas aqui]" },
  { id: "delta-transcript-audio", icon: HeartPulse, label: "Transcript de áudio (consulta)", rgb: "212 245 106", requiresEntity: true,
    body: "Vou colar uma transcrição de áudio (Whisper, Otter). Extraia dados estruturados, identifique deltas mensuráveis, e atualize a ficha em batch (uma tool por vez, com aprovação). Se o transcript não tiver dado novo mensurável, apenas resuma a conversa.\n\n[cole a transcrição aqui]" },
  { id: "anamnese-estruturada", icon: FileText, label: "Estruturar anamnese de notas brutas", rgb: "100 116 139", requiresEntity: true,
    body: "Vou colar minhas notas brutas da primeira consulta. Organize em anamnese estruturada (queixa principal, histórico pessoal/familiar, medicamentos/suplementos, alergias, preferências alimentares, hidratação, função intestinal/urinária, ciclo menstrual se aplicável, atividade física, sono, tabagismo, álcool, observações).\n\n[cole as notas aqui]" },
  { id: "registrar-composicao", icon: Scale, label: "Registrar composição corporal", rgb: "212 245 106", requiresEntity: true,
    body: "Registre a composição corporal do paciente. Valores:\n\n- Peso (kg): \n- Altura (cm): \n- %Gordura: \n- Massa muscular (kg): \n- Gordura visceral: \n- Cintura/quadril/peito/coxa/braço (cm): \n- Método (bioimpedância/DEXA/dobras): \n- Data: hoje" },
];

export const LEAD_PROMPTS: Prompt[] = [
  { id: "primeira-abordagem", icon: HeartHandshake, label: "Primeira abordagem", rgb: "37 211 102", requiresEntity: true,
    body: "Drafte uma mensagem WhatsApp acolhedora pro lead selecionado - primeira abordagem, sem pressionar. Use o nome e objetivo registrado." },
  { id: "reativar-frio", icon: Snowflake, label: "Reativar lead frio", rgb: "212 245 106", requiresEntity: true,
    body: "Esse lead está parado há mais de 14 dias. Olha a última nota e propõe uma abordagem pra reaquecê-lo. Seja sutil." },
  { id: "follow-cobranca", icon: CreditCard, label: "Follow-up de cobrança", rgb: "245 158 11", requiresEntity: true,
    body: "O lead está em aguardando_pagamento. Drafte mensagem perguntando se ficou alguma dúvida sobre o pagamento - sem soar cobrança grosseira." },
  { id: "qualificar-3p", icon: Target, label: "3 perguntas pra qualificar", rgb: "168 85 247", requiresEntity: true,
    body: "Gere 3 perguntas-chave pra entender objetivo + restrição (alergias/limitações) + prazo do lead. Pra eu mandar via WhatsApp." },
  { id: "resumo-funil", icon: ChartBar, label: "Resumo do funil hoje", rgb: "212 245 106", requiresEntity: false,
    body: "Liste todos meus leads agrupados por stage. Quantos em cada um, há quanto tempo. Identifique gargalos (stages onde leads ficam parados)." },
  { id: "followups-7d", icon: CalendarClock, label: "Followups dos próximos 7 dias", rgb: "100 116 139", requiresEntity: false,
    body: "Liste meus follow-ups pendentes nos próximos 7 dias, ordenados por urgência. Inclui o nome do lead e a última nota." },
  { id: "esquecidos", icon: Hourglass, label: "Leads esquecidos", rgb: "236 72 153", requiresEntity: false,
    body: "Liste leads sem contato registrado há mais de 7 dias (lead_notes vazia ou antiga). Esses são potenciais perdas - proponha próxima ação pra cada." },
  { id: "quentes", icon: Flame, label: "Quentes prontos pra fechar", rgb: "239 68 68", requiresEntity: false,
    body: "Liste meus top 5 leads mais qualificados (3+ notas registradas). Pra cada, sugere a próxima ação concreta - agendar consulta, enviar resumo, etc." },
];

export const FINANCIAL_PROMPTS: Prompt[] = [
  { id: "cobrar-novo", icon: Mail, label: "Cobrar de novo", rgb: "245 158 11", requiresEntity: true,
    body: "Drafte uma nova cobrança pro pagamento selecionado (overdue). Tom firme mas educado, inclui o link AbacatePay." },
  { id: "lembrete-vencimento", icon: BellRing, label: "Lembrete de vencimento", rgb: "37 211 102", requiresEntity: true,
    body: "Drafte um lembrete amigável pro pagamento selecionado, que está perto do vencimento. Sem soar cobrança grosseira." },
  { id: "sugerir-parcelamento", icon: CreditCard, label: "Sugerir parcelamento", rgb: "168 85 247", requiresEntity: true,
    body: "Drafte proposta de parcelamento pro pagamento selecionado. Útil pra valor alto ou cliente resistente." },
  { id: "diagnosticar-atraso", icon: Search, label: "Diagnosticar atraso", rgb: "236 72 153", requiresEntity: true,
    body: "Analisa o pagamento selecionado: por que está atrasado? Cliente recorrente que falhou? Primeira vez? Que abordagem propor?" },
  { id: "resumo-mes", icon: ChartColumn, label: "Resumo do mês", rgb: "212 245 106", requiresEntity: false,
    body: "Faça um resumo financeiro do mês: receita paga, pendente, vencida, growth vs mês anterior. Destaque o que importa." },
  { id: "proximos-vencimentos", icon: Calendar, label: "Próximos vencimentos", rgb: "100 116 139", requiresEntity: false,
    body: "Liste pagamentos pending que vencem nos próximos 7 dias, ordenados por urgência. Inclui nome do paciente e valor." },
  { id: "maiores-devedores", icon: TriangleAlert, label: "Maiores devedores", rgb: "239 68 68", requiresEntity: false,
    body: "Liste pacientes com mais pagamentos overdue acumulados. Quem está dando mais trabalho? Sugere abordagem." },
  { id: "pacientes-risco", icon: TrendingDown, label: "Pacientes em risco", rgb: "245 158 11", requiresEntity: false,
    body: "Identifica pacientes que pagaram inicial mas atrasaram renovação - sinal de churn. Sugere recontato antes de perder." },
];

export const AUTOFILL_PROMPTS: Prompt[] = [
  { id: "intake-whatsapp", icon: MessageCircle, label: "Intake via WhatsApp", rgb: "37 211 102", requiresEntity: false,
    body: "Vou colar uma conversa WhatsApp com um lead/paciente novo. Extrai todos os dados pra criar paciente: nome, CPF, telefone, idade, objetivo, altura, peso, restrições. Se faltar CPF, me pergunte.\n\n[cole a conversa aqui]" },
  { id: "intake-notas", icon: FileText, label: "Intake via notas brutas", rgb: "100 116 139", requiresEntity: false,
    body: "Vou colar minhas notas da primeira consulta com paciente novo. Extrai dados estruturados pra cadastro completo + anamnese inicial.\n\n[cole as notas aqui]" },
  { id: "intake-formulario", icon: ClipboardEdit, label: "Intake via formulário externo", rgb: "168 85 247", requiresEntity: false,
    body: "Vou colar um formulário preenchido pelo paciente (Google Forms, Typeform, email). Extrai e estrutura pra criar paciente no sistema.\n\n[cole o formulário aqui]" },
  { id: "intake-audio-transcricao", icon: HeartHandshake, label: "Intake via transcrição de áudio", rgb: "245 158 11", requiresEntity: false,
    body: "Vou colar uma transcrição de áudio onde o paciente se apresentou (via Whisper, Otter, etc). Extrai dados pra cadastro.\n\n[cole a transcrição aqui]" },
  { id: "intake-rapido-prompt", icon: Target, label: "Intake mínimo (3 campos)", rgb: "212 245 106", requiresEntity: false,
    body: "Quero cadastrar um paciente com o mínimo (nome, CPF, telefone). Vou te passar logo os 3 valores. Depois geramos o convite. Pronto?" },
  { id: "intake-com-anamnese", icon: Search, label: "Intake completo + anamnese", rgb: "236 72 153", requiresEntity: false,
    body: "Vou colar texto longo (consulta inicial completa). Extrai paciente + anamnese rica em paralelo (queixa principal, histórico, hábitos, alergias, medicamentos)." },
  { id: "intake-appointment-rapido", icon: CalendarPlus, label: "Agendar consulta", rgb: "245 158 11", requiresEntity: false,
    body: "Marcar consulta segunda às 14h pra <Paciente>. Detecta o tipo automaticamente (retorno se houver consulta confirmada antes; senão primeira)." },
  { id: "intake-appointment-com-contexto", icon: ClipboardEdit, label: "Agendar com observação", rgb: "212 245 106", requiresEntity: false,
    body: "Marcar retorno pra <Paciente> quinta 9h, valor R$200, anota: 'revisar plano nutricional pós-cirurgia'." },
];

type PromptLocale = "pt-BR" | "en" | "es" | "fr" | "de" | "zh-CN";
type PromptLabelRow = readonly [en: string, es: string, fr: string, de: string, zh: string];

const PROMPT_LABELS: Record<string, PromptLabelRow> = {
  "necessidade-energetica": ["Calculate energy needs", "Calcular necesidades energéticas", "Calculer les besoins énergétiques", "Energiebedarf berechnen", "计算能量需求"],
  "plano-cutting-cientifico": ["Cutting while preserving lean mass", "Definición preservando la masa magra", "Sèche avec préservation de la masse maigre", "Definitionsphase mit Muskelerhalt", "保留瘦体重的减脂"],
  "plano-bulking": ["Lean bulking — muscle gain", "Volumen limpio — ganancia muscular", "Prise de masse sèche", "Lean Bulk — Muskelaufbau", "精益增肌"],
  "macros-customizados": ["AMDR macro distribution", "Distribución de macros AMDR", "Répartition des macros AMDR", "AMDR-Makroverteilung", "AMDR 宏量营养素分配"],
  "treino-volume-hipertrofia": ["Hypertrophy training (Schoenfeld volume)", "Entrenamiento de hipertrofia (volumen Schoenfeld)", "Entraînement hypertrophie (volume Schoenfeld)", "Hypertrophietraining (Schoenfeld-Volumen)", "增肌训练（Schoenfeld 训练量）"],
  "recomp-corporal": ["Body recomposition", "Recomposición corporal", "Recomposition corporelle", "Körperrekomposition", "身体重塑"],
  "rtp-pos-lesao": ["Return to training after injury", "Vuelta al entrenamiento tras una lesión", "Reprise après blessure", "Trainingsrückkehr nach Verletzung", "伤后恢复训练"],
  "low-fodmap-fase-1": ["Low-FODMAP — phase 1", "Low-FODMAP — fase 1", "Low-FODMAP — phase 1", "Low-FODMAP — Phase 1", "低 FODMAP — 第一阶段"],
  "dash-hipertensao": ["DASH plan — hypertension", "Plan DASH — hipertensión", "Régime DASH — hypertension", "DASH-Plan — Bluthochdruck", "DASH 计划 — 高血压"],
  "dm2-conduta": ["Type 2 diabetes — nutrition care", "Diabetes tipo 2 — manejo nutricional", "Diabète de type 2 — prise en charge", "Typ-2-Diabetes — Ernährung", "2 型糖尿病 — 营养管理"],
  "dislipidemia-conduta": ["Dyslipidemia — care plan", "Dislipidemia — conducta", "Dyslipidémie — prise en charge", "Dyslipidämie — Vorgehen", "血脂异常 — 管理方案"],
  "sarcopenia-idoso": ["Sarcopenia — older adult care", "Sarcopenia — manejo en mayores", "Sarcopénie — prise en charge", "Sarkopenie — Versorgung im Alter", "肌少症 — 老年管理"],
  "anemia-ferropriva": ["Iron-deficiency anemia — protocol", "Anemia ferropénica — protocolo", "Anémie ferriprive — protocole", "Eisenmangelanämie — Protokoll", "缺铁性贫血 — 方案"],
  hipotireoidismo: ["Hypothyroidism — nutrition care", "Hipotiroidismo — manejo", "Hypothyroïdie — prise en charge", "Hypothyreose — Ernährung", "甲状腺功能减退 — 营养管理"],
  "sop-conduta": ["PCOS — integrated care", "SOP — manejo integrado", "SOPK — prise en charge intégrée", "PCOS — integrierte Betreuung", "多囊卵巢综合征 — 综合管理"],
  "gestacao-cuidados": ["Pregnancy — nutrition guidance", "Embarazo — orientación nutricional", "Grossesse — conseils nutritionnels", "Schwangerschaft — Ernährungsberatung", "孕期 — 营养指导"],
  "stack-suplementacao": ["Minimum effective supplement stack", "Suplementación mínima efectiva", "Supplémentation minimale efficace", "Minimal wirksamer Supplement-Stack", "最小有效补剂组合"],
  "creatina-protocolo": ["Creatine — individualized protocol", "Creatina — protocolo individualizado", "Créatine — protocole personnalisé", "Kreatin — individuelles Protokoll", "肌酸 — 个体化方案"],
  "vitd-conduta": ["Vitamin D — interpret and supplement", "Vitamina D — interpretar y suplementar", "Vitamine D — interpréter et supplémenter", "Vitamin D — Befund und Supplementierung", "维生素 D — 解读与补充"],
  "screening-tca": ["Eating disorder screening (SCOFF + DSM-5)", "Cribado de TCA (SCOFF + DSM-5)", "Dépistage TCA (SCOFF + DSM-5)", "Essstörungs-Screening (SCOFF + DSM-5)", "进食障碍筛查（SCOFF + DSM-5）"],
  "sono-recovery": ["Sleep and recovery", "Sueño y recuperación", "Sommeil et récupération", "Schlaf und Regeneration", "睡眠与恢复"],
  "peri-treino": ["Peri-workout strategy", "Estrategia peri-entrenamiento", "Stratégie péri-entraînement", "Peri-Workout-Strategie", "训练前后营养策略"],
  "hidratacao-protocolo": ["Individualized hydration", "Hidratación individualizada", "Hydratation personnalisée", "Individuelle Flüssigkeitszufuhr", "个体化补水"],
  "interpretar-exame-completo": ["Interpret laboratory panel", "Interpretar panel de laboratorio", "Interpréter le bilan biologique", "Laborwerte interpretieren", "解读实验室检查"],
  "consultar-evidencia": ["Consult a guideline by topic", "Consultar guía por tema", "Consulter une recommandation par thème", "Leitlinie nach Thema aufrufen", "按主题查询指南"],
  "delta-pos-consulta": ["Extract post-appointment changes", "Extraer cambios posconsulta", "Extraire les changements post-consultation", "Änderungen nach dem Termin erfassen", "提取咨询后的变更"],
  "delta-transcript-audio": ["Audio transcript — appointment", "Transcripción de audio — consulta", "Transcription audio — consultation", "Audiotranskript — Termin", "咨询录音转写"],
  "anamnese-estruturada": ["Structure intake notes", "Estructurar anamnesis desde notas", "Structurer l'anamnèse à partir de notes", "Anamnese aus Notizen strukturieren", "将原始笔记整理为病史"],
  "registrar-composicao": ["Record body composition", "Registrar composición corporal", "Enregistrer la composition corporelle", "Körperzusammensetzung erfassen", "记录身体成分"],
  "primeira-abordagem": ["First outreach", "Primer contacto", "Premier contact", "Erste Kontaktaufnahme", "首次沟通"],
  "reativar-frio": ["Reactivate a cold lead", "Reactivar lead frío", "Relancer un prospect froid", "Kalten Lead reaktivieren", "重新激活冷线索"],
  "follow-cobranca": ["Payment follow-up", "Seguimiento de pago", "Relance de paiement", "Zahlung nachfassen", "付款跟进"],
  "qualificar-3p": ["3 qualification questions", "3 preguntas de calificación", "3 questions de qualification", "3 Qualifizierungsfragen", "3 个资格评估问题"],
  "resumo-funil": ["Today's funnel summary", "Resumen del embudo de hoy", "Résumé du tunnel aujourd'hui", "Heutige Funnel-Übersicht", "今日漏斗概览"],
  "followups-7d": ["Follow-ups for the next 7 days", "Seguimientos de los próximos 7 días", "Relances des 7 prochains jours", "Follow-ups der nächsten 7 Tage", "未来 7 天跟进"],
  esquecidos: ["Forgotten leads", "Leads olvidados", "Prospects oubliés", "Vergessene Leads", "被遗忘的线索"],
  quentes: ["Hot leads ready to close", "Leads calientes listos para cerrar", "Prospects chauds prêts à conclure", "Abschlussbereite heiße Leads", "可成交的高意向线索"],
  "cobrar-novo": ["Send another payment request", "Volver a solicitar el pago", "Relancer le paiement", "Erneute Zahlungsaufforderung", "再次催款"],
  "lembrete-vencimento": ["Due-date reminder", "Recordatorio de vencimiento", "Rappel d'échéance", "Fälligkeitserinnerung", "到期提醒"],
  "sugerir-parcelamento": ["Suggest installments", "Sugerir pago a plazos", "Proposer un paiement échelonné", "Ratenzahlung vorschlagen", "建议分期付款"],
  "diagnosticar-atraso": ["Diagnose late payment", "Analizar retraso de pago", "Analyser le retard de paiement", "Zahlungsverzug analysieren", "分析逾期付款"],
  "resumo-mes": ["Monthly summary", "Resumen del mes", "Résumé du mois", "Monatsübersicht", "月度总结"],
  "proximos-vencimentos": ["Upcoming due dates", "Próximos vencimientos", "Prochaines échéances", "Bevorstehende Fälligkeiten", "即将到期"],
  "maiores-devedores": ["Largest overdue balances", "Mayores deudores", "Principaux impayés", "Größte offene Forderungen", "最大欠款"],
  "pacientes-risco": ["Patients at risk", "Pacientes en riesgo", "Patients à risque", "Gefährdete Patienten", "风险患者"],
  "intake-whatsapp": ["Intake from WhatsApp", "Admisión desde WhatsApp", "Admission depuis WhatsApp", "Aufnahme aus WhatsApp", "从 WhatsApp 建档"],
  "intake-notas": ["Intake from raw notes", "Admisión desde notas", "Admission depuis des notes", "Aufnahme aus Notizen", "从原始笔记建档"],
  "intake-formulario": ["Intake from external form", "Admisión desde formulario externo", "Admission depuis un formulaire externe", "Aufnahme aus externem Formular", "从外部表单建档"],
  "intake-audio-transcricao": ["Intake from audio transcript", "Admisión desde transcripción de audio", "Admission depuis une transcription audio", "Aufnahme aus Audiotranskript", "从录音转写建档"],
  "intake-rapido-prompt": ["Minimum intake — 3 fields", "Admisión mínima — 3 campos", "Admission minimale — 3 champs", "Minimale Aufnahme — 3 Felder", "最简建档 — 3 项"],
  "intake-com-anamnese": ["Complete intake + history", "Admisión completa + anamnesis", "Admission complète + anamnèse", "Vollständige Aufnahme + Anamnese", "完整建档 + 病史"],
  "intake-appointment-rapido": ["Schedule appointment", "Programar consulta", "Planifier une consultation", "Termin planen", "安排咨询"],
  "intake-appointment-com-contexto": ["Schedule with notes", "Programar con observación", "Planifier avec une note", "Termin mit Notiz planen", "带备注安排咨询"],
};
const PROMPT_UI: Record<Exclude<PromptLocale, "pt-BR">, {
  headlines: Record<"patient" | "lead" | "cfo" | "autofill", string>;
  helpers: Record<"patient" | "lead" | "cfo" | "autofill", string>;
  body: (label: string) => string;
  selectEntity: string;
}> = {
  en: {
    headlines: { patient: "Start with a quick prompt", lead: "Start with a lead prompt", cfo: "Start with a financial prompt", autofill: "Start with an intake prompt" },
    helpers: { patient: "Select a patient to enable contextual prompts.", lead: "Select a lead to enable contextual prompts.", cfo: "Select a payment to enable contextual prompts.", autofill: "Paste text to extract and create a patient." },
    body: (label) => `Help me with: ${label}. Use the selected context and available clinical data, explain your criteria, cite reliable sources, flag limitations, and ask for any essential missing information before proposing actions.`,
    selectEntity: "Select an entity first",
  },
  es: {
    headlines: { patient: "Empieza con un prompt rápido", lead: "Empieza con un prompt para leads", cfo: "Empieza con un prompt financiero", autofill: "Empieza con un prompt de admisión" },
    helpers: { patient: "Selecciona un paciente para habilitar prompts contextuales.", lead: "Selecciona un lead para habilitar prompts contextuales.", cfo: "Selecciona un pago para habilitar prompts contextuales.", autofill: "Pega texto para extraer los datos y crear un paciente." },
    body: (label) => `Ayúdame con: ${label}. Usa el contexto seleccionado y los datos clínicos disponibles, explica tus criterios, cita fuentes confiables, señala las limitaciones y solicita cualquier dato esencial que falte antes de proponer acciones.`,
    selectEntity: "Selecciona primero una entidad",
  },
  fr: {
    headlines: { patient: "Commencez par un prompt rapide", lead: "Commencez par un prompt pour prospects", cfo: "Commencez par un prompt financier", autofill: "Commencez par un prompt d'admission" },
    helpers: { patient: "Sélectionnez un patient pour activer les prompts contextuels.", lead: "Sélectionnez un prospect pour activer les prompts contextuels.", cfo: "Sélectionnez un paiement pour activer les prompts contextuels.", autofill: "Collez du texte pour extraire les données et créer un patient." },
    body: (label) => `Aidez-moi avec : ${label}. Utilisez le contexte sélectionné et les données cliniques disponibles, expliquez vos critères, citez des sources fiables, signalez les limites et demandez toute information essentielle manquante avant de proposer des actions.`,
    selectEntity: "Sélectionnez d'abord une entité",
  },
  de: {
    headlines: { patient: "Mit einem Schnell-Prompt starten", lead: "Mit einem Lead-Prompt starten", cfo: "Mit einem Finanz-Prompt starten", autofill: "Mit einem Aufnahme-Prompt starten" },
    helpers: { patient: "Wählen Sie einen Patienten für kontextbezogene Prompts.", lead: "Wählen Sie einen Lead für kontextbezogene Prompts.", cfo: "Wählen Sie eine Zahlung für kontextbezogene Prompts.", autofill: "Fügen Sie Text ein, um Patientendaten zu erfassen." },
    body: (label) => `Hilf mir bei: ${label}. Nutze den ausgewählten Kontext und verfügbare klinische Daten, erläutere deine Kriterien, nenne verlässliche Quellen, weise auf Grenzen hin und frage nach fehlenden wesentlichen Angaben, bevor du Aktionen vorschlägst.`,
    selectEntity: "Zuerst eine Entität auswählen",
  },
  "zh-CN": {
    headlines: { patient: "从快捷提示开始", lead: "从潜在客户提示开始", cfo: "从财务提示开始", autofill: "从建档提示开始" },
    helpers: { patient: "选择患者以启用上下文提示。", lead: "选择潜在客户以启用上下文提示。", cfo: "选择付款以启用上下文提示。", autofill: "粘贴文本以提取信息并创建患者。" },
    body: (label) => `请协助我完成：${label}。请使用所选上下文和可用临床数据，说明判断依据，引用可靠来源，指出限制，并在提出操作前询问缺失的关键信息。`,
    selectEntity: "请先选择对象",
  },
};
export function getPromptsForEntity(entityType: 'patient' | 'lead' | 'cfo' | 'autofill' | null): Prompt[] {
  if (entityType === 'lead') return LEAD_PROMPTS;
  if (entityType === 'cfo') return FINANCIAL_PROMPTS;
  if (entityType === 'autofill') return AUTOFILL_PROMPTS;
  return PATIENT_PROMPTS;
}

interface Props {
  onSelect: (displayBody: string, internalBody: string) => void;
  /** Tipo da entidade selecionada; controla qual array de prompts aparece e quais ficam desativados. */
  entityType: 'patient' | 'lead' | 'cfo' | 'autofill' | null;
}

export function PromptLibrary({ onSelect, entityType }: Props) {
  const localeRaw = useLocale();
  const locale: PromptLocale = ["pt-BR", "en", "es", "fr", "de", "zh-CN"].includes(localeRaw)
    ? localeRaw as PromptLocale
    : "pt-BR";
  const prompts = getPromptsForEntity(entityType);
  const mode = entityType === "lead" || entityType === "cfo" || entityType === "autofill" ? entityType : "patient";
  const ui = locale === "pt-BR" ? null : PROMPT_UI[locale];
  const headline = ui?.headlines[mode] ?? (
    mode === "lead" ? "Comece com um prompt pra leads"
      : mode === "cfo" ? "Comece com um prompt financeiro"
        : mode === "autofill" ? "Comece com um prompt de intake"
          : "Comece com um prompt rápido"
  );
  const helperText = ui?.helpers[mode] ?? (
    mode === "lead" ? "Selecione um lead pra habilitar prompts contextuais."
      : mode === "cfo" ? "Selecione um pagamento pra habilitar prompts contextuais."
        : mode === "autofill" ? "Cole texto pra extrair e criar paciente."
          : "Selecione um paciente pra habilitar os prompts contextuais."
  );
  const labelIndex = locale === "en" ? 0 : locale === "es" ? 1 : locale === "fr" ? 2 : locale === "de" ? 3 : 4;

  const entitySelected = entityType !== null;

  return (
    <div className="w-full max-w-2xl">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={12} className="text-brand-primary" />
        <p className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">{headline}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {prompts.map((p) => {
          const Icon = p.icon;
          const disabled = (p.requiresEntity ?? false) && !entitySelected;
          const label = locale === "pt-BR" ? p.label : PROMPT_LABELS[p.id]?.[labelIndex] ?? p.label;
          const displayBody = ui ? ui.body(label) : p.body;
          return (
            <button
              key={p.id}
              onClick={() => !disabled && onSelect(displayBody, p.body)}
              disabled={disabled}
              title={disabled ? ui?.selectEntity ?? "Selecione uma entidade primeiro" : displayBody}
              className="group bg-surface border border-[var(--color-border)] rounded-card p-3 text-left hover:border-[var(--color-border-mid)] hover:bg-[var(--material-card)] transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]"
            >
              <ApexyIconBadge
                icon={Icon}
                rgb={p.rgb}
                tone={apexyIconToneFromRgb(p.rgb)}
                size="sm"
                className="mb-2 group-hover:scale-105 group-hover:-rotate-2"
              />
              <p className="text-xs text-text-primary leading-snug font-medium">{label}</p>
            </button>
          );
        })}
      </div>

      {!entitySelected && (
        <p className="mt-3 text-[11px] text-text-muted text-center">
          {helperText}
        </p>
      )}
    </div>
  );
}
