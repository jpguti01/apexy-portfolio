// Mantras diários — bank de 60 frases curtas em PT-BR. Não é motivacional pieguice,
// é frame de identidade / sistema sobre força de vontade. Roda cíclico por dia do ano,
// então cada paciente vê a mesma mensagem no mesmo dia (cria conversa social).

const AFFIRMATIONS: string[] = [
  "Disciplina é só fazer hoje o que ontem você decidiu.",
  "Um treino que aconteceu vale mais que dez planejados.",
  "Comer bem hoje não desfaz ontem — só constrói amanhã.",
  "Sono é treino. Trate como tal.",
  "A pessoa que você quer ser já faria isso. Faça.",
  "Pequeno hoje. Pequeno amanhã. Inevitável daqui um ano.",
  "Sua melhor versão treina mesmo sem vontade.",
  "Hidratação primeiro. Tudo flui melhor depois.",
  "Não é sobre motivação. É sobre presença.",
  "Consistência vence intensidade.",
  "O corpo lembra do que você fez. Honre isso.",
  "Hoje vale por si só, não como prova pra ninguém.",
  "Você não precisa estar pronto. Só precisa começar.",
  "Comer devagar é uma forma de cuidar.",
  "Treino curto é melhor que treino faltado.",
  "Você não é o que prometeu. É o que entregou.",
  "Cada refeição é uma decisão sobre energia depois.",
  "Forma vem antes de carga. Sempre.",
  "Quem você foi na semana passada não decide hoje.",
  "Descansar é também construir.",
  "Você está sendo observado pela próxima versão de você.",
  "Saúde é a única coisa que escala em todas as outras.",
  "Foco hoje, não no resultado de 12 semanas.",
  "Você não precisa de mais informação. Precisa fazer.",
  "Beba água antes de procurar a fome.",
  "Falhar e voltar é progresso. Desistir é dado.",
  "Repetição é a arquitetura do hábito.",
  "Treine como quem ama o próprio corpo, não como quem castiga.",
  "Sua identidade muda quando suas ações mudam.",
  "Apareça. O resto se ajusta.",
  "Movimento bom é mais importante que movimento perfeito.",
  "Você só precisa ganhar contra ontem.",
  "Recuperação não é descanso. É manutenção.",
  "O corpo escuta os hábitos, não os planos.",
  "Comer com atenção é meio caminho da composição.",
  "Pequenas vitórias compostas viram grande resultado.",
  "Sua próxima refeição é sua próxima oportunidade.",
  "Você não está atrasado. Está exatamente onde começou hoje.",
  "Frequência cardíaca alta não substitui sono ruim.",
  "Treino bom é o que você consegue repetir.",
  "Proteína primeiro. O prato se monta sozinho.",
  "Cada checkin é um data point pra alguém que cuida de você.",
  "Você está mais forte do que ontem, mesmo sem sentir.",
  "Treinar é negociar com a versão futura de você.",
  "Não existe dia perfeito. Existe dia feito.",
  "Cuidar do corpo é a forma mais barata de ansiedade.",
  "Você não tem que gostar. Tem que entregar.",
  "Manter é também progredir.",
  "Quem desiste cedo nunca soube o quão perto estava.",
  "Hoje é o único dia que você consegue executar.",
  "Não compare seu dia 1 com o ano 3 dos outros.",
  "Seu treino é seu — feito do seu jeito.",
  "Disciplina é liberdade adiada.",
  "Coma como se o jantar fosse importante. Porque é.",
  "Volume + descanso = adaptação.",
  "Você não é o seu mood. É o que você faz com ele.",
  "Treinar com sono ruim ensina presença. Faça leve.",
  "Repetir é raro. Continue.",
  "Cada gole de água é um voto pelo seu desempenho.",
  "Seu corpo está sempre te dando feedback. Escute.",
];

/** Retorna a frase do dia (determinístico por ano+dia). */
export function getAffirmationOfDay(date: Date = new Date()): string {
  // Dia do ano (0..365)
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return AFFIRMATIONS[dayOfYear % AFFIRMATIONS.length];
}

export function getAffirmationCount(): number {
  return AFFIRMATIONS.length;
}
