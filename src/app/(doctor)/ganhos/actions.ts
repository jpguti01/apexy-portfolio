"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requirePortal } from "@/lib/auth/require";
import { untyped } from "@/lib/supabase/untyped";

const EXPENSE_CATEGORIES = new Set([
  "operacao",
  "marketing",
  "impostos",
  "equipe",
  "equipamentos",
  "software",
  "outros",
]);

const EXPENSE_RECURRENCES = new Set(["avulsa", "mensal", "anual"]);

function parseMoney(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const normalized = value.trim().replace(/\./g, "").replace(",", ".");
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100) / 100;
}

export async function createFinanceExpenseAction(formData: FormData) {
  const { profile } = await requirePortal("doctor");
  const supabase = await createClient();

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (!doctor?.id) return;

  const name = String(formData.get("name") ?? "").trim().slice(0, 120);
  const categoryRaw = String(formData.get("category") ?? "operacao");
  const recurrenceRaw = String(formData.get("recurrence") ?? "avulsa");
  const amount = parseMoney(formData.get("amount"));
  const expenseDate = String(formData.get("expense_date") ?? "").trim();

  if (name.length < 2 || amount === null) return;

  const category = EXPENSE_CATEGORIES.has(categoryRaw) ? categoryRaw : "operacao";
  const recurrence = EXPENSE_RECURRENCES.has(recurrenceRaw) ? recurrenceRaw : "avulsa";

  await untyped(supabase).from("doctor_finance_expenses").insert({
    doctor_id: doctor.id,
    name,
    category,
    recurrence,
    amount,
    expense_date: expenseDate || new Date().toISOString().slice(0, 10),
    status: "paga",
  });

  revalidatePath("/ganhos");
}
