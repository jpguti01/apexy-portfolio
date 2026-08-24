import Link from "next/link";
import type { DoctorListItem } from "@/lib/marketplace/queries";
import { TrustTierBadge } from "@/components/trust/trust-tier-badge";
import type { Tier } from "@/lib/trust/types";

export function DoctorCard({ doctor, trustTier }: { doctor: DoctorListItem; trustTier?: Tier }) {
  const name = doctor.profile_name ?? "Nutricionista";
  const photo = doctor.settings_photo_url ?? doctor.profile_avatar_url ?? null;
  const bio = doctor.settings_bio?.slice(0, 140) ?? "";
  const price = doctor.settings_price_primeira_consulta;
  const modeLabel =
    doctor.public_consultation_mode === "online" ? "Online"
    : doctor.public_consultation_mode === "presencial" ? "Presencial"
    : "Online e presencial";

  return (
    <Link
      href={`/nutricionistas/${doctor.public_slug}`}
      className="relative block rounded-cardLg border border-[var(--color-border)] bg-[var(--color-bg2)] p-5 hover:border-brand-primary-soft-40 transition-colors"
    >
      {trustTier && trustTier !== "unranked" && (
        <div className="absolute right-2 top-2">
          <TrustTierBadge tier={trustTier} size="xs" />
        </div>
      )}
      <div className="flex gap-4">
        <div className="size-16 rounded-full bg-[var(--material-control)] overflow-hidden shrink-0 border border-[var(--color-hairline)]">
          { }
          {photo && <img src={photo} alt={name} className="size-full object-cover" />}
        </div>
        <div className="min-w-0">
          <h3 className="font-syne text-base font-extrabold text-text-primary truncate">{name}</h3>
          <p className="text-xs text-text-muted">{modeLabel}{doctor.public_city ? ` · ${doctor.public_city}` : ""}</p>
          {bio && <p className="text-sm text-text-muted mt-2 line-clamp-2">{bio}</p>}
          {price && (
            <p className="mt-3 text-sm font-syne font-bold text-brand-primary">
              R$ {Number(price).toFixed(2).replace(".", ",")} <span className="text-text-muted font-normal">por consulta</span>
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
