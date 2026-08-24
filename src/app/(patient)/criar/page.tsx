import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Video } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { HandlePicker } from '@/components/catalog/HandlePicker';

export const dynamic = 'force-dynamic';

export default async function CriarPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/criar');
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single();
  if (!profile) redirect('/login');

  const { data: creator } = await supabase
    .from('creator_profiles')
    .select('handle')
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!creator) return <HandlePicker />;

  return (
    <div className="max-w-md mx-auto p-6 space-y-6">
      <header>
        <p className="text-[12px] text-text-muted font-syne">@{creator.handle}</p>
        <h1 className="font-syne font-extrabold text-2xl text-text-primary mt-1">
          Publicar no catálogo
        </h1>
        <p className="text-[13px] text-text-muted mt-1">Escolha o tipo de conteúdo.</p>
      </header>

      <div className="grid grid-cols-1 gap-3">
        <Link
          href="/criar/publicar/video"
          className="group overflow-hidden bg-app-bg2 border border-border-subtle rounded-card hover:border-brand-primary transition-colors"
        >
          <div className="relative h-36 overflow-hidden bg-black">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(210,255,77,0.34),transparent_34%),linear-gradient(135deg,rgba(212,245,106,0.22),rgba(124,58,237,0.22),rgba(0,0,0,0.94))]" />
            <div className="absolute inset-0 grid place-items-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-brand-primary ring-1 ring-white/20 transition-transform group-hover:scale-105">
                <Video size={28} />
              </span>
            </div>
            <div className="absolute bottom-4 left-4 right-4">
              <span className="inline-flex rounded-full bg-brand-primary px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-bg-app">
                Pulse
              </span>
            </div>
          </div>
          <div className="p-4">
            <p className="font-syne font-bold text-text-primary">Vídeo curto</p>
            <p className="text-[12px] text-text-muted">
              Execução, rotina ou dica rápida para aparecer no feed vertical da comunidade.
            </p>
          </div>
        </Link>

        <Link
          href="/criar/publicar/recipe"
          className="group overflow-hidden bg-app-bg2 border border-border-subtle rounded-card hover:border-brand-primary transition-colors"
        >
          <div className="relative h-36 overflow-hidden bg-black">
            <Image
              src="/visuals/creator-recipe.webp"
              alt=""
              fill
              sizes="(min-width: 768px) 448px, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_32%,rgba(0,0,0,0.78)_100%)]" />
            <div className="absolute left-4 top-4 h-2 w-2 rounded-full bg-brand-primary shadow-[0_0_18px_rgba(212,245,106,0.8)]" />
          </div>
          <div className="p-4">
            <p className="font-syne font-bold text-text-primary">Receita</p>
            <p className="text-[12px] text-text-muted">
              Macros, ingredientes e passo a passo com acabamento de catálogo.
            </p>
          </div>
        </Link>
        <Link
          href="/criar/publicar/workout"
          className="group overflow-hidden bg-app-bg2 border border-border-subtle rounded-card hover:border-brand-primary transition-colors"
        >
          <div className="relative h-36 overflow-hidden bg-black">
            <Image
              src="/visuals/creator-workout.webp"
              alt=""
              fill
              sizes="(min-width: 768px) 448px, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_32%,rgba(0,0,0,0.78)_100%)]" />
            <div className="absolute left-4 top-4 h-2 w-2 rounded-full bg-brand-primary shadow-[0_0_18px_rgba(212,245,106,0.8)]" />
          </div>
          <div className="p-4">
            <p className="font-syne font-bold text-text-primary">Treino</p>
            <p className="text-[12px] text-text-muted">Exercícios, séries e duração com visual de programa premium.</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
