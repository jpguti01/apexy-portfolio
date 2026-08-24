import { Reveal } from '../primitives/reveal'

/**
 * Stats — quatro numeros chave. Mistura de valores numericos (animados
 * com count-up quando entram na viewport) e tags qualitativas como
 * "Beta" e "PIX". Em Fase 4 os numericos viram queries reais ao DB.
 */
interface StatItem {
  /** Numero pra animar (count-up) ou null se for label estatica. */
  numeric?: { value: number; suffix?: string; decimals?: number }
  /** Texto curto exibido em vez do numero. */
  label?: string
  caption: string
  hint?: string
}

import { CountUp } from '../primitives/count-up'

const STATS: StatItem[] = [
  {
    label: 'Beta',
    caption: 'Profissionais ativos',
    hint: 'Acesso por convite enquanto estamos em beta',
  },
  {
    numeric: { value: 10, suffix: '+' },
    caption: 'Wearables integrados',
    hint: 'Apple Health, Oura, Whoop, Garmin via Apexy Connect',
  },
  {
    label: 'PIX',
    caption: 'Cobranças instantâneas',
    hint: 'AbacatePay com webhook em tempo real',
  },
  {
    numeric: { value: 5 },
    label: 'min',
    caption: 'Tempo médio de cadastro',
    hint: 'Verificação manual no MVP',
  },
]

export function StatsSection() {
  return (
    <section className="px-6 md:px-12 py-24 md:py-36 border-t border-[var(--color-border)]">
      <div className="text-center mb-12 md:mb-16">
        <Reveal>
          <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted mb-6">
            Em números
          </p>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="font-syne font-extrabold text-[36px] md:text-[56px] leading-[0.98]">
            Mais estrutura para crescer{' '}
            <br />
            sem perder <span className="text-brand-primary italic font-semibold">proximidade.</span>
          </h2>
        </Reveal>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {STATS.map((stat, i) => (
          <Reveal key={stat.caption} delay={i * 0.08}>
            <article className="rounded-cardLg border border-[var(--color-border)] bg-[var(--material-card)] p-6 md:p-8 text-center h-full">
              <p className="font-syne font-extrabold text-[44px] md:text-[64px] leading-none text-brand-primary">
                {stat.numeric ? (
                  <>
                    <CountUp
                      to={stat.numeric.value}
                      decimals={stat.numeric.decimals}
                      suffix={stat.numeric.suffix}
                    />
                    {stat.label && (
                      <span className="text-base md:text-xl text-text-muted font-medium ml-1">
                        {stat.label}
                      </span>
                    )}
                  </>
                ) : (
                  stat.label
                )}
              </p>
              <p className="mt-3 text-xs md:text-sm font-medium text-text-primary">{stat.caption}</p>
              {stat.hint && (
                <p className="mt-1.5 text-[11px] text-text-muted leading-relaxed">{stat.hint}</p>
              )}
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
