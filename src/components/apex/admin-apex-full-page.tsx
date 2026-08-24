import { Sparkles, Lock, Keyboard } from "lucide-react";
import { AdminChat } from "./admin-chat";

interface Props {
  adminName: string;
}

export function AdminApexFullPage({ adminName }: Props) {
  const firstName = adminName.split(" ")[0];
  return (
    // Trava ao viewport (descontando o p-8 do (admin)/layout main = 4rem).
    // Layout flex column: header + footer shrink-0, chat ocupa flex-1 com
    // overflow interno do AdminChat scrollando só o feed de mensagens.
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto w-full">
      {/* Header — não cresce */}
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 shrink-0 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 text-[10px] uppercase tracking-[0.16em] font-semibold text-[var(--color-primary)]">
              <Sparkles size={11} />
              Apex Admin
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg2)] text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
              <Lock size={10} />
              Privado
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-semibold leading-tight">
            Oi, <span className="text-[var(--color-primary)]">{firstName}</span>.
          </h1>
          <p className="text-[var(--color-muted)] text-xs md:text-sm mt-1 max-w-2xl">
            Seu copiloto operacional. Conversa exclusiva — só você vê.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--color-muted)] shrink-0">
          <Keyboard size={13} />
          <kbd className="px-1.5 py-0.5 rounded bg-[var(--color-bg2)] border border-[var(--color-border)] font-mono text-[10px]">
            Ctrl + J
          </kbd>
        </div>
      </header>

      {/* Chat container — preenche o restante. min-h-0 é crítico pro flex
          permitir overflow interno em vez de stretch externo. */}
      <div className="flex-1 min-h-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)]/40 p-4 md:p-6">
        <AdminChat variant="fullpage" />
      </div>

      {/* Footnote — não cresce */}
      <div className="text-[10px] text-[var(--color-muted)] flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0 pt-3">
        <span className="inline-flex items-center gap-1">
          <Lock size={9} />
          Exclusivo
        </span>
        <span>·</span>
        <span>
          Auditoria filtrada por seu <code>profile_id</code> no <code>apex_audit</code>
        </span>
        <span>·</span>
        <span>Tools: alertas, pulso, eventos, academias, follow-up, relatório semanal</span>
      </div>
    </div>
  );
}
