import Link from 'next/link';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { SectionFrame } from '../../_components/section-frame';
import { PublicPreview } from '../../_components/public-preview';
import { PublicPreviewSticky } from '../../_components/public-preview-sticky';
import { TagsBlockWrapper } from './_tags-wrapper';
import { AlertTriangle } from 'lucide-react';

export default async function Page() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: doctor } = await supabase
    .from('doctors')
    .select('id, specialty')
    .eq('profile_id', profile.id)
    .maybeSingle();

  let availableTags: { slug: string; label: string; emoji: string | null }[] = [];
  let selectedSlugs: string[] = [];
  if (doctor?.id && doctor.specialty) {
    const { data: tags } = await admin
      .from('specialty_tags')
      .select('slug, label, emoji, sort_order')
      .eq('specialty', doctor.specialty)
      .order('sort_order', { ascending: true });
    availableTags = (tags ?? []).map((t) => ({ slug: t.slug, label: t.label, emoji: t.emoji ?? null }));

    const { data: selected } = await admin
      .from('doctor_tags')
      .select('specialty_tags!inner(slug)')
      .eq('doctor_id', doctor.id);
    type Row = { specialty_tags: { slug: string } | { slug: string }[] };
    const rows = (selected ?? []) as unknown as Row[];
    selectedSlugs = rows
      .map((r) => Array.isArray(r.specialty_tags) ? r.specialty_tags[0]?.slug : r.specialty_tags?.slug)
      .filter(Boolean) as string[];
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
      <div className="min-w-0">
        <PublicPreviewSticky />
        <SectionFrame
          title="Áreas de atuação"
          subtitle="Até 5 tags ajudam pacientes a te encontrarem"
        >
          {!doctor?.specialty ? (
            <div className="bg-amber-400/10 border border-amber-400/30 rounded-card p-4 text-sm">
              <p className="text-text-primary">Defina sua especialidade primeiro</p>
              <p className="text-text-muted text-[12px] mt-1">
                <Link href="/preferencias/perfil/identidade" className="text-brand-primary underline">
                  Ir pra Identidade
                </Link>
              </p>
            </div>
          ) : (
            <>
              <TagsBlockWrapper
                available={availableTags}
                selected={selectedSlugs}
              />
              <p className="inline-flex items-center gap-1.5 text-[11px] text-text-faint">
                <AlertTriangle className="size-3.5 text-amber-400" />
                Trocar especialidade reseta as tags atuais.{' '}
                <Link href="/preferencias/perfil/identidade" className="text-brand-primary underline">
                  Trocar especialidade
                </Link>
              </p>
            </>
          )}
        </SectionFrame>
      </div>
      <PublicPreview />
    </div>
  );
}
