import type { ApexTool } from "./types";

const escreverRascunho: ApexTool = {
  meta: {
    scope: "content",
    allowedRoles: ["doctor"],
    ownership: "own",
    gate: "auto", // streaming text é apresentado direto, doctor revisa antes de aplicar
    label: "Escrever rascunho de conteúdo",
  },
  definition: {
    name: "escrever_rascunho",
    description:
      "Gera rascunho de conteúdo (blog, receita ou treino) baseado em briefing curto do doctor. Output estruturado com campos preenchidos prontos pra aplicar no editor. NUNCA fazer claim médico definitivo; preferir 'pode auxiliar'/'estudos sugerem'.",
    input_schema: {
      type: "object" as const,
      properties: {
        kind: {
          type: "string",
          enum: ["blog", "recipe", "workout"],
          description: "Tipo de conteúdo a gerar.",
        },
        briefing: {
          type: "string",
          description: "Briefing curto do doctor (mín 10 chars) descrevendo o que quer.",
        },
        title: { type: "string", description: "Título do conteúdo (até 120 chars)." },
        body_md: {
          type: "string",
          description:
            "Corpo em markdown (só pra blog). Inclua disclaimer 'Rascunho gerado com IA. Revise antes de publicar.' no final.",
        },
        excerpt: { type: "string", description: "Resumo curto (só pra blog, até 200 chars)." },
        description: { type: "string", description: "Descrição (receita/treino, 50-300 chars)." },
        meal_type: {
          type: "string",
          enum: ["cafe", "almoco", "jantar", "lanche", "pre_treino", "pos_treino", "sobremesa", "shake"],
          description: "Tipo de refeição (só receita).",
        },
        prep_min: { type: "number", description: "Tempo de preparo em min (só receita)." },
        kcal: { type: "number", description: "Calorias (só receita)." },
        protein_g: { type: "number", description: "Proteína g (só receita)." },
        carb_g: { type: "number", description: "Carbo g (só receita)." },
        fat_g: { type: "number", description: "Gordura g (só receita)." },
        ingredients: {
          type: "array",
          items: {
            type: "object",
            properties: {
              food_name: { type: "string" },
              amount: { type: "string", description: "Ex: '120g', '1 xícara'." },
            },
            required: ["food_name", "amount"],
          },
        },
        steps: { type: "array", items: { type: "string" } },
        duration_min: { type: "number", description: "Duração em min (só treino)." },
        difficulty: {
          type: "string",
          enum: ["iniciante", "intermediario", "avancado"],
          description: "Dificuldade (só treino).",
        },
        muscle_groups: {
          type: "array",
          items: { type: "string" },
          description: "Grupos musculares (só treino, ex: ['peito', 'triceps']).",
        },
        exercises: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              sets: { type: "number" },
              reps: { type: "string" },
              rest_sec: { type: "number" },
            },
            required: ["name"],
          },
        },
        tag_slugs: {
          type: "array",
          items: { type: "string" },
          description: "Tags com prefix audience:* quando aplicável.",
        },
      },
      required: ["kind", "briefing", "title"],
    },
  },
  summarize(input) {
    const i = input as { kind?: string; title?: string; briefing?: string };
    return `Rascunho de ${i.kind ?? "conteúdo"}: "${i.title ?? "(sem título)"}" — briefing: ${(i.briefing ?? "").slice(0, 80)}`;
  },
  async execute(input, _user, _supabase) {
    // Esta tool é "passthrough" — o output do modelo JÁ é o rascunho estruturado.
    // O endpoint streaming retorna o tool_use direto pro client.
    // Aqui devolvemos summary pra audit log.
    const i = input as { kind?: string; title?: string };
    return {
      result: `Rascunho ${i.kind} gerado: "${i.title}"`,
      action: "content.draft.generated",
    };
  },
};

export const CONTENT_TOOLS: ApexTool[] = [escreverRascunho];
