import { Reveal } from '../primitives/reveal'

/**
 * Manifesto — argumento central. Headline com 3 termos riscados e a virada
 * para acompanhamento continuo. 3 itens detalham os 3 vetores de valor:
 * tempo, pacientes e resultados.
 */
export function ManifestoSection() {
  return (
    <section
      id="manifesto"
      className="px-6 md:px-12 py-24 md:py-36 border-t border-[var(--color-border)]"
    >
      <Reveal>
        <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted mb-6">
          Manifesto
        </p>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="font-syne font-extrabold text-[36px] md:text-[64px] leading-[0.98]">
          <span className="line-through text-text-faint">Planilha</span>.{' '}
          <span className="line-through text-text-faint">WhatsApp</span>.{' '}
          <br />
          <span className="line-through text-text-faint">PDF avulso</span>.{' '}
          <br />
          Paciente não paga por arquivo.
          {' '}
          <br />
          <span className="text-brand-primary italic font-semibold">Paga por acompanhamento.</span>
        </h2>
      </Reveal>

      <div className="mt-16 md:mt-24 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10">
        {ITEMS.map((item, i) => (
          <Reveal key={item.num} delay={0.1 + i * 0.08}>
            <article className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brand-primary">
                {item.num}
              </p>
              <h3 className="font-syne font-bold text-xl leading-tight text-text-primary">
                {item.title}
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">{item.body}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

const ITEMS = [
  {
    num: '01 / Tempo',
    title: 'Menos tarefa solta. Mais cuidado acontecendo.',
    body: 'Cobranças, lembretes, follow-ups, anamneses, transcrições e conteúdo entram em uma fila de IA. Você revisa o que importa e mantém seu jeito de atender.',
  },
  {
    num: '02 / Pacientes',
    title: 'Pacientes certos chegam com contexto.',
    body: 'O paciente responde um quiz rápido. A Apexy entende objetivo, rotina e urgência, e aproxima quem combina de verdade com seu método.',
  },
  {
    num: '03 / Resultados',
    title: 'Você percebe o risco antes do paciente sumir.',
    body: 'Check-ins, refeições, sono, wearables e histórico viram alertas simples. Você intervém no momento certo, com dados na mão e cuidado humano na ponta.',
  },
] as const
