export const CONNECT_SCOPES = [
  {
    value: "read:profile",
    label: "Perfil",
    description: "Ler dados basicos do usuario Apexy autorizado.",
  },
  {
    value: "read:activities",
    label: "Ler atividades",
    description: "Consultar treinos, corridas, pedaladas e atividades importadas.",
  },
  {
    value: "write:activities",
    label: "Enviar atividades",
    description: "Criar atividades, treinos e resumos de performance.",
  },
  {
    value: "read:biometrics",
    label: "Ler biometria",
    description: "Consultar metricas como peso, passos, frequencia cardiaca e recuperacao.",
  },
  {
    value: "write:biometrics",
    label: "Enviar biometria",
    description: "Criar metricas corporais e sinais de saude autorizados.",
  },
  {
    value: "read:sleep",
    label: "Ler sono",
    description: "Consultar sessoes de sono e recuperacao.",
  },
  {
    value: "write:sleep",
    label: "Enviar sono",
    description: "Criar sessoes de sono e scores de recuperacao.",
  },
  {
    value: "write:finance",
    label: "Enviar financeiro",
    description: "Criar eventos financeiros autorizados, como pagamentos e comissoes.",
  },
  {
    value: "write:management",
    label: "Enviar gestao",
    description: "Criar eventos operacionais, tarefas, leads e documentos.",
  },
] as const;

export type ConnectScope = (typeof CONNECT_SCOPES)[number]["value"];

export const CONNECT_SCOPE_VALUES = CONNECT_SCOPES.map((scope) => scope.value) as ConnectScope[];

export function parseScopes(input: string | string[] | null | undefined): ConnectScope[] {
  const raw = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/[,\s]+/)
      : [];
  const scopes = raw.filter((scope): scope is ConnectScope =>
    CONNECT_SCOPE_VALUES.includes(scope as ConnectScope),
  );
  return [...new Set(scopes)];
}

export function scopeLabels(scopes: readonly string[]): Array<{ value: string; label: string; description: string }> {
  return scopes.map((value) => {
    const known = CONNECT_SCOPES.find((scope) => scope.value === value);
    return known ?? { value, label: value, description: "Permissao personalizada." };
  });
}

export function hasScopes(granted: readonly string[], required: readonly ConnectScope[]): boolean {
  return required.every((scope) => granted.includes(scope));
}
