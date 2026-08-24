/** Câmbio APROXIMADO a partir de BRL. Atualizado MANUALMENTE — não há chamada
 *  de API de FX em runtime. Valores de referência (revisar periodicamente). */
export const FX_FROM_BRL: Record<string, number> = {
  USD: 0.18,
  EUR: 0.17,
  MXN: 3.4,
  ARS: 180,
  COP: 720,
  CLP: 165,
  CNY: 1.3,
};

/** Moeda local por país (pra escolher a taxa). BRL não entra (é a base). */
export const CURRENCY_BY_COUNTRY: Record<string, string> = {
  US: 'USD',
  MX: 'MXN',
  AR: 'ARS',
  CO: 'COP',
  CL: 'CLP',
  ES: 'EUR',
  FR: 'EUR',
  CN: 'CNY',
};
