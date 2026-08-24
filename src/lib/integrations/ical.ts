/**
 * RFC 5545 iCalendar generator.
 * Mantemos enxuto — só eventos VEVENT com fields essenciais.
 */
export interface ICalEvent {
  uid: string;
  startUtc: Date;
  endUtc: Date;
  summary: string;
  description?: string;
  location?: string;
  status?: 'CONFIRMED' | 'TENTATIVE' | 'CANCELLED';
}

function formatDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function escapeText(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function fold(line: string): string {
  if (line.length <= 75) return line;
  const lines: string[] = [];
  for (let i = 0; i < line.length; i += 73) {
    lines.push((i === 0 ? '' : ' ') + line.slice(i, i + 73));
  }
  return lines.join('\r\n');
}

export function buildICal(params: {
  calendarName: string;
  events: ICalEvent[];
}): string {
  const now = formatDate(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Apexy//Agenda//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    fold(`X-WR-CALNAME:${escapeText(params.calendarName)}`),
    'X-WR-TIMEZONE:America/Sao_Paulo',
  ];

  for (const ev of params.events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.uid}@apexy.app`,
      `DTSTAMP:${now}`,
      `DTSTART:${formatDate(ev.startUtc)}`,
      `DTEND:${formatDate(ev.endUtc)}`,
      fold(`SUMMARY:${escapeText(ev.summary)}`),
      ev.description ? fold(`DESCRIPTION:${escapeText(ev.description)}`) : '',
      ev.location ? fold(`LOCATION:${escapeText(ev.location)}`) : '',
      `STATUS:${ev.status ?? 'CONFIRMED'}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return lines.filter(Boolean).join('\r\n');
}
