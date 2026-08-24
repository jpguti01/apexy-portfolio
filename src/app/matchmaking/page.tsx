import type { Metadata } from 'next';
import { MatchForm } from '@/components/matchmaking/match-form';

export const metadata: Metadata = {
  title: 'Encontre seu profissional ideal | Apex',
  description: 'Apex IA recomenda os 5 profissionais que mais combinam com seu objetivo. Grátis, sem cadastro.',
};

export default function MatchmakingPage() {
  return (
    <main className="min-h-screen bg-app-bg text-text-primary">
      <div className="max-w-xl mx-auto px-4 py-10">
        <header className="mb-6">
          <h1 className="text-3xl font-bold">Encontre seu profissional ideal</h1>
          <p className="text-text-muted mt-2 text-sm">
            Apex IA analisa seu objetivo e recomenda os 5 profissionais que mais combinam com você.
            Grátis, sem cadastro.
          </p>
        </header>
        <MatchForm />
      </div>
    </main>
  );
}
