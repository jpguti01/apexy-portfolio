import Link from 'next/link'
import { ApexyWordmark } from '@/components/brand/apexy-logo'
import { ManifestoSection } from './sections/manifesto'
import { HowItWorksSection } from './sections/how-it-works'
import { ApexOsSection } from './sections/apex-os'
import { DemoPinnedSection } from './sections/demo-pinned'
import { CalculatorSection } from './sections/calculator'
import { CompareSection } from './sections/compare'
import { StatsSection } from './sections/stats'
import { CtaFinalSection } from './sections/cta-final'

/**
 * Landing publica do Apexy — entrega progressiva em 4 fases:
 *  Fase 1: scaffold minimo (nav + hero + footer)
 *  Fase 2 (atual): secoes estaticas (manifesto, how, OS, compare, stats, CTA)
 *  Fase 3: interatividade (scroll, calc, demo pinned, parallax)
 *  Fase 4: conteudo honesto (numeros reais, reviews do DB)
 *
 * Server Component por padrao. Sub-secoes que precisam de state (ex:
 * calc com sliders, demo pinned) viram 'use client' isoladamente quando
 * entrarem em Fase 3.
 */
export function Landing() {
  return (
    <>
      <LandingNav />
      <main>
        <LandingHero />
        <ManifestoSection />
        <HowItWorksSection />
        <ApexOsSection />
        <DemoPinnedSection />
        <CalculatorSection />
        <CompareSection />
        <StatsSection />
        <CtaFinalSection />
      </main>
      <LandingFooter />
    </>
  )
}

function LandingNav() {
  return (
    <nav
      className="fixed top-0 inset-x-0 z-50 px-6 md:px-12 py-5 flex items-center justify-between border-b border-transparent backdrop-blur-md"
      style={{ background: 'color-mix(in oklab, var(--color-bg) 70%, transparent)' }}
    >
      <a href="#" className="inline-flex items-center" aria-label="Apexy">
        <ApexyWordmark size="sm" />
      </a>
      <div className="hidden md:flex items-center gap-7 text-sm text-text-muted">
        <a href="#manifesto" className="hover:text-text-primary transition-colors">Manifesto</a>
        <a href="#how" className="hover:text-text-primary transition-colors">Como funciona</a>
        <a href="#os" className="hover:text-text-primary transition-colors">Apex OS</a>
        <a href="#calc" className="hover:text-text-primary transition-colors">Receita</a>
        <Link href="/en" className="hover:text-text-primary transition-colors">English</Link>
      </div>
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="hidden sm:inline-flex items-center px-3.5 py-2 text-sm text-text-muted hover:text-text-primary transition-colors"
        >
          Entrar
        </Link>
        <a href="#cta" className="apex-cta-pill apex-cta-pill-primary text-sm">
          Começar →
        </a>
      </div>
    </nav>
  )
}

function LandingHero() {
  return (
    <section className="relative min-h-screen flex items-center px-6 md:px-12 pt-32 pb-16">
      <div className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] font-bold rounded-full px-2.5 py-1 bg-brand-primary-soft-15 text-brand-primary border border-brand-primary-soft-30"
          >
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand-primary" />
            Beta aberto · vagas limitadas
          </span>
          <p className="font-syne text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted">
            Para nutricionistas, personal trainers, médicos
          </p>
        </div>
        <h1 className="font-syne font-extrabold text-[44px] md:text-[72px] leading-[0.95]">
          Atenda mais.{' '}
          <br />
          <span className="text-transparent" style={{ WebkitTextStroke: '1.5px var(--color-text)' }}>
            Trabalhe
          </span>{' '}
          <span className="text-brand-primary">menos.</span>
        </h1>
        <p className="mt-7 text-base md:text-lg text-text-muted leading-relaxed max-w-xl">
          Apexy transforma sua consulta em acompanhamento recorrente: agenda, cobrança, lembretes,
          prontuário, conteúdo e entrada de novos pacientes trabalhando juntos, com IA sempre sob
          sua revisão.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <a href="#cta" className="apex-cta-pill apex-cta-pill-primary">
            Criar meu perfil em 5min
          </a>
          <a
            href="#how"
            className="inline-flex items-center justify-center h-10 px-5 rounded-pill border border-[var(--color-border)] text-sm text-text-primary hover:bg-[var(--material-control)] transition-colors"
          >
            Ver como funciona ↓
          </a>
        </div>
      </div>
    </section>
  )
}

function LandingFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="px-6 md:px-12 pt-16 pb-10 border-t border-[var(--color-border)]">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-10">
        <div className="col-span-2 md:col-span-2">
          <div className="inline-flex items-center" aria-label="Apexy">
            <ApexyWordmark size="sm" />
          </div>
          <p className="mt-4 text-xs text-text-muted leading-relaxed max-w-xs">
            A plataforma para vender acompanhamento, atender melhor e crescer sem perder proximidade.
          </p>
        </div>
        <div>
          <h5 className="font-syne text-[11px] font-bold uppercase tracking-[0.16em] text-text-muted mb-4">
            Produto
          </h5>
          <ul className="space-y-2 text-xs">
            <li><a href="#os" className="text-text-primary hover:text-brand-primary transition-colors">Apex OS</a></li>
            <li><a href="#how" className="text-text-primary hover:text-brand-primary transition-colors">Como funciona</a></li>
            <li><a href="#calc" className="text-text-primary hover:text-brand-primary transition-colors">Calculadora</a></li>
            <li><Link href="/nutricionistas" className="text-text-primary hover:text-brand-primary transition-colors">Marketplace</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="font-syne text-[11px] font-bold uppercase tracking-[0.16em] text-text-muted mb-4">
            Empresa
          </h5>
          <ul className="space-y-2 text-xs">
            <li><Link href="/sobre" className="text-text-primary hover:text-brand-primary transition-colors">Sobre</Link></li>
            <li><Link href="/contato" className="text-text-primary hover:text-brand-primary transition-colors">Contato</Link></li>
            <li><Link href="/imprensa" className="text-text-primary hover:text-brand-primary transition-colors">Imprensa</Link></li>
            <li><Link href="/blog" className="text-text-primary hover:text-brand-primary transition-colors">Blog</Link></li>
            <li><Link href="/en" className="text-text-primary hover:text-brand-primary transition-colors">English</Link></li>
            <li><Link href="/legal/privacidade" className="text-text-primary hover:text-brand-primary transition-colors">Privacidade</Link></li>
            <li><Link href="/legal/termos" className="text-text-primary hover:text-brand-primary transition-colors">Termos</Link></li>
          </ul>
        </div>
      </div>
      <div className="mt-12 pt-6 border-t border-[var(--color-border)] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <p className="text-[11px] text-text-muted">
          © {year} Apexy · Plataforma em beta · números são estimativas até completarmos o lançamento
        </p>
        <p className="font-mono text-[10px] text-text-faint">
          {process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'dev'}
        </p>
      </div>
    </footer>
  )
}

