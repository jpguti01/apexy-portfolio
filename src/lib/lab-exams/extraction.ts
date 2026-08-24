export type LabExamFlag = "low" | "high" | "ok";

export type LabExamResult = {
  name: string;
  value: string;
  unit: string;
  ref_range: string;
  flag?: LabExamFlag | null;
  confidence?: number;
  source?: "ocr" | "text" | "manual" | "demo";
};

export type BaseExamPriority = "base" | "contextual";

export type BaseExamMarker = {
  name: string;
  group: string;
  why: string;
  cadenceDays: number;
  priority: BaseExamPriority;
  aliases: string[];
  defaultUnit: string;
  defaultRef: string;
};

export type LabExamDraft = {
  exam_date: string;
  lab_name: string;
  file_url: string;
  notes: string;
  results: LabExamResult[];
  confidence: number;
  warnings: string[];
  source: "ocr" | "text" | "heuristic" | "demo";
};

export type ExamCoverageItem = BaseExamMarker & {
  status: "ok" | "late" | "missing";
  lastDate: string | null;
  lastValue: string | null;
};

type LabExamLike = {
  exam_date: string;
  results: unknown;
};

export const BASE_EXAM_MARKERS: BaseExamMarker[] = [
  {
    name: "Hemograma completo",
    group: "Base clínica",
    why: "Ajuda a rastrear anemia, resposta imune e sinais gerais de inflamação.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["hemograma", "hemograma completo", "eritrograma"],
    defaultUnit: "",
    defaultRef: "Ver laudo",
  },
  {
    name: "Glicose em jejum",
    group: "Metabólico",
    why: "Ponto inicial para risco glicêmico e ajuste de carboidratos.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["glicose", "glicose em jejum", "glicemia", "glicemia de jejum"],
    defaultUnit: "mg/dL",
    defaultRef: "<100",
  },
  {
    name: "Hemoglobina glicada",
    group: "Metabólico",
    why: "Mostra média glicêmica recente e conversa com adesão alimentar.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["hemoglobina glicada", "hba1c", "hb a1c", "a1c"],
    defaultUnit: "%",
    defaultRef: "<5,7",
  },
  {
    name: "Insulina",
    group: "Metabólico",
    why: "Complementa glicose para suspeita de resistência insulinica.",
    cadenceDays: 365,
    priority: "contextual",
    aliases: ["insulina", "insulina em jejum", "insulina basal"],
    defaultUnit: "µU/mL",
    defaultRef: "Ver método",
  },
  {
    name: "Colesterol total",
    group: "Lipídios",
    why: "Base do lipidograma para risco cardiometabólico.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["colesterol total", "colesterol"],
    defaultUnit: "mg/dL",
    defaultRef: "<190",
  },
  {
    name: "HDL",
    group: "Lipídios",
    why: "Ajuda a contextualizar qualidade do perfil lipídico.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["hdl", "hdl-c", "colesterol hdl"],
    defaultUnit: "mg/dL",
    defaultRef: ">40 H / >50 M",
  },
  {
    name: "LDL",
    group: "Lipídios",
    why: "Marcador-chave para risco cardiometabólico e encaminhamento quando indicado.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["ldl", "ldl-c", "colesterol ldl"],
    defaultUnit: "mg/dL",
    defaultRef: "Individual",
  },
  {
    name: "Triglicerídeos",
    group: "Lipídios",
    why: "Sensível a álcool, carboidrato refinado, balanço energético e resistência insulinica.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["triglicerideos", "triglicerídeos", "tg"],
    defaultUnit: "mg/dL",
    defaultRef: "<150",
  },
  {
    name: "Creatinina",
    group: "Rim e hidratação",
    why: "Ajuda a proteger prescrição proteica e identificar necessidade de avaliação médica.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["creatinina"],
    defaultUnit: "mg/dL",
    defaultRef: "Ver sexo/método",
  },
  {
    name: "Ureia",
    group: "Rim e hidratação",
    why: "Contextualiza hidratação, proteína e função renal junto da creatinina.",
    cadenceDays: 365,
    priority: "contextual",
    aliases: ["ureia", "uréia"],
    defaultUnit: "mg/dL",
    defaultRef: "15-45",
  },
  {
    name: "TGO",
    group: "Fígado",
    why: "Ajuda a observar padrões hepáticos e musculares.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["tgo", "ast", "transaminase oxalacética"],
    defaultUnit: "U/L",
    defaultRef: "<40",
  },
  {
    name: "TGP",
    group: "Fígado",
    why: "Importante para rastrear padrão hepático junto de TGO/GGT.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["tgp", "alt", "transaminase pirúvica"],
    defaultUnit: "U/L",
    defaultRef: "<40 H / <31 M",
  },
  {
    name: "GGT",
    group: "Fígado",
    why: "Complementa leitura hepática, álcool e vias biliares.",
    cadenceDays: 365,
    priority: "contextual",
    aliases: ["ggt", "gama gt", "gama-glutamil"],
    defaultUnit: "U/L",
    defaultRef: "Ver sexo/método",
  },
  {
    name: "Ferritina",
    group: "Micronutrientes",
    why: "Base para investigar estoque de ferro, fadiga e performance.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["ferritina"],
    defaultUnit: "ng/mL",
    defaultRef: "15-400",
  },
  {
    name: "Vitamina B12",
    group: "Micronutrientes",
    why: "Relevante em fadiga, vegetarianismo, anemia e sintomas neurológicos.",
    cadenceDays: 365,
    priority: "base",
    aliases: ["vitamina b12", "b12", "cobalamina"],
    defaultUnit: "pg/mL",
    defaultRef: ">300 ideal",
  },
  {
    name: "Vitamina D",
    group: "Micronutrientes",
    why: "Útil quando há risco, deficiência prévia, pouca exposição solar ou objetivo clínico.",
    cadenceDays: 365,
    priority: "contextual",
    aliases: ["vitamina d", "25 oh vitamina d", "25(oh)d", "25 hidroxivitamina d"],
    defaultUnit: "ng/mL",
    defaultRef: ">30",
  },
  {
    name: "TSH",
    group: "Tireoide",
    why: "Triagem inicial quando sintomas, histórico ou evolução justificam.",
    cadenceDays: 365,
    priority: "contextual",
    aliases: ["tsh", "hormônio tireoestimulante", "hormonio tireoestimulante"],
    defaultUnit: "mUI/L",
    defaultRef: "0,4-4,5",
  },
  {
    name: "T4 livre",
    group: "Tireoide",
    why: "Complementa TSH quando há suspeita clínica ou alteração prévia.",
    cadenceDays: 365,
    priority: "contextual",
    aliases: ["t4 livre", "tiroxina livre"],
    defaultUnit: "ng/dL",
    defaultRef: "0,8-1,8",
  },
  {
    name: "PCR ultrassensível",
    group: "Inflamação",
    why: "Ajuda a contextualizar inflamação e risco cardiometabólico quando indicado.",
    cadenceDays: 365,
    priority: "contextual",
    aliases: ["pcr ultrassensível", "pcr ultrasensivel", "proteína c reativa", "proteina c reativa"],
    defaultUnit: "mg/L",
    defaultRef: "<1 baixo risco",
  },
];

