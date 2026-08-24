import { createClient } from '@/lib/supabase/server';
import { requirePortal } from '@/lib/auth/require';
import { SectionFrame } from '../../_components/section-frame';
import { PrecosForm } from './_form';
import { PriceBenchmarkCard } from './_benchmark-card';

export default async function Page() {
  const { profile } = await requirePortal('doctor');
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from('doctors').select('id').eq('profile_id', profile.id).maybeSingle();
  const { data: settings } = doctor
    ? await supabase
        .from('doctor_settings')
        .select('price_primeira_consulta, price_retorno, price_reagendamento')
        .eq('doctor_id', doctor.id)
        .maybeSingle()
    : { data: null };
  const initial = {
    primeira: settings?.price_primeira_consulta ?? null,
    retorno: settings?.price_retorno ?? null,
    reagendamento: settings?.price_reagendamento ?? null,
  };

  return (
    <SectionFrame
      title="Preços"
      subtitle="Valores sugeridos ao agendar consultas"
    >
      <PrecosForm initial={initial} />

      <div className="bg-[var(--material-card)] border border-[var(--color-hairline)] rounded-input px-4 py-3">
        <p className="text-[12px] text-text-muted">
          A comissão da plataforma é{' '}
          <span className="text-text-primary font-medium">15%</span> sobre o valor recebido.
          Numa consulta de R$200, você recebe R$170.
        </p>
      </div>

      <PriceBenchmarkCard initial={initial} />
    </SectionFrame>
  );
}
