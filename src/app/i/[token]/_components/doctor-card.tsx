import Image from "next/image";

interface Props {
  name: string;
  avatarUrl: string | null;
  specialty: string;
  registration: string | null;
}

function initialsOf(name: string): string {
  return (
    name
      .split(" ")
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "?"
  );
}

export function DoctorCard({ name, avatarUrl, specialty, registration }: Props) {
  return (
    <div className="mt-10 flex flex-col items-center">
      <div className="w-24 h-24 rounded-full overflow-hidden bg-brand-primary flex items-center justify-center">
        {avatarUrl ? (
          <Image
            src={avatarUrl}
            alt={name}
            width={96}
            height={96}
            className="object-cover"
          />
        ) : (
          <span className="text-3xl font-bold text-white">{initialsOf(name)}</span>
        )}
      </div>
      <p className="font-syne font-bold text-text-primary mt-3 text-base">{name}</p>
      <p className="text-xs text-text-muted mt-0.5">
        {specialty}
        {registration ? ` · ${registration}` : ""}
      </p>
    </div>
  );
}
