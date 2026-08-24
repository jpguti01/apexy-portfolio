import { Sparkles, Lock } from "lucide-react";
import { AdminChat } from "@/components/apex/admin-chat";

export function ChatCockpit() {
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles size={12} className="text-[var(--color-primary)]" />
          <h2 className="text-xs uppercase tracking-wider text-[var(--color-muted)]">
            Apex Admin
          </h2>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg2)] text-[9px] uppercase tracking-wider text-[var(--color-muted)]">
            <Lock size={9} />
            Privado
          </span>
        </div>
        <div className="text-[10px] text-[var(--color-muted)]">
          <kbd className="px-1.5 py-0.5 rounded bg-[var(--color-bg2)] border border-[var(--color-border)] font-mono">
            Ctrl + J
          </kbd>
          <span className="ml-1.5">pra expandir</span>
        </div>
      </div>
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6">
        <AdminChat variant="inline" />
      </div>
      <p className="text-[10px] text-[var(--color-muted)] mt-2 px-1">
        Chat operacional do João. Isolado dos agentes Apex dos especialistas.
      </p>
    </section>
  );
}
