import { GymNovoForm } from "./form";

export default function NovaGymPage() {
  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-semibold mb-2">Nova academia</h1>
      <p className="text-[var(--color-muted)] text-sm mb-8">
        Cria a academia e manda o convite pro dono via WhatsApp. Link válido 7 dias.
      </p>
      <GymNovoForm />
    </div>
  );
}
