import Link from 'next/link'
import { Reveal } from '../primitives/reveal'

/**
 * CTA Final — fechamento. Pergunta provocativa, copy final, dois botoes
 * (cadastro grátis + falar com vendas) e disclaimer da forma de cobrança
 * (PIX, sem cartão recorrente no MVP).
 */
export function CtaFinalSection() {
  return (
    <section
      id="cta"
      className="px-6 md:px-12 py-32 md:py-44 border-t border-[var(--color-border)]"
    >
      <div className="max-w-3xl mx-auto text-center">
        <Reveal>
          <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted mb-6">
            Próximo passo
          </p>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="font-syne font-extrabold text-[44px] md:text-[80px] leading-[0.95]">
            Venda acompanhamento.{' '}
            <br />
            Entregue <span className="text-brand-primary">cuidado de verdade.</span>
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-8 max-w-xl mx-auto text-base md:text-lg text-text-muted leading-relaxed">
            Em poucos minutos você cria seu perfil, organiza sua oferta e começa a transformar
            consulta avulsa em uma experiência contínua para o paciente.
          </p>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="mt-10 flex flex-wrap gap-3 justify-center">
            <Link href="/login" className="apex-cta-pill apex-cta-pill-primary text-base">
              Criar meu perfil grátis →
            </Link>
            <a
              href="mailto:contato@apexy.com.br"
              className="inline-flex items-center justify-center h-12 px-6 rounded-pill border border-[var(--color-border)] text-base text-text-primary hover:bg-[var(--material-control)] transition-colors"
            >
              Falar com vendas
            </a>
          </div>
        </Reveal>
        <Reveal delay={0.2}>
          <p className="mt-7 font-mono text-[11px] text-text-muted">
            sem cartão recorrente · cobrança via PIX · cancele quando quiser
          </p>
        </Reveal>
      </div>
    </section>
  )
}
