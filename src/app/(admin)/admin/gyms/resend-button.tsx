"use client";

import { useState, useTransition } from "react";
import { resendOwnerInvite } from "./actions";

export function ResendInviteButton({ gymId }: { gymId: string }) {
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState(false);

  return (
    <button
      type="button"
      disabled={pending || done}
      onClick={() =>
        startTransition(async () => {
          const r = await resendOwnerInvite(gymId);
          if (!r.error) setDone(true);
        })
      }
      className="px-3 py-1.5 rounded-md border border-[var(--color-border)] text-xs hover:bg-[var(--color-bg2)] disabled:opacity-50"
    >
      {pending ? "Enviando..." : done ? "Reenviado ✓" : "Reenviar convite"}
    </button>
  );
}
