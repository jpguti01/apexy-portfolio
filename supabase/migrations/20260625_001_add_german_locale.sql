-- Add German to the persisted profile locale contract.
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_locale_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_locale_check
  CHECK (locale IN ('pt-BR','en','es','fr','de','zh-CN'));
