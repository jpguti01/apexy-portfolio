ALTER TABLE profiles
  ADD COLUMN locale text NOT NULL DEFAULT 'pt-BR'
  CHECK (locale IN ('pt-BR', 'en'));

COMMENT ON COLUMN profiles.locale IS
  'Idioma preferido do usuário. Sincronizado com cookie apex.locale via /api/locale.';