export const LAB_MARKER_CATALOG = [
  ...BASE_EXAM_MARKERS,
  {
    name: "HOMA-IR",
    group: "Metabólico",
    why: "Cálculo contextual de resistência insulinica.",
    cadenceDays: 365,
    priority: "contextual" as const,
    aliases: ["homa-ir", "homa ir"],
    defaultUnit: "",
    defaultRef: "<2,5 ideal",
  },
  {
    name: "Ácido úrico",
    group: "Rim e hidratação",
    why: "Contextual em gota, síndrome metabólica e alto consumo de álcool/frutose.",
    cadenceDays: 365,
    priority: "contextual" as const,
    aliases: ["ácido úrico", "acido urico"],
    defaultUnit: "mg/dL",
    defaultRef: "Ver sexo",
  },
  {
    name: "Magnésio",
    group: "Micronutrientes",
    why: "Pode ser útil em contexto de câimbras, fadiga e vitamina D.",
    cadenceDays: 365,
    priority: "contextual" as const,
    aliases: ["magnésio", "magnesio"],
    defaultUnit: "mg/dL",
    defaultRef: "1,7-2,2",
  },
];

export const COMMON_LAB_MARKERS = LAB_MARKER_CATALOG.map((marker) => marker.name);

const KNOWN_LABS = [
  "Fleury",
  "DASA",
  "Hermes Pardini",
  "Sabin",
  "Lavoisier",
  "Delboni",
  "Bronstein",
  "Alta Diagnósticos",
  "Albert Einstein",
  "Sírio-Libanês",
  "Unimed",
];

const UNIT_RE = /(mg\/dL|ng\/mL|pg\/mL|mUI\/L|uUI\/mL|µU\/mL|U\/L|g\/dL|fL|mmol\/L|mg\/L|mm\/h|%)/i;
const NUMBER_RE = /([<>]?\s?\d{1,5}(?:[.,]\d{1,4})?)/g;

export function normalizeLabText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9%/]+/g, " ")
    .trim();
}

