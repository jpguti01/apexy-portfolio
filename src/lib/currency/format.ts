import { FX_FROM_BRL, CURRENCY_BY_COUNTRY } from './rates';

function brl(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL' }).format(value);
}

/** Formata um preço em BRL. Para países com moeda local mapeada, mostra o
 *  valor APROXIMADO na moeda local + a menção honesta de que a cobrança é BRL.
 *  A cobrança real NUNCA muda (AbacatePay/PIX, BRL). */
export function formatPrice(amountBrl: number, country: string | null | undefined, locale: string): string {
  const cc = country?.toUpperCase() ?? '';
  const currency = CURRENCY_BY_COUNTRY[cc];
  const rate = currency ? FX_FROM_BRL[currency] : undefined;

  if (!currency || !rate || cc === 'BR') {
    return brl(locale, amountBrl);
  }

  const approx = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amountBrl * rate);

  const billed = `R$${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(amountBrl)}`;
  return `~${approx} (billed ${billed})`;
}
