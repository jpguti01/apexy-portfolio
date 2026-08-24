"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ShareCardModal } from "@/components/patient/share/share-card-modal";
import type { ShareCardInput } from "@/lib/share-card";

interface Props {
  completionId: string;
  patientName: string;
  patientHandle?: string | null;
  patientAvatarUrl?: string | null;
  workoutTitle: string;
}

export function AutoShareTrigger(props: Props) {
  const search = useSearchParams();
  const [input, setInput] = useState<Omit<ShareCardInput, "pumpShotDataUrl"> | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (search.get("share") !== "1") return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/share-card/build-input", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completionId: props.completionId }),
        });
        if (!res.ok || cancelled) return;
        const payload = await res.json();
        if (cancelled) return;
        setInput({
          patientName: props.patientName,
          patientHandle: props.patientHandle,
          patientAvatarUrl: props.patientAvatarUrl,
          workoutTitle: props.workoutTitle,
          date: new Date(),
          durationMin: payload.durationMin,
          totalVolumeKg: payload.totalVolumeKg,
          exercisesCount: payload.exercisesCount,
          exercises: payload.exercises,
          highlight: payload.highlight,
          hr: payload.hr,
        });
        setOpen(true);
      } catch (e) {
        console.error("auto-share build failed", e);
      }
    })();
    return () => { cancelled = true; };
  }, [search, props.completionId, props.patientName, props.patientHandle, props.patientAvatarUrl, props.workoutTitle]);

  if (!input) return null;
  return <ShareCardModal open={open} onClose={() => setOpen(false)} input={input} />;
}
