import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export const metadata: Metadata = {
  title: "Apex pra academias — Reduza o churn em 15-35%",
  description:
    "O Apex é o app que sua academia oferece de graça pros membros — treino, nutrição e IA. Membro engajado fica.",
};

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "5500000000000";
const WA_TEXT = encodeURIComponent("Oi, quero conhecer o Apex pra academias.");

export default function AcademiasPage() {
  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <SiteHeader active="academias" />
      <main className="max-w-5xl mx-auto px-6 pt-32 pb-16 md:pb-24">
      {/* Hero */}
      <section className="text-center mb-20">
        <div className="inline-block px-3 py-1 rounded-full border border-[var(--color-border)] text-xs uppercase tracking-wider text-[var(--color-muted)] mb-6">
          Apex pra academias
        </div>
        <h1 className="text-4xl md:text-6xl font-semibold tracking-tight mb-6 leading-[1.1]">
          Reduza o churn da sua academia em{" "}
          <span className="text-[var(--color-primary)]">15-35%</span>.
        </h1>
        <p className="text-lg md:text-xl text-[var(--color-muted)] max-w-2xl mx-auto mb-10">
          O Apex é o app que sua academia oferece de graça pros membros — treino, nutrição e IA.
          Membro engajado fica.
        </p>
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${WA_TEXT}`}
          className="inline-block px-8 py-4 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] font-medium text-lg hover:opacity-90 transition"
        >
          Falar pelo WhatsApp
        </a>
        <div className="text-sm text-[var(--color-muted)] mt-4">
          Sem compromisso. 3 meses de piloto gratuito.
        </div>
      </section>

      {/* Benefits */}
      <section className="grid md:grid-cols-3 gap-6 mb-20">
        <Benefit
          title="App grátis pros membros"
          body="Treino, nutri, acompanhamento — direto no celular. Você dá de presente. A IA gera os planos básicos automaticamente."
        />
        <Benefit
          title="Personal da casa em destaque"
          body="Seus personals aparecem como preferidos no app dos alunos. Ganham comissão extra. Ficam mais tempo na sua academia."
        />
        <Benefit
          title="Dashboard de retenção"
          body="Quantos membros usam o app. Quanto isso reduz cancelamento. Direto pro WhatsApp ou e-mail toda semana."
        />
      </section>

      {/* How it works */}
      <section className="rounded-2xl border border-[var(--color-border)] p-8 md:p-12 text-center mb-20">
        <div className="text-sm uppercase tracking-wider text-[var(--color-muted)] mb-3">
          Como funciona
        </div>
        <h2 className="text-2xl md:text-3xl font-semibold mb-8">3 passos pra começar</h2>
        <div className="grid md:grid-cols-3 gap-6 text-left">
          <Step n="1" title="Você manda mensagem">
            Conversa rápida no WhatsApp. Mostro a demo, vejo se faz sentido.
          </Step>
          <Step n="2" title="Eu provisiono a academia">
            Você recebe um link no WhatsApp. Define sua senha em 30 segundos.
          </Step>
          <Step n="3" title="Importa os membros">
            CSV da sua planilha ou exportação do Pacto. Em minutos seus alunos têm app.
          </Step>
        </div>
      </section>

      {/* CTA bottom */}
      <section className="text-center">
        <h2 className="text-2xl md:text-3xl font-semibold mb-4">Quer ver funcionando?</h2>
        <p className="text-[var(--color-muted)] mb-8 max-w-xl mx-auto">
          Mando demo de 30min na sua tela. Você decide depois se faz sentido.
        </p>
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${WA_TEXT}`}
          className="inline-block px-8 py-4 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] font-medium text-lg hover:opacity-90 transition"
        >
          Falar pelo WhatsApp
        </a>
      </section>

      </main>
      <SiteFooter />
    </div>
  );
}

function Benefit({ title, body }: { title: string; body: string }) {
  return (
    <div className="p-6 rounded-xl border border-[var(--color-border)]">
      <div className="text-lg font-semibold mb-2">{title}</div>
      <div className="text-sm text-[var(--color-muted)] leading-relaxed">{body}</div>
    </div>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-3xl font-semibold text-[var(--color-primary)] mb-2">{n}</div>
      <div className="font-medium mb-1">{title}</div>
      <div className="text-sm text-[var(--color-muted)]">{children}</div>
    </div>
  );
}
