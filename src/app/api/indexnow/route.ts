import { NextResponse } from "next/server";
import { notifyIndexNow, getIndexNowKey } from "@/lib/seo/indexnow";

/**
 * Endpoint pra triggerar notificacao IndexNow.
 *
 * URL: POST https://apexy.app/api/indexnow
 * Body: { "urls": ["/blog/foo", "/sobre"], "secret": "<INDEXNOW_KEY>" }
 *
 * Protected: require secret no body que bate com INDEXNOW_KEY (mesma
 * chave que serve como key file).
 *
 * Uso tipico:
 *  - Script post-deploy: notify das URLs novas
 *  - Webhook ao publicar novo blog post
 *  - Manual via curl quando precisa forçar
 *
 * Tambem expoe GET pra ver status e listar URLs notificadas recentes
 * (debug — sem autenticacao requerida pra GET basico).
 */

export const runtime = "nodejs";

export async function GET() {
  const key = getIndexNowKey();
  return NextResponse.json({
    configured: Boolean(key),
    keyFilePath: key ? `/${key}.txt` : null,
    endpoint: "POST /api/indexnow with body { urls: string[], secret: string }",
    docs: "https://www.indexnow.org/",
  });
}

export async function POST(req: Request) {
  const key = getIndexNowKey();
  if (!key) {
    return NextResponse.json(
      { error: "IndexNow nao configurado. Setar INDEXNOW_KEY na Vercel." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body invalido (esperado JSON)." }, { status: 400 });
  }

  const { urls, secret } = body as { urls?: unknown; secret?: unknown };

  if (typeof secret !== "string" || secret !== key) {
    return NextResponse.json({ error: "Secret invalido." }, { status: 401 });
  }

  if (!Array.isArray(urls) || urls.length === 0) {
    return NextResponse.json(
      { error: "urls deve ser array nao-vazio de strings." },
      { status: 400 },
    );
  }

  const validUrls = urls.filter((u): u is string => typeof u === "string");
  if (validUrls.length === 0) {
    return NextResponse.json({ error: "Nenhuma URL valida." }, { status: 400 });
  }

  const result = await notifyIndexNow(validUrls);

  return NextResponse.json({
    version: "v2",
    success: result.ok,
    notifiedCount: result.notifiedCount,
    totalRequested: validUrls.length,
    status: result.status ?? null,
    responseBody: result.responseBody ?? null,
    errorMessage: result.errorMessage ?? null,
  });
}
