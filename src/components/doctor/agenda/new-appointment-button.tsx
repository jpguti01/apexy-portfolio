"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import {
  AppointmentCreateDialog,
  type AppointmentPatient,
} from "./appointment-create-dialog";

interface Props {
  doctorId: string | null;
  patients: AppointmentPatient[];
  todayStr: string;
}

export function NewAppointmentButton({ doctorId, patients, todayStr }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-input bg-brand-primary px-3 py-2 text-sm font-medium text-on-primary transition-opacity hover:opacity-90"
      >
        <Plus size={14} strokeWidth={2.5} />
        Nova consulta
      </button>

      <AppointmentCreateDialog
        open={open}
        onOpenChange={setOpen}
        doctorId={doctorId}
        patients={patients}
        todayStr={todayStr}
      />
    </>
  );
}
