import Link from 'next/link';
import { Star, MapPin, Briefcase, ChevronRight } from 'lucide-react';
import { TryBeforeYouBuyButton } from './try-before-button';

interface Props {
  rank: number;
  score: number;
  reason: string;
  briefId?: string | null;
  doctor: {
    id: string;
    name: string;
    slug: string;
    photo: string | null;
    tagline: string | null;
    years: number | null;
    price_first_cents: number | null;
    city: string | null;
  };
}

function getInitials(name: string): string {
  return name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'P';
}

export function MatchResultCard({ rank, score, reason, briefId, doctor }: Props) {
  return (
    <article className="apex-card p-4 flex gap-3 items-start">
      <div className="flex-shrink-0 relative">
        {doctor.photo ? (

          <img src={doctor.photo} alt="" className="w-16 h-16 rounded-full object-cover" />
        ) : (
          <div className="w-16 h-16 rounded-full bg-brand-primary-soft-15 flex items-center justify-center text-brand-primary font-bold">
            {getInitials(doctor.name)}
          </div>
        )}
        <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-brand-primary text-bg-app text-[10px] font-bold flex items-center justify-center">
          #{rank}
        </span>
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold truncate">{doctor.name}</h3>
          <div className="inline-flex items-center gap-0.5 text-[10px] text-brand-primary font-medium flex-shrink-0">
            <Star size={10} fill="currentColor" /> {score}
          </div>
        </div>
        {doctor.tagline && <p className="text-xs text-text-muted line-clamp-1">{doctor.tagline}</p>}
        <p className="text-xs text-text-primary leading-relaxed">{reason}</p>
        <div className="flex items-center gap-3 text-[10px] text-text-muted pt-1">
          {doctor.years && <span className="inline-flex items-center gap-0.5"><Briefcase size={9} /> {doctor.years} anos</span>}
          {doctor.city && <span className="inline-flex items-center gap-0.5"><MapPin size={9} /> {doctor.city}</span>}
          {doctor.price_first_cents && (
            <span>R$ {(doctor.price_first_cents / 100).toFixed(0)}</span>
          )}
        </div>
        <div className="flex items-center gap-4 mt-2">
          <Link
            href={`/nutricionistas/${doctor.slug}?utm_source=matchmaking`}
            className="inline-flex items-center text-xs text-brand-primary"
          >
            Ver perfil <ChevronRight size={12} />
          </Link>
          <TryBeforeYouBuyButton doctorId={doctor.id} briefId={briefId ?? null} />
        </div>
      </div>
    </article>
  );
}
