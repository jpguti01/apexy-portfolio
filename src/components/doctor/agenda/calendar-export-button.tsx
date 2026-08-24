"use client";

import { CalendarPlus } from "lucide-react";

export function CalendarDown() {
  return (
    <a
      href="/api/doctor/agenda/export"
      download="agenda-apexy.ics"
      className="inline-flex items-center gap-1.5 text-xs font-medium rounded-input px-3 py-2 border border-[var(--color-border)] hover:bg-app-bg3 transition-colors text-text-primary"
      title="Exportar para Google Calendar / Outlook / Apple Calendar"
    >
      <CalendarPlus size={13} />
      Exportar (.ics)
    </a>
  );
}
