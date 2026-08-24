"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Save } from "lucide-react";
import {
  saveClinicSettings,
  type AdminFormState,
} from "@/app/(admin)/configuracoes/actions";

export type ClinicSettings = {
  name: string;
  specialty: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
};

const initialState: AdminFormState = { status: "idle", message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-input bg-brand-primary py-2.5 text-sm font-medium text-on-primary transition-opacity disabled:opacity-60"
    >
      <Save size={16} aria-hidden="true" />
      {pending ? "Salvando..." : "Salvar configurações"}
    </button>
  );
}

export function ClinicSettingsForm({ initial }: { initial: ClinicSettings }) {
  const [state, action] = useActionState(saveClinicSettings, initialState);
  const fields: ReadonlyArray<{
    key: keyof ClinicSettings;
    label: string;
    placeholder: string;
    required?: boolean;
    type?: "email" | "text";
  }> = [
    { key: "name", label: "Nome da clínica", placeholder: "Apexy", required: true },
    { key: "specialty", label: "Especialidade", placeholder: "Nutrição e performance" },
    { key: "address", label: "Endereço", placeholder: "Rua, número, bairro - Cidade/UF" },
    { key: "phone", label: "Telefone", placeholder: "(11) 99999-9999" },
    { key: "email", label: "E-mail", placeholder: "contato@clinica.com.br", type: "email" },
  ];

  return (
    <form action={action} className="space-y-4 rounded-card border border-[var(--color-border)] bg-surface p-5">
      {fields.map(({ key, label, placeholder, ...field }) => (
        <div key={key}>
          <label htmlFor={`clinic-${key}`} className="mb-1 block text-xs text-text-muted">
            {label}
          </label>
          <input
            id={`clinic-${key}`}
            name={key}
            type={field.type ?? "text"}
            required={field.required}
            defaultValue={initial[key] ?? ""}
            placeholder={placeholder}
            className="w-full rounded-input border border-[var(--color-border)] bg-background px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-white/20 focus:outline-none"
          />
        </div>
      ))}

      <SubmitButton />
      {state.message && (
        <p role="status" className={state.status === "error" ? "text-xs text-red-400" : "text-xs text-brand-primary"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
