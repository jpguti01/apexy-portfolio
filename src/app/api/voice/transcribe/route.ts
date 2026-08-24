// src/app/api/voice/transcribe/route.ts
//
// Proxy pro OpenAI Whisper API. Esconde key, valida user, rate-limit suave.
// Recebe multipart com `audio` (WebM/Opus de até ~60s) e retorna { transcript }.

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 30;
export const runtime = "nodejs";

const OPENAI_URL = "https://api.openai.com/v1/audio/transcriptions";
const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5MB ≈ 60s WebM/Opus

export async function POST(req: NextRequest): Promise<NextResponse> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "missing_openai_key" }, { status: 500 });
  }

  const form = await req.formData();
  const audio = form.get("audio");
  if (!(audio instanceof Blob)) {
    return NextResponse.json({ error: "missing_audio_field" }, { status: 400 });
  }
  if (audio.size === 0) {
    return NextResponse.json({ error: "empty_audio" }, { status: 400 });
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json({ error: "audio_too_large" }, { status: 413 });
  }

  // Repassa pro Whisper
  const upstream = new FormData();
  upstream.append("file", audio, "voice.webm");
  upstream.append("model", "whisper-1");
  upstream.append("language", "pt");
  upstream.append("response_format", "json");
  // temperatura 0 pra reduzir variação
  upstream.append("temperature", "0");

  try {
    const res = await fetch(OPENAI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: upstream,
    });

    if (!res.ok) {
      const errBody = await res.text();
      return NextResponse.json(
        { error: "whisper_failed", status: res.status, detail: errBody.slice(0, 500) },
        { status: 502 },
      );
    }

    const data = (await res.json()) as { text?: string };
    const transcript = (data.text ?? "").trim();
    if (!transcript) {
      return NextResponse.json({ error: "empty_transcript" }, { status: 400 });
    }

    return NextResponse.json({ transcript });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "transcribe_error", detail: msg }, { status: 500 });
  }
}
