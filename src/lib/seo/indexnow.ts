/**
 * IndexNow protocol — protocolo aberto pra notificar search engines
 * (Bing, Yandex, Seznam, IndexNow consortium) sobre URLs novas ou
 * atualizadas.
 *
 * Por que importa:
 *  Sem IndexNow, novo blog post leva 1-7 dias pra Bing descobrir via
 *  sitemap crawl. Com IndexNow, Bing rastreia em minutos.
 *
 * Como funciona:
 *  1. Gera-se uma "chave" secreta (string aleatoria)
 *  2. Expoe a chave em https://apexy.app/<chave>.txt (prova de propriedade)
 *  3. POST pra https://api.indexnow.org/indexnow com URLs novas
 *  4. Search engines verificam a chave e indexam
 *
 * Setup:
 *  1. ENV var INDEXNOW_KEY (qualquer string 8-128 chars alfanumericos)
 *  2. Rota /<INDEXNOW_KEY>.txt serve a propria chave
 *  3. Helper notifyIndexNow(urls) chama o protocolo
 *
 * Quando chamar:
 *  - Apos publicar novo blog post (manual ou via script)
 *  - Apos atualizar pagina importante (/sobre, /imprensa, etc)
 *  - Apos novo doctor/profissional ser publicado no marketplace
 *
 * Docs: https://www.indexnow.org/
 */

import { SITE_URL } from "./site";

export function getIndexNowKey(): string | null {
  return process.env.INDEXNOW_KEY?.trim() || null;
}

export type IndexNowResult = {
  ok: boolean;
  notifiedCount: number;
  status?: number;
  responseBody?: string;
  errorMessage?: string;
};

/**
 * Notifica IndexNow endpoint sobre URLs novas/atualizadas.
 * Retorna detalhes pra debug (status code + body) em caso de falha.
 *
 * Best-effort: nao throw em caso de erro pra nao quebrar fluxos de
 * publicacao. Logs warning.
 */
export async function notifyIndexNow(urls: string[]): Promise<IndexNowResult> {
  const key = getIndexNowKey();
  if (!key) {
    return { ok: false, notifiedCount: 0, errorMessage: "INDEXNOW_KEY nao setado" };
  }

  if (urls.length === 0) {
    return { ok: false, notifiedCount: 0, errorMessage: "Sem URLs pra notificar" };
  }

  // Normaliza URLs pra absolute
  const fullUrls = urls.map((u) =>
    u.startsWith("http") ? u : `${SITE_URL}${u.startsWith("/") ? "" : "/"}${u}`,
  );

  const host = new URL(SITE_URL).host;

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({
        host,
        key,
        // IndexNow valida URLs apenas no MESMO path level (ou abaixo) do
        // keyLocation. Pra cobrir URLs em qualquer path do site, key file
        // precisa estar no root: /<key>.txt. Next.js rewrite (next.config.ts)
        // mapeia /<key>.txt → /api/indexnow-key sem conflitar com [handle].
        keyLocation: `${SITE_URL}/${key}.txt`,
        urlList: fullUrls,
      }),
    });

    const responseBody = await res.text().catch(() => "");

    if (res.status === 200 || res.status === 202) {
      console.log(`[indexnow] notified ${fullUrls.length} URL(s) — status ${res.status}`);
      return {
        ok: true,
        notifiedCount: fullUrls.length,
        status: res.status,
        responseBody,
      };
    }

    console.warn(`[indexnow] non-success status: ${res.status} body: ${responseBody}`);
    return {
      ok: false,
      notifiedCount: 0,
      status: res.status,
      responseBody,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.warn("[indexnow] notify failed:", errorMessage);
    return { ok: false, notifiedCount: 0, errorMessage };
  }
}
