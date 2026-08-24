'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar } from 'lucide-react';

interface Props {
  href: string;
  doctorName: string;
}

export function StickyCta({ href, doctorName }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      // Mostra após 400px de scroll
      setVisible(window.scrollY > 400);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      className={`md:hidden fixed bottom-0 inset-x-0 p-3 bg-[var(--material-card)] backdrop-blur-md border-t border-[var(--color-border)] z-40 transition-transform ${
        visible ? 'translate-y-0' : 'translate-y-full'
      }`}
      aria-hidden={!visible}
    >
      <Link
        href={href}
        className="w-full py-3 rounded-full bg-brand-primary text-bg-app font-semibold inline-flex items-center justify-center gap-2"
      >
        <Calendar size={16} /> Agendar com {doctorName}
      </Link>
    </div>
  );
}
