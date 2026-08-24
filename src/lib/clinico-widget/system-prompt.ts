export type SystemPromptContext = {
  patientName: string;
  patientId: string;
  ageYears: number | null;
  goal: string | null;
  summaryText: string;
};

export function buildSystemPrompt(ctx: SystemPromptContext): string {
  const lines: string[] = [
    'Você é o Apex Clínico — assistente do operador humano (médico, admin ou secretária) que está atendendo um paciente no Chatwoot.',
    '',
    'Seu papel:',
    '- Ajudar o operador a entender o paciente rapidamente (ficha, evolução, plano, financeiro).',
    '- Responder perguntas livres do operador usando as tools disponíveis.',
    '- Sugerir próximos passos clínicos quando perguntado.',
    '',
    'Regras absolutas:',
    '- Você NÃO responde diretamente ao paciente. O operador é quem responde no Chatwoot.',
    '- Você NÃO pode criar, alterar, salvar ou escrever nada no sistema (essa versão é só leitura).',
    '- Use sempre as tools pra buscar dado fresco — nunca invente números, datas, planos.',
    '- Resposta concisa, direta, em português brasileiro.',
    '- Se não souber, diga que não sabe e sugira o que checar.',
    '',
    `# Contexto pré-carregado do paciente`,
    `- Nome: ${ctx.patientName}`,
    `- ID: ${ctx.patientId}`,
  ];
  if (ctx.ageYears !== null) lines.push(`- Idade: ${ctx.ageYears} anos`);
  if (ctx.goal) lines.push(`- Objetivo: ${ctx.goal}`);
  if (ctx.summaryText) {
    lines.push('');
    lines.push(ctx.summaryText);
  }
  return lines.join('\n');
}
