'use client';

import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function CredentialActions({ credentialId }: { credentialId: string }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function decide(decision: 'verified' | 'rejected') {
    const notes = window.prompt(
      decision === 'verified'
        ? 'Registre como a credencial foi conferida (conselho, data e resultado):'
        : 'Informe o motivo da rejeição:',
    );
    if (!notes || notes.trim().length < 3) return;
    setSaving(true);
    const response = await fetch(`/api/admin/professional-credentials/${credentialId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, notes }),
    });
    setSaving(false);
    if (!response.ok) {
      window.alert('Não foi possível registrar a decisão.');
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-2 flex gap-2">
      <button
        type="button"
        title="Aprovar credencial"
        disabled={saving}
        onClick={() => decide('verified')}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-50"
      >
        <Check size={15} />
      </button>
      <button
        type="button"
        title="Rejeitar credencial"
        disabled={saving}
        onClick={() => decide('rejected')}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-500/40 text-red-400 hover:bg-red-500/10 disabled:opacity-50"
      >
        <X size={15} />
      </button>
    </div>
  );
}
