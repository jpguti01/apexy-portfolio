import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ProfessionalBadge } from './professional-badge';

interface Props {
  doctorName: string;
  doctorSlug: string | null;
  specialty: string | null;
  crn: string | null;
  tagline: string | null;
  avatarUrl: string | null;
}

function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'P'
  );
}

export function ProfessionalAuthorRail({
  doctorName,
  doctorSlug,
  specialty,
  crn,
  tagline,
  avatarUrl,
}: Props) {
  return (
    <aside className="apex-card p-4 sticky top-20 space-y-3 max-w-xs">
      <div className="flex items-center gap-3">
        {avatarUrl ? (

          <img
            src={avatarUrl}
            alt={doctorName}
            className="w-12 h-12 rounded-full object-cover"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-brand-primary-soft-15 flex items-center justify-center text-brand-primary font-bold">
            {getInitials(doctorName)}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{doctorName}</p>
          <ProfessionalBadge size="sm" />
        </div>
      </div>

      {(specialty || crn) && (
        <p className="text-xs text-text-muted">
          {[specialty, crn].filter(Boolean).join(' · ')}
        </p>
      )}

      {tagline && (
        <p className="text-xs text-text-primary leading-relaxed">{tagline}</p>
      )}

      {doctorSlug && (
        <Link
          href={`/nutricionistas/${doctorSlug}`}
          className="inline-flex items-center justify-center gap-1 w-full py-2 rounded-full bg-brand-primary text-bg-app text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Agendar consulta <ChevronRight size={14} />
        </Link>
      )}
    </aside>
  );
}
