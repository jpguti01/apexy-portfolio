'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BrainCircuit,
  Check,
  Dumbbell,
  FileCheck2,
  HeartPulse,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
  X,
} from 'lucide-react';
import { ScreenShell } from './screen-shell';

interface Props {
  onAccept: () => void | Promise<void>;
  onBack?: () => void;
  stepIndex: number;
  totalSteps: number;
}

type LegalDocument = 'terms' | 'privacy';

const SECURITY_ITEMS = [
  {
    icon: LockKeyhole,
    title: 'Criptografia em trânsito e repouso',
    body: 'Conexões protegidas por HTTPS e dados armazenados com controles de segurança.',
  },
  {
    icon: UserRoundCheck,
    title: 'Acesso restrito ao seu cuidado',
    body: 'Você e o especialista vinculado acessam apenas as informações necessárias.',
  },
  {
    icon: FileCheck2,
    title: 'Controle previsto pela LGPD',
    body: 'Exporte, corrija ou solicite a exclusão dos seus dados pela área da conta.',
  },
] as const;

const VALUE_ITEMS = [
  {
    icon: HeartPulse,
    title: 'Perfil metabólico',
    body: 'Estimativas energéticas baseadas nos dados que você informar.',
  },
  {
    icon: Dumbbell,
    title: 'Treino mais adequado',
    body: 'Foco corporal, experiência e restrições considerados no plano.',
  },
  {
    icon: BrainCircuit,
    title: 'Nutrição contextual',
    body: 'Preferências, alergias e rotina entram na construção do plano.',
  },
] as const;

