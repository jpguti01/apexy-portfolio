import { NextResponse } from "next/server";
import { getIndexNowKey } from "@/lib/seo/indexnow";

/**
 * Serve a IndexNow key em texto puro pra prova de propriedade do dominio.
 *
 * URL: https://apexy.app/api/indexnow-key
 *
 * IndexNow permite keyLocation customizado (nao precisa ser /<key>.txt no
 * root). Como ja temos catch-all [handle] no root que poderia conflitar,
 * usamos /api/indexnow-key e configuramos keyLocation no helper.
 *
 * Spec: https://www.indexnow.org/documentation
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const key = getIndexNowKey();
  if (!key) {
    return new NextResponse("Not configured", { status: 404 });
  }

  return new NextResponse(key, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
