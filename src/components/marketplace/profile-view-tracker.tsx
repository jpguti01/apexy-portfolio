"use client";
import { useEffect, useRef } from "react";

interface Props {
  doctorId: string;
}

/** Dispara POST /api/doctors/[id]/view ao montar. Throttle de 1h é server-side. */
export function ProfileViewTracker({ doctorId }: Props) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    fetch(`/api/doctors/${doctorId}/view`, { method: "POST" }).catch(() => {});
  }, [doctorId]);
  return null;
}
