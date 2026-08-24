"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, User, Sparkles } from "lucide-react";
import { createGymWithOwnerInvite } from "./actions";

const GYM_NAME_EXAMPLES = [
  "Academia Forma Vila Madalena",
  "Smart Body Fitness Center",
  "CrossFit Praia Grande",
  "Studio Equilíbrio Pilates",
  "Hammer Strength Tatuapé",
  "Iron Gym Mooca",
  "Movimento Funcional Lapa",
  "Performance Sports Club",
];

function pickPlaceholder(): string {
  return GYM_NAME_EXAMPLES[Math.floor(Math.random() * GYM_NAME_EXAMPLES.length)];
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

const BR_STATES = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

export function GymNovoForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [namePlaceholder] = useState(pickPlaceholder);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  // Auto-slug enquanto o usuário digita o nome (até ele editar o slug manualmente)
  function onNameChange(v: string) {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
  }

  return (
    <form
      action={(formData) => {
        setError(null);
        startTransition(async () => {
          const result = await createGymWithOwnerInvite(formData);
          if (result.error) {
            setError(result.error);
          } else {
            router.push("/admin/gyms?invited=" + encodeURIComponent(result.gymName ?? ""));
          }
        });
      }}
      className="space-y-6"
    >
      {/* ─── Seção 1: Sobre a academia ─── */}
      <section className="space-y-4">
        <SectionTitle icon={Building2} title="Sobre a academia" subtitle="Dados públicos que o dono vê no app" />

        <Field
          name="name"
          label="Nome da academia"
          required
          placeholder={namePlaceholder}
          hint="Como aparece no app dos membros. Ex: 'Academia Forma Vila Madalena', 'CrossFit Praia Grande'."
          value={name}
          onChange={onNameChange}
          autoFocus
        />

        <Field
          name="slug"
          label="URL"
          required
          prefix="apexy.app/g/"
          placeholder="academia-forma"
          hint="Identificador único na URL. Auto-gerado a partir do nome (você pode editar)."
          value={slug}
          onChange={(v) => {
            setSlugTouched(true);
            setSlug(slugify(v));
          }}
        />

        <div className="grid grid-cols-3 gap-3">
          <Field name="city" label="Cidade" required placeholder="São Paulo" className="col-span-2" />
          <SelectField name="state" label="UF" required options={BR_STATES} />
        </div>
      </section>

      {/* ─── Seção 2: Sobre o dono ─── */}
      <section className="space-y-4 pt-6 border-t border-[var(--color-border)]/50">
        <SectionTitle icon={User} title="Sobre o dono" subtitle="Quem recebe o convite no WhatsApp" />

        <Field
          name="ownerName"
          label="Nome completo do dono"
          required
          placeholder="Ex: Carlos Mendes"
          hint="O dono real, não a empresa. Aparece no início do WhatsApp ('Oi Carlos!')."
        />

        <Field
          name="ownerPhone"
          label="Telefone do dono (WhatsApp)"
          required
          placeholder="(11) 99876-5432"
          hint="Formato BR. Link de claim vai pra este número. Use o seu pra teste."
        />
      </section>

      {/* Preview do WhatsApp */}
      {name && (
        <WhatsAppPreview gymName={name || "Academia X"} />
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full md:w-auto px-6 py-3 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] font-semibold disabled:opacity-50 hover:opacity-90 transition-opacity"
      >
        {pending ? "Enviando convite..." : "Criar academia + enviar convite"}
      </button>

      <p className="text-xs text-[var(--color-muted)]">
        Link de claim válido por <strong>7 dias</strong>. Se vencer, dá pra reenviar em <code>/admin/gyms</code>.
      </p>
    </form>
  );
}

function SectionTitle({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: typeof Building2;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-bg2)] border border-[var(--color-border)] mt-0.5">
        <Icon size={16} className="text-[var(--color-primary)]" />
      </div>
      <div>
        <div className="font-semibold text-[var(--color-text)]">{title}</div>
        <div className="text-xs text-[var(--color-muted)] mt-0.5">{subtitle}</div>
      </div>
    </div>
  );
}

interface FieldProps {
  name: string;
  label: string;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  prefix?: string;
  className?: string;
  maxLength?: number;
  value?: string;
  onChange?: (v: string) => void;
  autoFocus?: boolean;
}

function Field({
  name,
  label,
  required,
  hint,
  placeholder,
  prefix,
  className,
  maxLength,
  value,
  onChange,
  autoFocus,
}: FieldProps) {
  return (
    <label className={"block " + (className ?? "")}>
      <div className="text-sm font-medium text-[var(--color-text)] mb-1.5">
        {label}
        {required && <span className="text-[var(--color-primary)] ml-1">*</span>}
      </div>
      <div className="relative flex">
        {prefix && (
          <span className="inline-flex items-center px-3 rounded-l-lg bg-[var(--color-bg2)] border border-r-0 border-[var(--color-border)] text-xs text-[var(--color-muted)]">
            {prefix}
          </span>
        )}
        <input
          name={name}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
          autoFocus={autoFocus}
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          className={
            "w-full px-3 py-2.5 bg-[var(--color-bg2)] border border-[var(--color-border)] text-[var(--color-text)] placeholder:text-[var(--color-muted)]/50 focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all " +
            (prefix ? "rounded-r-lg" : "rounded-lg")
          }
        />
      </div>
      {hint && <div className="text-xs text-[var(--color-muted)] mt-1.5">{hint}</div>}
    </label>
  );
}

function SelectField({
  name,
  label,
  required,
  options,
}: {
  name: string;
  label: string;
  required?: boolean;
  options: string[];
}) {
  return (
    <label className="block">
      <div className="text-sm font-medium text-[var(--color-text)] mb-1.5">
        {label}
        {required && <span className="text-[var(--color-primary)] ml-1">*</span>}
      </div>
      <select
        name={name}
        required={required}
        defaultValue=""
        className="w-full px-3 py-2.5 rounded-lg bg-[var(--color-bg2)] border border-[var(--color-border)] text-[var(--color-text)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
      >
        <option value="" disabled>
          UF
        </option>
        {options.map((uf) => (
          <option key={uf} value={uf}>
            {uf}
          </option>
        ))}
      </select>
    </label>
  );
}

function WhatsAppPreview({ gymName }: { gymName: string }) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg2)]/50 p-4">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles size={14} className="text-[var(--color-primary)]" />
        <span className="text-xs uppercase tracking-wider text-[var(--color-muted)] font-semibold">
          Prévia do WhatsApp
        </span>
      </div>
      <div className="rounded-lg bg-green-950/30 border border-green-900/40 p-3 text-sm text-[var(--color-text)]/90 font-mono leading-relaxed">
        <div>Oi [primeiro nome]!</div>
        <div className="mt-1.5">
          Aqui é o João da Apexy — sua academia <strong className="text-[var(--color-primary)]">{gymName}</strong> tá pronta no sistema.
        </div>
        <div className="mt-1.5">Define sua senha aqui e já vê o painel:</div>
        <div className="text-[var(--color-primary)]/80 break-all">apexy.app/gym/claim/...</div>
        <div className="mt-1.5 text-[var(--color-muted)]">Link válido por 7 dias.</div>
      </div>
    </div>
  );
}
