import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export type AdminSupabase = SupabaseClient<Database>;

export type ToolContext = {
  role: 'doctor' | 'admin';
  doctorId: string | null;
  sessionPatientId: string;
  supabase: AdminSupabase;
};

export type ToolResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
