import type { ApexTool } from "./types";
import { buscarTutorialCore } from "@/lib/apex/_shared/buscar-tutorial";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listProtocols, searchProtocols, getProtocolBySlug } from "../knowledge/loader";
import { semanticSearchKnowledge } from "../knowledge/semantic";

const buscarTutorial: ApexTool = {
  meta: {
    scope: "general",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Buscar tutorial",
  },
  definition: {
    name: "buscar_tutorial",
    description:
      "Busca tutorial em vídeo que responde a uma dúvida do usuário. Retorna link com timestamp se acha capítulo específico. Use quando o doctor perguntar como usar uma feature do portal, como interpretar uma tela, ou pedir explicação que tenha vídeo correspondente.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description:
            "Pergunta ou intenção do usuário em português, ex: 'como crio um plano nutricional', 'onde vejo cobranças'.",
        },
        current_route: {
          type: "string",
          description:
            "Rota atual do doctor (opcional), ex: '/pacientes', '/agenda'. Ajuda a priorizar tutorial relevante ao contexto.",
        },
      },
      required: ["query"],
    },
  },
  summarize(input) {
    const i = input as { query?: string };
    return `Buscar tutorial: "${(i.query ?? "").slice(0, 80)}"`;
  },
  async execute(input, _user, supabase) {
    const typed = input as { query: string; current_route?: string };
    const found = await buscarTutorialCore({
      supabase: supabase as unknown as SupabaseClient,
      query: typed.query,
      currentRoute: typed.current_route ?? null,
      audience: "doctor",
    });
    return { result: JSON.stringify(found) };
  },
};

/**
 * Acesso à knowledge base científica curada — protocolos com fontes citáveis.
 *
 * Quando o doctor pede embasamento ("qual a recomendação atual pra creatina?",
 * "quais critérios DSM-5 pra TCA?"), o agente busca aqui ANTES de improvisar
 * de cabeça. O retorno inclui as fontes (autor, ano, periódico) pra citação
 * verificável no chat.
 */
const consultarDiretriz: ApexTool = {
  meta: {
    scope: "general",
    allowedRoles: ["doctor", "admin"],
    ownership: "own",
    gate: "auto",
    label: "Consultar diretriz clínica",
  },
  definition: {
    name: "consultar_diretriz",
    description: "Busca um protocolo/diretriz clínica curado da biblioteca científica interna do Apex. Use sempre que precisar embasar uma recomendação clínica (dose, protocolo, fórmula, conduta) com fonte verificável. Retorna o protocolo completo com fontes citáveis (autor, ano, periódico — formato (Autor, ano)). Você pode buscar por termo (query) OU por slug exato (se conhece). Lista todos os disponíveis se passar slug='_list'.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "Termo de busca em português ou inglês. Ex: 'creatina', 'sono recuperação', 'RED-S', 'TRT hipogonadismo', 'anabolizantes redução de danos'. Os principais protocolos cobrem: macros, déficit calórico, hipertrofia, volume, frequência, intervalos de descanso, sono, baixa disponibilidade energética/RED-S, treino concorrente, TRT/testosterona, anabolizantes, periodização, personalização e aderência, exercício em oncologia, nutrição de precisão, hidratação, FODMAP, DASH, DM2, dislipidemia, sarcopenia, anemia ferropriva, peri-treino, creatina, whey, vitamina D, ômega-3, hipotireoidismo, retorno pós-lesão, screening TCA, ergogênicos, gestação, SOP e interpretação de exames.",
        },
        slug: {
          type: "string",
          description: "Slug exato do protocolo (opcional, alternativa à query). Passe '_list' pra ver todos os slugs disponíveis e suas categorias.",
        },
      },
      required: [],
    },
  },
  async execute(input, _user, supabase) {
    const i = input as { query?: string; slug?: string };

    if (i.slug === "_list") {
      const all = listProtocols();
      return {
        result: JSON.stringify({
          status: "ok",
          total: all.length,
          protocols: all.map((p) => ({ slug: p.slug, title: p.title, category: p.category, level: p.level, tags: p.tags })),
          usage_hint: "Use slug pra recuperar o conteúdo completo de um protocolo específico.",
        }),
      };
    }

    if (i.slug) {
      const p = getProtocolBySlug(i.slug);
      if (!p) return { result: JSON.stringify({ status: "not_found", message: `Protocolo "${i.slug}" não encontrado. Use slug='_list' pra ver opções.` }) };
      return {
        result: JSON.stringify({
          status: "ok",
          slug: p.slug,
          title: p.title,
          category: p.category,
          tags: p.tags,
          level: p.level,
          sources: p.sources,
          content: p.body,
          citation_hint: "Cite ao usuário no formato (Autor, ano) ou nome da sociedade científica.",
        }),
      };
    }

    if (!i.query) {
      return { result: JSON.stringify({ status: "empty", message: "Passe `query` (termo de busca) OU `slug` (id exato) OU `slug='_list'` (listar todos)." }) };
    }

    // Busca semântica via pgvector (default). Encontra protocolos mesmo quando
    // o doctor usa termos diferentes dos que aparecem literalmente no .md.
    // Fallback automático pra keyword se OpenAI não está configurado ou índice
    // vazio (script de indexação ainda não rodou).
    const semanticMatches = await semanticSearchKnowledge(i.query, supabase, { threshold: 0.35, limit: 5 });

    if (semanticMatches && semanticMatches.length > 0) {
      const top = semanticMatches[0];
      const others = semanticMatches.slice(1).map((m) => ({ slug: m.slug, title: m.title, similarity: m.similarity.toFixed(3) }));
      // Recupera body completo do top match (chunk pode ser parcial)
      const fullProtocol = getProtocolBySlug(top.slug);
      return {
        result: JSON.stringify({
          status: "ok",
          search_method: "semantic_pgvector",
          primary_match: {
            slug: top.slug,
            title: top.title,
            category: top.category,
            tags: top.tags,
            level: top.level,
            sources: top.sources,
            similarity: top.similarity.toFixed(3),
            content: fullProtocol?.body ?? top.content,
          },
          other_matches: others,
          citation_hint: "Cite ao usuário no formato (Autor, ano) ou nome da sociedade científica retornados em `sources`.",
        }),
      };
    }

    // Fallback: busca keyword no MD bundle (sempre funciona, mesmo offline)
    const matches = searchProtocols(i.query, 5);
    if (matches.length === 0) {
      return { result: JSON.stringify({ status: "empty", message: `Sem protocolo encontrado pra "${i.query}". Tente termos genéricos ou slug='_list' pra ver tudo disponível.` }) };
    }

    const top = getProtocolBySlug(matches[0].slug);
    return {
      result: JSON.stringify({
        status: "ok",
        search_method: "keyword_fallback",
        primary_match: top ? {
          slug: top.slug,
          title: top.title,
          category: top.category,
          tags: top.tags,
          level: top.level,
          sources: top.sources,
          content: top.body,
        } : null,
        other_matches: matches.slice(1).map((p) => ({ slug: p.slug, title: p.title, category: p.category })),
        citation_hint: "Cite ao usuário no formato (Autor, ano) ou nome da sociedade científica retornados em `sources`.",
      }),
    };
  },
};

export const DISCOVERY_TOOLS: ApexTool[] = [buscarTutorial, consultarDiretriz];
