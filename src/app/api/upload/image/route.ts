import { type NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ALLOWED_BUCKETS = ["blog-images", "portfolio-images", "review-images"] as const;
type Bucket = (typeof ALLOWED_BUCKETS)[number];
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

function isAllowedBucket(b: string): b is Bucket {
  return (ALLOWED_BUCKETS as readonly string[]).includes(b);
}

export async function POST(request: NextRequest) {
  // review-images permite anônimo (form via token); outros buckets exigem login.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Invalid form-data" }, { status: 400 }); }

  const bucket = String(form.get("bucket") ?? "");
  const file = form.get("file");
  if (!isAllowedBucket(bucket)) {
    return NextResponse.json({ error: "Bucket inválido" }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Arquivo ausente" }, { status: 400 });
  }
  if (!ALLOWED_MIME.includes(file.type)) {
    return NextResponse.json({ error: "Formato não suportado (use JPG, PNG ou WEBP)" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Arquivo muito grande (máx 5MB)" }, { status: 400 });
  }
  if (bucket !== "review-images" && !user) {
    return NextResponse.json({ error: "Login necessário" }, { status: 401 });
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${user?.id ?? "public"}/${randomUUID()}.${ext}`;

  const admin = createAdminClient();
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await admin.storage.from(bucket).upload(path, buffer, {
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    console.error("[upload]", error);
    return NextResponse.json({ error: "Falha no upload" }, { status: 500 });
  }

  const { data: pub } = admin.storage.from(bucket).getPublicUrl(path);
  return NextResponse.json({ ok: true, url: pub.publicUrl, path });
}
