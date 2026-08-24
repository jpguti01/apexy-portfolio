import Link from 'next/link';
import { Lightbulb } from 'lucide-react';

interface Props {
  hint: { text: string; cta?: { label: string; href: string } } | null;
}

export function NextActionHint({ hint }: Props) {
  if (!hint) return null;
  return (
    <div className="apex-card p-3 flex items-start gap-3 border-l-2 border-brand-primary">
      <Lightbulb size={14} className="text-brand-primary flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-xs text-text-primary">{hint.text}</p>
        {hint.cta && (
          <Link href={hint.cta.href} className="text-xs text-brand-primary underline mt-1 inline-block">
            {hint.cta.label}
          </Link>
        )}
      </div>
    </div>
  );
}
