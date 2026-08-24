interface Props {
  name: string;
  birthDate: string | null;
  heightCm: number | null;
  currentWeightKg: number | null;
  goal: string | null;
}

function calcAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function calcBMI(weightKg: number, heightCm: number): string {
  const bmi = weightKg / (heightCm / 100) ** 2;
  return bmi.toFixed(1);
}

export function BiometricProfileCard({ name, birthDate, heightCm, currentWeightKg, goal }: Props) {
  const age = birthDate ? calcAge(birthDate) : null;
  const bmi = currentWeightKg && heightCm ? calcBMI(currentWeightKg, heightCm) : null;

  const stats = [
    { label: "Peso atual", value: currentWeightKg ? `${currentWeightKg} kg` : "—" },
    { label: "Altura", value: heightCm ? `${heightCm} cm` : "—" },
    { label: "Idade", value: age ? `${age} anos` : "—" },
    { label: "IMC", value: bmi ?? "—" },
  ];

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
      <p className="text-sm font-semibold text-text-primary mb-1">{name}</p>
      {goal && <p className="text-xs text-text-muted mb-4">{goal}</p>}
      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ label, value }) => (
          <div key={label} className="bg-[var(--material-card)] rounded-lg p-3">
            <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">{label}</p>
            <p className="text-base font-bold text-text-primary">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
