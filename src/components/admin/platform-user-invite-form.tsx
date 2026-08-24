"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { UserPlus } from "lucide-react";
import {
  invitePlatformUser,
  type AdminFormState,
} from "@/app/(admin)/configuracoes/actions";

const initialState: AdminFormState = { status: "idle", message: "" };

function InviteButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center gap-2 rounded-input bg-brand-primary px-4 py-2.5 text-sm font-medium text-on-primary disabled:opacity-60"
    >
      <UserPlus size={16} aria-hidden="true" />
      {pending ? "Enviando..." : "Enviar convite"}
    </button>
  );
}

export function PlatformUserInviteForm() {
  const [state, action] = useActionState(invitePlatformUser, initialState);
  return (
    <form action={action} className="grid gap-4 rounded-card border border-[var(--color-border)] bg-surface p-5 sm:grid-cols-2">
      <label className="space-y-1 text-xs text-text-muted">
        Nome completo
        <input name="name" required minLength={2} className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary" />
      </label>
      <label className="space-y-1 text-xs text-text-muted">
        E-mail
        <input name="email" type="email" required className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary" />
      </label>
      <label className="space-y-1 text-xs text-text-muted">
        Telefone
        <input name="phone" className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary" />
      </label>
      <label className="space-y-1 text-xs text-text-muted">
        Perfil de acesso
        <select name="role" defaultValue="patient" className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary">
          <option value="patient">Paciente</option>
          <option value="doctor">Profissional</option>
          <option value="admin">Administrador</option>
        </select>
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <InviteButton />
        {state.message && (
          <p role="status" className={state.status === "error" ? "text-xs text-red-400" : "text-xs text-brand-primary"}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
