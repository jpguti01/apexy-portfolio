import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface DoctorFaq {
  id: string;
  doctor_id: string;
  question: string;
  answer: string;
  display_order: number;
  is_active: boolean;
}

export async function listDoctorFaqs(
  supabase: SupabaseClient,
  doctorId: string,
): Promise<DoctorFaq[]> {
  const { data } = await supabase
    .from('doctor_faqs')
    .select('id, doctor_id, question, answer, display_order, is_active')
    .eq('doctor_id', doctorId)
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  return (data ?? []) as DoctorFaq[];
}

export async function listOwnFaqs(
  supabase: SupabaseClient,
  doctorId: string,
): Promise<DoctorFaq[]> {
  const { data } = await supabase
    .from('doctor_faqs')
    .select('id, doctor_id, question, answer, display_order, is_active')
    .eq('doctor_id', doctorId)
    .order('display_order', { ascending: true });
  return (data ?? []) as DoctorFaq[];
}

export interface FaqInput {
  question: string;
  answer: string;
  display_order?: number;
}

export async function upsertDoctorFaq(
  supabase: SupabaseClient,
  doctorId: string,
  faqId: string | null,
  input: FaqInput,
): Promise<DoctorFaq> {
  if (faqId) {
    const { data, error } = await supabase
      .from('doctor_faqs')
      .update({ question: input.question, answer: input.answer, display_order: input.display_order ?? 0 })
      .eq('id', faqId)
      .eq('doctor_id', doctorId)
      .select()
      .single();
    if (error) throw new Error(`update_faq_failed: ${error.message}`);
    return data as DoctorFaq;
  }
  const { data, error } = await supabase
    .from('doctor_faqs')
    .insert({
      doctor_id: doctorId,
      question: input.question,
      answer: input.answer,
      display_order: input.display_order ?? 0,
    })
    .select()
    .single();
  if (error) throw new Error(`insert_faq_failed: ${error.message}`);
  return data as DoctorFaq;
}

export async function deactivateDoctorFaq(
  supabase: SupabaseClient,
  doctorId: string,
  faqId: string,
): Promise<void> {
  const { error } = await supabase
    .from('doctor_faqs')
    .update({ is_active: false })
    .eq('id', faqId)
    .eq('doctor_id', doctorId);
  if (error) throw new Error(`deactivate_faq_failed: ${error.message}`);
}
