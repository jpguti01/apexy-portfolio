-- ============================================================
-- MIGRATION 010 — Seed de content_tags (chips de categoria Fase 1)
-- ============================================================

INSERT INTO public.content_tags (slug, label, kind_scope) VALUES
  -- Treinos: grupos musculares
  ('peito',        'Peito',        ARRAY['workout']),
  ('costas',       'Costas',       ARRAY['workout']),
  ('ombro',        'Ombro',        ARRAY['workout']),
  ('perna',        'Perna',        ARRAY['workout']),
  ('core',         'Core',         ARRAY['workout']),
  ('braco',        'Braço',        ARRAY['workout']),
  ('abc',          'ABC',          ARRAY['workout']),
  ('full-body',    'Full Body',    ARRAY['workout']),
  ('cardio',       'Cardio',       ARRAY['workout']),
  -- Receitas: tipos de refeição
  ('cafe',         'Café',         ARRAY['recipe']),
  ('almoco',       'Almoço',       ARRAY['recipe']),
  ('jantar',       'Jantar',       ARRAY['recipe']),
  ('lanche',       'Lanche',       ARRAY['recipe']),
  ('pre-treino',   'Pré-treino',   ARRAY['recipe']),
  ('pos-treino',   'Pós-treino',   ARRAY['recipe']),
  ('sobremesa',    'Sobremesa',    ARRAY['recipe']),
  ('shake',        'Shake',        ARRAY['recipe']),
  -- Flags dietéticas (cross-cutting)
  ('vegetariano',  'Vegetariano',  ARRAY['recipe']),
  ('low-carb',     'Low carb',     ARRAY['recipe']),
  ('keto',         'Keto',         ARRAY['recipe']),
  ('sem-lactose',  'Sem lactose',  ARRAY['recipe']),
  ('sem-gluten',   'Sem glúten',   ARRAY['recipe']),
  ('proteico',     'Alta proteína', ARRAY['recipe'])
ON CONFLICT (slug) DO NOTHING;
