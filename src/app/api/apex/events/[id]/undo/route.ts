import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { undoAction } from '@/lib/apex-proactive/actions';

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  // Find the action linked to this event (action_id is unknown to client; only event_id is)
  const { data: action } = await supabase
    .from('apex_proactive_actions')
    .select('id')
    .eq('event_id', id)
    .is('undone_at', null)
    .maybeSingle();
  if (!action) {
    return NextResponse.json({ ok: false, error: 'no_action' }, { status: 404 });
  }

  const result = await undoAction(supabase, action.id);
  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }

  // Also dismiss the event (so the toast/card disappears)
  await supabase
    .from('apex_proactive_events')
    .update({ dismissed_at: new Date().toISOString(), status: 'dismissed' })
    .eq('id', id);

  return NextResponse.json({ ok: true });
}
