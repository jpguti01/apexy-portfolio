import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { Json } from '@/types/database';

const BodySchema = z.object({
  rating: z.number().int().min(1).max(5),
  category: z.enum(['geral', 'bug', 'sugestao', 'elogio']).default('geral'),
  message: z.string().trim().min(1).max(2000),
  improvement: z.string().trim().max(2000).optional(),
  context: z.unknown().optional(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'invalid_body', issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();

  const { data, error } = await supabase
    .from('feedbacks')
    .insert({
      user_id: user.id,
      profile_id: profile?.id ?? null,
      rating: parsed.data.rating,
      category: parsed.data.category,
      message: parsed.data.message,
      improvement: parsed.data.improvement?.length ? parsed.data.improvement : null,
      context: (parsed.data.context ?? null) as Json | null,
    })
    .select('id')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id });
}
