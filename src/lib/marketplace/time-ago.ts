/**
 * Tempo relativo em PT-BR. "há 3 dias", "há 1 semana".
 * `now` opcional pra testes determinísticos.
 */
export function timeAgo(date: Date | string, now: Date = new Date(), locale = "pt-BR"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);

  if (locale !== "pt-BR") {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    if (diffSec < 60) return rtf.format(-Math.max(1, diffSec), "second");
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return rtf.format(-diffMin, "minute");
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return rtf.format(-diffH, "hour");
    const diffD = Math.floor(diffH / 24);
    if (diffD < 7) return rtf.format(-diffD, "day");
    const diffW = Math.floor(diffD / 7);
    if (diffD < 30) return rtf.format(-diffW, "week");
    const diffMo = Math.floor(diffD / 30);
    if (diffD < 365) return rtf.format(-diffMo, "month");
    const diffY = Math.floor(diffD / 365);
    return rtf.format(-diffY, "year");
  }

  if (diffSec < 60) return "agora há pouco";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return diffH === 1 ? "há 1 hora" : `há ${diffH} horas`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return diffD === 1 ? "há 1 dia" : `há ${diffD} dias`;
  const diffW = Math.floor(diffD / 7);
  if (diffD < 30) return diffW === 1 ? "há 1 semana" : `há ${diffW} semanas`;
  const diffMo = Math.floor(diffD / 30);
  if (diffD < 365) return diffMo === 1 ? "há 1 mês" : `há ${diffMo} meses`;
  const diffY = Math.floor(diffD / 365);
  return diffY === 1 ? "há 1 ano" : `há ${diffY} anos`;
}