export function coerceLabExamResults(value: unknown): LabExamResult[] {
  if (!Array.isArray(value)) return [];

  return value
    .map<LabExamResult | null>((item) => {
      const row = item as Record<string, unknown>;
      const name = String(row.name ?? "").trim();
      if (!name) return null;
      const rawFlag = String(row.flag ?? "").toLowerCase();
      const flag: LabExamFlag | null =
        rawFlag === "low" || rawFlag === "high" || rawFlag === "ok"
          ? rawFlag
          : null;

      const result: LabExamResult = {
        name,
        value: String(row.value ?? "").trim(),
        unit: String(row.unit ?? "").trim(),
        ref_range: String(row.ref_range ?? "").trim(),
        flag,
        confidence:
          typeof row.confidence === "number" && Number.isFinite(row.confidence)
            ? Math.max(0, Math.min(1, row.confidence))
            : undefined,
        source:
          row.source === "ocr" || row.source === "text" || row.source === "manual" || row.source === "demo"
            ? row.source
            : undefined,
      };
      return result;
    })
    .filter((row): row is LabExamResult => row !== null);
}

export function findMarkerDefinition(name: string): BaseExamMarker | undefined {
  const normalized = normalizeLabText(name);
  return LAB_MARKER_CATALOG.find((marker) =>
    [marker.name, ...marker.aliases].some((alias) => normalizeLabText(alias) === normalized),
  );
}

export function markerMatches(resultName: string, marker: BaseExamMarker): boolean {
  const haystack = normalizeLabText(resultName);
  return [marker.name, ...marker.aliases].some((alias) => {
    const needle = normalizeLabText(alias);
    return haystack === needle || haystack.includes(needle) || needle.includes(haystack);
  });
}

export function buildBaseExamCoverage(
  exams: LabExamLike[],
  now: Date = new Date(),
): ExamCoverageItem[] {
  return BASE_EXAM_MARKERS.map((marker) => {
    const matches = exams
      .flatMap((exam) =>
        coerceLabExamResults(exam.results)
          .filter((result) => markerMatches(result.name, marker))
          .map((result) => ({ examDate: exam.exam_date, result })),
      )
      .sort((a, b) => b.examDate.localeCompare(a.examDate));

    const latest = matches[0] ?? null;
    if (!latest) {
      return { ...marker, status: "missing", lastDate: null, lastValue: null };
    }

    const ageMs = now.getTime() - new Date(`${latest.examDate}T12:00:00`).getTime();
    const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1000));
    const status = ageDays > marker.cadenceDays ? "late" : "ok";
    const value = [latest.result.value, latest.result.unit].filter(Boolean).join(" ");

    return {
      ...marker,
      status,
      lastDate: latest.examDate,
      lastValue: value || "Registrado",
    };
  });
}

export function parseLabExamText(rawText: string, options?: { fileUrl?: string }): LabExamDraft {
  const text = rawText.replace(/\r/g, "\n").trim();
  const lines = text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const results = dedupeResults(extractResults(lines));
  const labName = detectLabName(lines);
  const examDate = detectExamDate(text) ?? todayIso();
  const observationLines = lines
    .filter((line) => {
      const normalized = normalizeLabText(line);
      return /(observ|medic|solicit|material|jejum|laudo|comentario|conclusao)/.test(normalized);
    })
    .slice(0, 5);

  const warnings: string[] = [
    "Revise o laudo original antes de usar os dados em conduta clínica.",
  ];
  if (results.length === 0) {
    warnings.push("Nenhum marcador foi detectado automaticamente. Cole o texto do laudo ou adicione manualmente.");
  }
  if (!labName) warnings.push("Laboratório não identificado com segurança.");

  const notes = [
    observationLines.join("\n"),
    "Importado pelo assistente de exames da Apex. Dados extraídos para revisão do especialista.",
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    exam_date: examDate,
    lab_name: labName,
    file_url: options?.fileUrl ?? "",
    notes,
    results,
    confidence: results.length > 0 ? Math.min(0.94, 0.58 + results.length * 0.04) : 0.2,
    warnings,
    source: "text",
  };
}

export function buildDemoLabExamDraft(options?: { fileUrl?: string; patientName?: string }): LabExamDraft {
  const patient = options?.patientName ?? "paciente demo";
  return {
    exam_date: todayIso(),
    lab_name: "Fleury Medicina e Saúde",
    file_url: options?.fileUrl ?? "https://apexy.app/demo/exames/laudo-metabolico.pdf",
    notes: [
      `Laudo demo de ${patient} importado pela Apex IA para validar o fluxo.`,
      "Observação médica no laudo: correlacionar resultados com história clínica e repetir alterações limítrofes se necessário.",
      "Revisão obrigatória do especialista antes de transformar dados em conduta.",
    ].join("\n\n"),
    results: [
      result("Glicose em jejum", "96", "mg/dL", "<100", "ok", "demo"),
      result("Hemoglobina glicada", "5,4", "%", "<5,7", "ok", "demo"),
      result("Insulina", "12,8", "µU/mL", "Ver método", null, "demo"),
      result("Colesterol total", "188", "mg/dL", "<190", "ok", "demo"),
      result("HDL", "48", "mg/dL", ">40 H / >50 M", "ok", "demo"),
      result("LDL", "121", "mg/dL", "Individual", null, "demo"),
      result("Triglicerídeos", "164", "mg/dL", "<150", "high", "demo"),
      result("Creatinina", "0,98", "mg/dL", "Ver sexo/método", "ok", "demo"),
      result("TGO", "31", "U/L", "<40", "ok", "demo"),
      result("TGP", "38", "U/L", "<40 H / <31 M", null, "demo"),
      result("Ferritina", "42", "ng/mL", "15-400", "ok", "demo"),
      result("Vitamina B12", "312", "pg/mL", ">300 ideal", "ok", "demo"),
      result("Vitamina D", "27", "ng/mL", ">30", "low", "demo"),
      result("TSH", "3,8", "mUI/L", "0,4-4,5", "ok", "demo"),
    ],
    confidence: 0.91,
    warnings: [
      "Dados fictícios para conta demo.",
      "Sinalizados apenas como apoio à revisão, sem diagnóstico automático.",
    ],
    source: "demo",
  };
}

