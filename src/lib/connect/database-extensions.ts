import type { SupabaseClient } from "@supabase/supabase-js";

export type ConnectSupabaseClient = SupabaseClient;

export type ConnectAppStatus = "sandbox" | "review" | "active" | "suspended" | "revoked";

export interface ConnectAppRow {
  id: string;
  owner_profile_id: string;
  owner_doctor_id: string | null;
  name: string;
  description: string | null;
  website_url: string | null;
  support_email: string | null;
  logo_url: string | null;
  client_id: string;
  client_secret_hash: string;
  client_secret_prefix: string;
  allowed_scopes: string[];
  status: ConnectAppStatus;
  production_enabled: boolean;
  created_at: string;
  updated_at: string;
  revoked_at: string | null;
}

export interface ConnectConsentRow {
  id: string;
  app_id: string;
  patient_id: string;
  scopes: string[];
  status: "active" | "revoked";
  consented_at: string;
  revoked_at: string | null;
  last_used_at: string | null;
}

export interface ConnectTokenRow {
  id: string;
  token_hash: string;
  token_prefix: string;
  app_id: string;
  patient_id: string;
  consent_id: string | null;
  scopes: string[];
  expires_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
  connect_apps?: Pick<ConnectAppRow, "id" | "name" | "client_id" | "status" | "revoked_at"> | null;
  connect_consents?: Pick<ConnectConsentRow, "id" | "status" | "revoked_at"> | null;
}

export function asConnectClient(client: SupabaseClient): ConnectSupabaseClient {
  return client;
}
