-- Agent Store automation expansion.
-- Installs the three former "next ideas" as real supervised agents.

INSERT INTO public.agent_templates (
  kind,
  specialty,
  name,
  description,
  category,
  is_premium,
  default_schedule
) VALUES
(
  'radar_oportunidade',
  'nutricionista',
  'Radar de Oportunidade',
  'Detecta pacientes com alta chance de upgrade, retorno, renovacao ou compra de pacote.',
  'analytics',
  true,
  '{"type":"weekly","time":"09:30","days":[1]}'::jsonb
),
(
  'campanhas_inteligentes',
  'nutricionista',
  'Campanhas Inteligentes',
  'Segmenta a carteira e sugere campanhas por objetivo, risco, data e comportamento.',
  'engagement',
  true,
  '{"type":"weekly","time":"10:00","days":[2]}'::jsonb
),
(
  'copiloto_aprovacoes',
  'nutricionista',
  'Copiloto de Aprovacoes',
  'Agrupa rascunhos pendentes, destaca riscos e acelera a revisao do especialista.',
  'analytics',
  true,
  '{"type":"daily","time":"11:00","days":[1,2,3,4,5]}'::jsonb
)
ON CONFLICT (kind) DO UPDATE SET
  specialty = EXCLUDED.specialty,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  is_premium = EXCLUDED.is_premium,
  default_schedule = EXCLUDED.default_schedule;

-- Enabled scheduled agents with null next_run_at should become eligible.
-- On-demand agents must stay out of cron even when enabled.
UPDATE public.doctor_agents AS da
SET next_run_at = now()
FROM public.agent_templates AS at
WHERE da.template_kind = at.kind
  AND da.enabled = true
  AND da.next_run_at IS NULL
  AND COALESCE(at.default_schedule->>'type', '') <> 'on_demand';

UPDATE public.doctor_agents AS da
SET next_run_at = NULL
FROM public.agent_templates AS at
WHERE da.template_kind = at.kind
  AND COALESCE(at.default_schedule->>'type', '') = 'on_demand'
  AND da.next_run_at IS NOT NULL;
