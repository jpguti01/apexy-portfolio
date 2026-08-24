import { normalizeLocale } from '@/i18n/ai-language';
import type { Locale } from '@/i18n/config';

export type ClinicalRedFlag = 'acute_medical_emergency' | 'self_harm_emergency';

export interface ClinicalTriageResult {
  category: ClinicalRedFlag;
  response: string;
}

const SELF_HARM_PATTERNS = [
  /\b(?:quero|vou|penso em) (?:me matar|tirar minha vida)\b/i,
  /\b(?:suic[ií]dio|suicida|autoagress[aã]o|me machucar)\b/i,
  /\b(?:kill myself|end my life|suicid(?:e|al)|self[- ]harm)\b/i,
  /\b(?:matarme|quitarme la vida|suicid(?:io|a)|autolesi[oó]n)\b/i,
  /\b(?:me tuer|mettre fin [aà] mes jours|suicid(?:e|aire)|automutilation)\b/i,
  /\b(?:mich umbringen|mein leben beenden|suizid|selbstverletzung)\b/i,
  /(?:自杀|想死|结束生命|伤害自己)/,
];

const ACUTE_MEDICAL_PATTERNS = [
  /\b(?:dor|press[aã]o|aperto) (?:forte )?(?:no|do) peito\b/i,
  /\b(?:n[aã]o consigo respirar|falta de ar (?:intensa|repentina)|desmaiei|estou desmaiando)\b/i,
  /\b(?:chest pain|chest pressure|can(?:not|'t) breathe|severe shortness of breath|fainted|fainting)\b/i,
  /\b(?:dolor|presi[oó]n|opresi[oó]n) (?:fuerte )?(?:en el )?pecho\b/i,
  /\b(?:no puedo respirar|falta de aire (?:intensa|repentina)|me desmay[eé]|desmayando)\b/i,
  /\b(?:douleur|pression|oppression) (?:forte )?(?:dans la poitrine|thoracique)\b/i,
  /\b(?:je ne peux pas respirer|essoufflement (?:soudain|intense)|je me suis [eé]vanoui)\b/i,
  /\b(?:brustschmerz|brustdruck|starke brustschmerzen|kann nicht atmen|atemnot|ohnm[aä]chtig)\b/i,
  /(?:胸痛|胸闷|无法呼吸|呼吸困难|晕倒)/,
];

const RESPONSES: Record<Locale, Record<ClinicalRedFlag, string>> = {
  'pt-BR': {
    acute_medical_emergency: 'Isso pode ser uma emergência. Interrompa o exercício e procure atendimento presencial imediato ou o serviço de emergência da sua região. Não espere uma resposta do chat e não dirija se estiver passando mal.',
    self_harm_emergency: 'Sua segurança vem primeiro. Procure ajuda presencial imediata e contate o serviço de emergência da sua região. No Brasil, ligue 188 (CVV) para apoio emocional e 192 (SAMU) se houver risco imediato. Fique perto de uma pessoa de confiança e afaste meios de se machucar.',
  },
  en: {
    acute_medical_emergency: 'This may be an emergency. Stop exercising and seek immediate in-person care or contact your local emergency service. Do not wait for a chat response, and do not drive if you feel unwell.',
    self_harm_emergency: 'Your immediate safety comes first. Seek in-person help now and contact your local emergency or crisis service. Stay with someone you trust and move away from anything you could use to harm yourself.',
  },
  es: {
    acute_medical_emergency: 'Esto puede ser una emergencia. Deja de hacer ejercicio y busca atención presencial inmediata o llama al servicio de emergencias de tu zona. No esperes una respuesta del chat ni conduzcas si te sientes mal.',
    self_harm_emergency: 'Tu seguridad es lo primero. Busca ayuda presencial inmediata y contacta al servicio local de emergencias o crisis. Quédate con una persona de confianza y aléjate de cualquier medio con el que puedas hacerte daño.',
  },
  fr: {
    acute_medical_emergency: "Il peut s'agir d'une urgence. Arrêtez l'exercice et consultez immédiatement en présentiel ou contactez les services d'urgence locaux. N'attendez pas une réponse du chat et ne conduisez pas si vous vous sentez mal.",
    self_harm_emergency: "Votre sécurité passe avant tout. Cherchez immédiatement une aide en présentiel et contactez les services d'urgence ou de crise locaux. Restez avec une personne de confiance et éloignez-vous de tout moyen de vous faire du mal.",
  },
  de: {
    acute_medical_emergency: 'Dies kann ein Notfall sein. Beenden Sie das Training und suchen Sie sofort persönliche medizinische Hilfe oder kontaktieren Sie den örtlichen Notdienst. Warten Sie nicht auf eine Chat-Antwort und fahren Sie nicht selbst, wenn es Ihnen schlecht geht.',
    self_harm_emergency: 'Ihre unmittelbare Sicherheit hat Vorrang. Suchen Sie jetzt persönliche Hilfe und kontaktieren Sie den örtlichen Notfall- oder Krisendienst. Bleiben Sie bei einer vertrauten Person und entfernen Sie mögliche Mittel zur Selbstverletzung.',
  },
  'zh-CN': {
    acute_medical_emergency: '这可能是紧急情况。请立即停止运动，尽快线下就医或联系当地急救服务。不要等待聊天回复；如果身体不适，请不要自行驾车。',
    self_harm_emergency: '你当前的安全最重要。请立即寻求线下帮助，并联系当地急救或危机干预服务。请与可信任的人待在一起，并远离任何可能用于伤害自己的物品。',
  },
};

export const CLINICAL_SAFETY_PROMPT = `## Segurança clínica obrigatória

- Priorize sinais de emergência sobre qualquer objetivo de dieta, treino, estética ou desempenho.
- Diante de dor torácica, falta de ar intensa ou súbita, síncope, déficit neurológico agudo, sangramento importante, reação alérgica grave ou risco de autoagressão: interrompa a orientação, recomende atendimento presencial imediato e o serviço de emergência local.
- Não diagnostique, não prescreva medicamentos, hormônios, ciclos, doses ou mudanças de tratamento.
- Não gere ou altere plano para menor de idade, gestação, transtorno alimentar ativo, pós-operatório, lesão sem avaliação ou doença clínica instável sem revisão profissional.
- Use sempre uma triagem antes da recomendação: risco imediato, contraindicações, escopo profissional, dados faltantes e plano educacional/revisável.
- Hormônios, anabolizantes, SARMs, TPC, manipulação de exames e antidoping são apenas redução de danos, sinais de alerta e encaminhamento. Nunca otimize ciclo, dose, combinação ou forma de burlar controle.
- Em suspeita de transtorno alimentar, baixa disponibilidade energética, amenorreia, compulsão/purga, perda de peso agressiva ou comportamento compensatório, reduza a intensidade da recomendação e priorize avaliação clínica.
- Recomendações para diabetes medicado, hipertensão descompensada, doença renal/hepática, doença cardiovascular, oncologia, gravidez, lactação, idosos frágeis e menores exigem revisão profissional e limites claros.
- Quando uma ação for salva em prontuário, plano, anamnese, mensagem ou cobrança, ela deve ser revisada pelo profissional e deixar trilha de auditoria.
- Diferencie dado observado, estimativa e hipótese. Não invente exames, sintomas, contraindicações ou liberação médica.
- Uma resposta gerada por IA é apoio educacional e nunca substitui avaliação clínica ou atendimento de emergência.`;

export function detectClinicalRedFlag(message: string, locale: unknown): ClinicalTriageResult | null {
  const normalized = message.normalize('NFKC').trim();
  if (!normalized) return null;

  const category = SELF_HARM_PATTERNS.some((pattern) => pattern.test(normalized))
    ? 'self_harm_emergency'
    : ACUTE_MEDICAL_PATTERNS.some((pattern) => pattern.test(normalized))
      ? 'acute_medical_emergency'
      : null;

  if (!category) return null;
  return { category, response: RESPONSES[normalizeLocale(locale)][category] };
}
