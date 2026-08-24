import type { SupabaseClient } from '@supabase/supabase-js';
import { searchTutorials } from '@/lib/academy/search';

export type BuscarTutorialResult =
  | {
      found: true;
      kind: 'tutorial' | 'chapter';
      tutorial_slug: string;
      chapter_slug?: string;
      deep_link: string;
      title: string;
      duration_sec: number;
      preview_thumbnail?: string | null;
    }
  | {
      found: false;
      fallback_message: string;
    };

type Args = {
  supabase: SupabaseClient;
  query: string;
  currentRoute?: string | null;
  audience: 'patient' | 'doctor';
};

/**
 * Implementação core da tool `buscar_tutorial` do Apex.
 * Tenta keyword/route exato → semantic embedding → log gap em apex_audit.
 * Wrappers em `src/lib/apex/tools.ts` (patient) e `src/lib/apex/doctor/tools/*`
 * passam audience apropriada e adaptam ao formato de cada registry.
 */
export async function buscarTutorialCore({
  supabase,
  query,
  currentRoute,
  audience,
}: Args): Promise<BuscarTutorialResult> {
  const result = await searchTutorials({ supabase, query, currentRoute, audience });

  if (result && result.found) {
    return {
      found: true,
      kind: result.kind,
      tutorial_slug: result.tutorial_slug,
      chapter_slug: result.chapter_slug,
      deep_link: result.deep_link,
      title: result.title,
      duration_sec: result.duration_sec,
      preview_thumbnail: result.preview_thumbnail,
    };
  }

  // Layer 3 — log gap
  const sbAny = supabase as unknown as {
    from: (t: string) => { insert: (data: unknown) => Promise<{ error: unknown }> };
  };
  await sbAny
    .from('apex_audit')
    .insert({
      tool_name: 'buscar_tutorial',
      status: 'gap',
      payload: { query, current_route: currentRoute ?? null },
    })
    .catch(() => {
      // best-effort: don't fail the tool if audit table changed shape
    });

  return {
    found: false,
    fallback_message: 'Não encontrei vídeo específico — quer que eu te explique aqui mesmo?',
  };
}