export function addMissingBaseMarkers(current: LabExamResult[], coverage: ExamCoverageItem[]): LabExamResult[] {
  const existing = coerceLabExamResults(current);
  const missing = coverage
    .filter((item) => item.status !== "ok")
    .filter((item) => !existing.some((row) => markerMatches(row.name, item)))
    .map((item) => ({
      name: item.name,
      value: "",
      unit: item.defaultUnit,
      ref_range: item.defaultRef,
      flag: null,
      source: "manual" as const,
    }));

  return [...existing, ...missing];
}

function result(
  name: string,
  value: string,
  unit: string,
  refRange: string,
  flag: LabExamFlag | null,
  source: LabExamResult["source"],
): LabExamResult {
  return { name, value, unit, ref_range: refRange, flag, confidence: 0.9, source };
}

function extractResults(lines: string[]): LabExamResult[] {
  const rows: LabExamResult[] = [];

  for (const line of lines) {
    const normalizedLine = normalizeLabText(line);
    for (const marker of LAB_MARKER_CATALOG) {
      const matchedAlias = [marker.name, ...marker.aliases].find((alias) =>
        normalizedLine.includes(normalizeLabText(alias)),
      );
      if (!matchedAlias) continue;

      const value = extractValueAfterAlias(line, matchedAlias);
      if (!value) continue;

      const unit = extractUnit(line) ?? marker.defaultUnit;
      rows.push({
        name: marker.name,
        value,
        unit,
        ref_range: marker.defaultRef,
        flag: inferFlag(line),
        confidence: 0.72,
        source: "text",
      });
      break;
    }
  }

  return rows;
}

function dedupeResults(rows: LabExamResult[]): LabExamResult[] {
  const seen = new Set<string>();
  const deduped: LabExamResult[] = [];
  for (const row of rows) {
    const key = normalizeLabText(row.name);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(row);
  }
  return deduped;
}

function detectLabName(lines: string[]): string {
  for (const line of lines.slice(0, 12)) {
    const explicit = line.match(/(?:laborat[oó]rio|lab\.?)\s*[:\-]?\s*([A-Za-zÀ-ÿ0-9 .&-]{2,80})/i);
    if (explicit?.[1]) return explicit[1].trim();
  }

  const joined = lines.slice(0, 16).join(" ");
  const known = KNOWN_LABS.find((lab) => normalizeLabText(joined).includes(normalizeLabText(lab)));
  return known ?? "";
}

function detectExamDate(text: string): string | null {
  const br = text.match(/\b(\d{2})[/-](\d{2})[/-](\d{4})\b/);
  if (br) {
    const [, day, month, year] = br;
    return `${year}-${month}-${day}`;
  }

  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  return iso?.[0] ?? null;
}

function extractValueAfterAlias(line: string, alias: string): string {
  const aliasIndex = normalizeLabText(line).indexOf(normalizeLabText(alias));
  const matches = Array.from(line.matchAll(NUMBER_RE));
  if (matches.length === 0) return "";

  const afterAlias = matches.find((match) => {
    const index = match.index ?? 0;
    return aliasIndex < 0 || index >= Math.max(0, aliasIndex - 2);
  });
  const value = (afterAlias ?? matches[0])?.[1] ?? "";
  return value.replace(/\s+/g, "");
}

function extractUnit(line: string): string | null {
  const match = line.match(UNIT_RE);
  return match?.[1] ?? null;
}

function inferFlag(line: string): LabExamFlag | null {
  const normalized = normalizeLabText(line);
  if (/(alto|elevad|acima|high)/.test(normalized)) return "high";
  if (/(baixo|reduzid|abaixo|low)/.test(normalized)) return "low";
  if (/(normal|adequad|dentro)/.test(normalized)) return "ok";
  return null;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
