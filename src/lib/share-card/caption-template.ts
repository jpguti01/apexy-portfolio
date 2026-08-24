import type { Highlight } from "./types";

interface CaptionInput {
  durationMin: number;
  tonnageKg: number;
  highlight?: Highlight;
  handle?: string | null;
}

function formatKg(kg: number): string {
  return `${kg.toLocaleString("pt-BR")}kg`;
}

function highlightLine(h: Highlight): string | null {
  switch (h.type) {
    case "pr": {
      const exercise = h.detail.split(/\s+\+/)[0]?.trim() ?? "exercício";
      return `novo PR no ${exercise}`;
    }
    case "streak":
      return h.detail;
    case "volume_month":
      return h.label.toLowerCase();
    case "hr_zone4":
      return `${h.detail} em Z4`;
    case "duration_week":
    case "generic":
      return null;
  }
}

export function buildCaption(input: CaptionInput): string {
  const head = `${input.durationMin}min · ${formatKg(input.tonnageKg)} levantadas`;
  const hl = input.highlight ? highlightLine(input.highlight) : null;
  const headLine = hl ? `${head} · ${hl}` : head;
  const handlePath = input.handle ? `/u/${input.handle}` : "";
  const tail = `Treinando no Apex → apex.app${handlePath}`;
  return `${headLine}\n\n${tail}`;
}
