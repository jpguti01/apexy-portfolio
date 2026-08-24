/**
 * Loader de protocolos clínicos.
 *
 * Os protocolos são pre-bundlados em build-time pelo script
 * `scripts/build-knowledge-bundle.mjs` que gera `_bundle.ts` com o array
 * exportado. Isso resolve dois problemas:
 *
 *  1. Em Vercel runtime serverless, `process.cwd()` NÃO é a raiz do projeto
 *     — usar `fs.readdirSync` ali falha em produção.
 *  2. Cold start lê os arquivos só na primeira vez? Não, em serverless cada
 *     cold start é instância nova. Pre-bundling evita 23 file reads.
 *
 * A busca semântica via pgvector NÃO depende desse loader — chunks já estão
 * no Postgres. Esse loader serve só pra listProtocols(), getProtocolBySlug()
 * e fallback keyword da tool consultar_diretriz quando semantic falha.
 */

import { PROTOCOLS_BUNDLE } from "./_bundle";

export interface ProtocolMeta {
  slug: string;
  title: string;
  category: string;
  tags: string[];
  level: "alto" | "moderado" | "consenso";
  sources: string[];
}

export interface Protocol extends ProtocolMeta {
  body: string;
}

export function listProtocols(): ProtocolMeta[] {
  return PROTOCOLS_BUNDLE.map(({ slug, title, category, tags, level, sources }) => ({
    slug, title, category, tags, level, sources,
  }));
}

export function getProtocolBySlug(slug: string): Protocol | undefined {
  return PROTOCOLS_BUNDLE.find((p) => p.slug === slug);
}

/**
 * Busca grosseira por título/tags/categoria — case-insensitive, todos os termos
 * presentes (AND). Suficiente como fallback enquanto a busca semântica (pgvector
 * + embeddings) é o caminho principal.
 */
export function searchProtocols(query: string, limit = 5): ProtocolMeta[] {
  const terms = query.toLowerCase().split(/\s+/).filter((t) => t.length >= 2);
  if (terms.length === 0) return PROTOCOLS_BUNDLE.slice(0, limit).map(stripBody);
  const scored = PROTOCOLS_BUNDLE.map((p) => {
    const haystack = `${p.title} ${p.tags.join(" ")} ${p.category}`.toLowerCase();
    const matches = terms.filter((t) => haystack.includes(t)).length;
    return { p, score: matches };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => stripBody(s.p));
}

function stripBody(p: Protocol): ProtocolMeta {
  return {
    slug: p.slug,
    title: p.title,
    category: p.category,
    tags: p.tags,
    level: p.level,
    sources: p.sources,
  };
}
