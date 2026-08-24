-- Onboarding redesign: new patient fields

ALTER TABLE patients
  ADD COLUMN nickname text,
  ADD COLUMN body_focus_regions text[] DEFAULT '{}' NOT NULL,
  ADD COLUMN target_weight_kg numeric(5,2),
  ADD COLUMN target_date date;

COMMENT ON COLUMN patients.nickname IS 'Apelido curto para personalizacao de mensagens';
COMMENT ON COLUMN patients.body_focus_regions IS 'Regioes corporais de foco: peito, costas, abdomen, bracos, pernas, gluteos, corpo_todo';
COMMENT ON COLUMN patients.target_weight_kg IS 'Meta de peso em kg';
COMMENT ON COLUMN patients.target_date IS 'Data-alvo para atingir target_weight_kg';

ALTER TABLE patients
  ADD CONSTRAINT patients_target_weight_range CHECK (target_weight_kg IS NULL OR (target_weight_kg >= 30 AND target_weight_kg <= 250)),
  ADD CONSTRAINT patients_nickname_length CHECK (nickname IS NULL OR char_length(nickname) <= 30);