export function ConsentScreen({ onAccept, onBack, stepIndex, totalSteps }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [legalDocument, setLegalDocument] = useState<LegalDocument | null>(null);

  async function accept() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onAccept();
    } catch {
      setError('Não foi possível registrar seu consentimento. Tente novamente.');
      setSubmitting(false);
    }
  }

  return (
    <>
      <ScreenShell
        onBack={onBack}
        stepIndex={stepIndex}
        totalSteps={totalSteps}
        size="wide"
      >
        <div className="mx-auto w-full max-w-5xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-brand-primary">
              <ShieldCheck size={20} aria-hidden />
              <span className="font-syne text-xs font-extrabold uppercase">Apexy Performance</span>
            </div>
            <Link
              href="/ajuda"
              className="text-xs font-semibold text-text-muted transition hover:text-brand-primary"
            >
              Suporte e ajuda
            </Link>
          </div>

          <header className="mb-6 max-w-3xl">
            <p className="mb-2 text-xs font-bold uppercase text-brand-primary">Bem-vindo à Apexy</p>
            <h1 className="heading-card text-3xl md:text-4xl">
              Sua saúde em primeiro lugar. Seus dados sob seu controle.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-text-muted md:text-base">
              Antes de montar seu plano, veja como protegemos seus dados e por que cada
              informação melhora a segurança das recomendações.
            </p>
          </header>

          <div className="border border-border-subtle bg-app-bg2/65 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.28)] md:p-6 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)] lg:gap-7">
            <section aria-labelledby="privacy-commitment-title">
              <div className="mb-5">
                <p className="label-eyebrow mb-1 flex items-center gap-2 text-brand-primary">
                  <LockKeyhole size={14} aria-hidden />
                  Compromisso de privacidade
                </p>
                <h2 id="privacy-commitment-title" className="text-xl font-bold text-text-primary">
                  Segurança clara, sem letras miúdas
                </h2>
              </div>

              <div className="divide-y divide-border-subtle">
                {SECURITY_ITEMS.map(({ icon: Icon, title, body }) => (
                  <div key={title} className="flex gap-3 py-4 first:pt-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
                      <Icon size={18} aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-text-primary">{title}</h3>
                      <p className="mt-1 text-xs leading-5 text-text-muted">{body}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 border-l-2 border-brand-primary bg-brand-primary/[0.045] px-3 py-3">
                <p className="text-xs leading-5 text-text-muted">
                  A Apexy não vende seus dados. Operadores de infraestrutura, pagamento,
                  comunicação e IA recebem somente o necessário para prestar o serviço.
                </p>
              </div>
            </section>

            <section
              aria-labelledby="unlocks-title"
              className="mt-6 border-t border-border-subtle pt-5 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0"
            >
              <p className="label-eyebrow mb-1 flex items-center gap-2 text-brand-primary">
                <Sparkles size={14} aria-hidden />
                O que você desbloqueia
              </p>
              <h2 id="unlocks-title" className="text-xl font-bold text-text-primary">
                Um plano que começa por você
              </h2>

              <div className="mt-4 space-y-3">
                {VALUE_ITEMS.map(({ icon: Icon, title, body }) => (
                  <div key={title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-primary text-on-primary">
                      <Check size={15} strokeWidth={3} aria-hidden />
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-bold text-text-primary">
                        <Icon size={15} className="text-brand-primary" aria-hidden />
                        {title}
                      </p>
                      <p className="mt-0.5 text-xs leading-5 text-text-muted">{body}</p>
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-6 text-xs leading-5 text-text-muted">
                Ao continuar, você autoriza o tratamento dos dados de saúde informados para
                personalizar sua experiência e concorda com nossos{' '}
                <button
                  type="button"
                  onClick={() => setLegalDocument('terms')}
                  className="font-semibold text-brand-primary underline underline-offset-2"
                >
                  Termos de Serviço
                </button>{' '}
                e a{' '}
                <button
                  type="button"
                  onClick={() => setLegalDocument('privacy')}
                  className="font-semibold text-brand-primary underline underline-offset-2"
                >
                  Política de Privacidade
                </button>
                .
              </p>

              {error && (
                <p role="alert" className="mt-3 text-sm text-danger">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={accept}
                disabled={submitting}
                className="btn-primary sticky bottom-4 z-20 mt-4 inline-flex items-center justify-center gap-2 shadow-[0_12px_35px_rgba(212,245,106,0.18)] lg:static"
              >
                {submitting ? 'Registrando consentimento...' : 'Concordar e começar mapeamento'}
                {!submitting && <ArrowRight size={18} aria-hidden />}
              </button>
            </section>
          </div>
        </div>
      </ScreenShell>

      <LegalDrawer
        document={legalDocument}
        onClose={() => setLegalDocument(null)}
      />
    </>
  );
}

interface LegalDrawerProps {
  document: LegalDocument | null;
  onClose: () => void;
}

function LegalDrawer({ document: legalDocument, onClose }: LegalDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!legalDocument) return;
    const previousOverflow = documentElementStyle('overflow');
    document.documentElement.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [legalDocument, onClose]);

  const isPrivacy = legalDocument === 'privacy';
  const title = isPrivacy ? 'Privacidade em linguagem clara' : 'Termos em linguagem clara';

  return (
    <AnimatePresence>
      {legalDocument && (
        <motion.div
          className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-drawer-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l border-border-subtle bg-app-bg2 shadow-[-30px_0_80px_rgba(0,0,0,0.45)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-border-subtle px-5 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase text-brand-primary">
                  Transparência Apexy
                </p>
                <h2 id="legal-drawer-title" className="mt-1 text-lg font-bold text-text-primary">
                  {title}
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle text-text-muted transition hover:border-brand-primary/40 hover:text-brand-primary"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              {isPrivacy ? <PrivacySummary /> : <TermsSummary />}
            </div>

            <div className="border-t border-border-subtle p-5">
              <Link
                href={isPrivacy ? '/legal/privacidade' : '/legal/termos'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 w-full items-center justify-center rounded-card border border-brand-primary/35 text-sm font-semibold text-brand-primary transition hover:bg-brand-primary/[0.07]"
              >
                Ler documento completo em nova aba
              </Link>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PrivacySummary() {
  return (
    <div className="space-y-6 text-sm leading-6 text-text-muted">
      <LegalSection title="O que coletamos">
        Cadastro, dados físicos e de saúde informados por você, objetivos, check-ins,
        conversas necessárias ao serviço e dados técnicos de acesso.
      </LegalSection>
      <LegalSection title="Como usamos">
        Para criar e ajustar planos, permitir acompanhamento, operar pagamentos,
        proteger a conta e cumprir obrigações legais.
      </LegalSection>
      <LegalSection title="Com quem compartilhamos">
        Especialistas vinculados ao seu cuidado e operadores essenciais de infraestrutura,
        pagamentos, comunicação e IA. Não vendemos dados pessoais.
      </LegalSection>
      <LegalSection title="Seus direitos">
        Você pode acessar, exportar, corrigir e solicitar a exclusão dos dados, além de
        gerenciar consentimentos opcionais na área da conta.
      </LegalSection>
      <LegalSection title="Segurança">
        Aplicamos criptografia em trânsito e repouso, autenticação, controle de acesso por
        perfil e registros de auditoria.
      </LegalSection>
    </div>
  );
}

function TermsSummary() {
  return (
    <div className="space-y-6 text-sm leading-6 text-text-muted">
      <LegalSection title="O que é a Apexy">
        Uma plataforma de saúde, nutrição, treino e performance com ferramentas digitais,
        especialistas e suporte por IA.
      </LegalSection>
      <LegalSection title="Responsabilidade da conta">
        Mantenha seus dados corretos e proteja seu acesso. Fraude, abuso e acesso não
        autorizado podem levar ao bloqueio da conta.
      </LegalSection>
      <LegalSection title="Limites do serviço">
        A plataforma apoia sua jornada, mas não substitui avaliação ou atendimento de
        profissionais habilitados quando necessários.
      </LegalSection>
      <LegalSection title="Planos e pagamentos">
        Serviços pagos seguem as condições apresentadas no checkout, na assinatura e na
        legislação aplicável.
      </LegalSection>
      <LegalSection title="Privacidade e exclusão">
        O tratamento de dados segue a Política de Privacidade e você pode solicitar a
        exclusão da conta pelos canais indicados.
      </LegalSection>
    </div>
  );
}

function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="font-bold text-text-primary">{title}</h3>
      <p className="mt-1">{children}</p>
    </section>
  );
}

function documentElementStyle(property: 'overflow'): string {
  if (typeof document === 'undefined') return '';
  return document.documentElement.style[property];
}
