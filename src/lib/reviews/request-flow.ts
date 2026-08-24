import 'server-only';
import { randomUUID } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { sendReviewRequest } from '@/lib/email/client';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://apexy.app';
const REVIEW_WINDOW_DAYS = 30;

type Admin = SupabaseClient<Database>;

interface FlowResult {
  marked_completed: number;
  emails_sent: number;
  emails_failed: number;
  errors: string[];
}

export async function runReviewRequestFlow(admin: Admin): Promise<FlowResult> {
  const result: FlowResult = { marked_completed: 0, emails_sent: 0, emails_failed: 0, errors: [] };

  result.marked_completed = await markPastConfirmedAsCompleted(admin, result);
  await sendPendingReviewRequests(admin, result);

  return result;
}

async function markPastConfirmedAsCompleted(admin: Admin, result: FlowResult): Promise<number> {
  const today = new Date().toISOString().split('T')[0];

  const { data: candidates, error } = await admin
    .from('appointments')
    .select(`id, available_slots!inner ( date )`)
    .eq('status', 'confirmed')
    .lt('available_slots.date', today)
    .limit(500);

  if (error) {
    result.errors.push(`mark_completed_select: ${error.message}`);
    return 0;
  }
  if (!candidates || candidates.length === 0) return 0;

  const ids = candidates.map((a) => a.id);
  const { error: updErr } = await admin
    .from('appointments')
    .update({ status: 'completed', updated_at: new Date().toISOString() })
    .in('id', ids);

  if (updErr) {
    result.errors.push(`mark_completed_update: ${updErr.message}`);
    return 0;
  }
  return ids.length;
}

async function sendPendingReviewRequests(admin: Admin, result: FlowResult): Promise<void> {
  const { data: pending, error } = await admin
    .from('appointments')
    .select(`
      id, patient_id, doctor_id,
      patients!inner ( profiles!inner ( name, user_id ) ),
      doctors!inner ( profiles!inner ( name ) )
    `)
    .eq('status', 'completed')
    .is('review_request_token', null)
    .limit(50);

  if (error) {
    result.errors.push(`send_select: ${error.message}`);
    return;
  }
  if (!pending || pending.length === 0) return;

  for (const appt of pending) {
    try {
      const patient = Array.isArray(appt.patients) ? appt.patients[0] : appt.patients;
      const pprofile = patient ? (Array.isArray(patient.profiles) ? patient.profiles[0] : patient.profiles) : null;
      const doctor = Array.isArray(appt.doctors) ? appt.doctors[0] : appt.doctors;
      const dprofile = doctor ? (Array.isArray(doctor.profiles) ? doctor.profiles[0] : doctor.profiles) : null;
      const userId = pprofile?.user_id;
      const patientName = pprofile?.name ?? 'Paciente';
      const doctorName = dprofile?.name ?? 'profissional';

      if (!userId) {
        result.errors.push(`appt ${appt.id}: missing user_id`);
        continue;
      }

      const { data: authUser } = await admin.auth.admin.getUserById(userId);
      const email = authUser?.user?.email;
      if (!email) {
        result.errors.push(`appt ${appt.id}: missing email for user ${userId}`);
        continue;
      }

      const token = randomUUID();
      const sentAt = new Date();
      const expiresAt = new Date(sentAt.getTime() + REVIEW_WINDOW_DAYS * 24 * 60 * 60 * 1000);

      const { error: tokenErr } = await admin
        .from('appointments')
        .update({
          review_request_token: token,
          review_request_sent_at: sentAt.toISOString(),
          review_request_expires_at: expiresAt.toISOString(),
        })
        .eq('id', appt.id);

      if (tokenErr) {
        result.errors.push(`appt ${appt.id}: token update failed: ${tokenErr.message}`);
        continue;
      }

      await sendReviewRequest(email, {
        patientName,
        doctorName,
        reviewUrl: `${APP_URL}/review/${token}`,
        expiresInDays: REVIEW_WINDOW_DAYS,
      });
      result.emails_sent += 1;
    } catch (err) {
      result.emails_failed += 1;
      result.errors.push(`appt ${appt.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

export async function refreshDoctorPercentile(admin: Admin): Promise<{ ok: boolean; error?: string }> {
  const { error } = await admin.rpc('refresh_doctor_specialty_percentile');
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
