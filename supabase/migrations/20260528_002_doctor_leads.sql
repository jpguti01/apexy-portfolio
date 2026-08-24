-- doctor_leads — captura de leads (top-of-funnel pra B2B doctor acquisition)
--
-- Visitante anônimo preenche form em /para-profissionais. Lead vai pra
-- essa tabela. Admin (você) tria leads e converte os qualificados em signup
-- via /signup-pro. Nurture email automatico via Resend pra leads "new".
--
-- Differenca pra `doctors` table:
--   doctors = quem JA tem auth account + completou onboarding
--   doctor_leads = pessoa interessada SEM auth account ainda (top funnel)

create table if not exists doctor_leads (
  id uuid primary key default gen_random_uuid(),

  -- Info basica (form obrigatorio)
  name text not null,
  email text not null,
  whatsapp text,

  -- Profissao + credencial
  specialty text not null check (specialty in (
    'nutricionista', 'personal_trainer', 'medico', 'psicologo', 'fisioterapeuta'
  )),
  council_number text, -- CRN/CREF/CRM (opcional no form mas crucial pra triagem)

  -- Discovery
  instagram text,
  current_clients_per_month int, -- self-reported volume atual
  why_apexy text, -- motivo livre (opcional)

  -- Atribution
  source text, -- 'organic', 'instagram_ad', 'whatsapp_referral', etc
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referrer_url text,

  -- Status workflow
  status text not null default 'new' check (status in (
    'new',          -- recem chegou, ainda nao contactado
    'contacted',    -- admin entrou em contato
    'qualified',    -- bom fit, deve avancar pra signup
    'converted',    -- virou doctor (linked to doctor_id)
    'rejected',     -- nao se qualifica
    'inactive'      -- parou de responder
  )),

  -- Linkagem quando converte
  converted_to_doctor_id uuid references doctors(id) on delete set null,

  -- Notes admin internas
  admin_notes text,

  -- Timestamps
  created_at timestamptz not null default now(),
  contacted_at timestamptz,
  qualified_at timestamptz,
  converted_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Index pra filtros admin comuns
create index if not exists idx_doctor_leads_status_created
  on doctor_leads (status, created_at desc);

create index if not exists idx_doctor_leads_email
  on doctor_leads (email);

create index if not exists idx_doctor_leads_specialty
  on doctor_leads (specialty);

-- Updated_at trigger
create or replace function tg_doctor_leads_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_doctor_leads_updated_at on doctor_leads;
create trigger trg_doctor_leads_updated_at
  before update on doctor_leads
  for each row execute function tg_doctor_leads_updated_at();

-- RLS — ninguem le anonimo (apenas admin via service role)
alter table doctor_leads enable row level security;

-- Admin role consegue tudo
drop policy if exists "doctor_leads_admin_all" on doctor_leads;
create policy "doctor_leads_admin_all" on doctor_leads
  for all
  using (
    exists (
      select 1 from profiles p
      where p.user_id = auth.uid() and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from profiles p
      where p.user_id = auth.uid() and p.role = 'admin'
    )
  );

-- Insert publico via service role (endpoint /api/leads/doctor usa admin client)
-- Nao precisa policy pra anon — todo insert vem do server-side admin.

comment on table doctor_leads is 'Top-of-funnel leads pra acquisition de profissionais (B2B). Capturado em /para-profissionais.';
