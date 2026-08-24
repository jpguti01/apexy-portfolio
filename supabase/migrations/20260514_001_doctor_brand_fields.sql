-- Branded Prescription PDFs (2026-05-14)
-- Adiciona accent_color (hex) e brand_logo_url (opcional além de photo_url)
-- em doctor_settings pra customização de PDFs branded.
-- Aditiva e idempotente.

ALTER TABLE public.doctor_settings
  ADD COLUMN IF NOT EXISTS accent_color text DEFAULT '#d4f56a'
    CHECK (accent_color ~* '^#[0-9a-f]{6}$'),
  ADD COLUMN IF NOT EXISTS brand_logo_url text;

COMMENT ON COLUMN public.doctor_settings.accent_color IS
  'Hex color #RRGGBB usada como accent em PDFs branded. Default: Apexy lime #d4f56a.';

COMMENT ON COLUMN public.doctor_settings.brand_logo_url IS
  'URL pública opcional do logo do especialista (PNG/SVG, transparente). Quando ausente, PDF usa photo_url.';
