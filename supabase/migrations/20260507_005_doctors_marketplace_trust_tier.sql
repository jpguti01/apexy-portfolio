-- 20260507_005_doctors_marketplace_trust_tier.sql
-- M9 Task 21: estende doctors_marketplace com trust_tier + tier_priority
-- pra que o ranking do marketplace priorize Ouro > Prata > Bronze > unranked.
--
-- Replica integralmente o SELECT de 20260429_002_doctor_rich_profile.sql,
-- adicionando d.trust_tier e o computed tier_priority no final.

DROP VIEW IF EXISTS public.doctors_marketplace;

CREATE VIEW public.doctors_marketplace
WITH (security_invoker = true) AS
SELECT
  d.id, d.specialty, d.crn, d.public_slug, d.public_city, d.public_consultation_mode,
  p.name AS profile_name, p.avatar_url AS profile_avatar_url,
  ds.bio AS settings_bio,
  ds.formation AS settings_formation,
  ds.photo_url AS settings_photo_url,
  ds.cover_image_url AS settings_cover_image_url,
  ds.years_experience AS settings_years_experience,
  ds.tagline AS settings_tagline,
  ds.instagram_handle AS settings_instagram_handle,
  ds.price_primeira_consulta AS settings_price_primeira_consulta,
  ds.price_retorno AS settings_price_retorno,
  ds.price_reagendamento AS settings_price_reagendamento,
  COALESCE(
    (SELECT jsonb_agg(jsonb_build_object('slug', st.slug, 'label', st.label, 'emoji', st.emoji) ORDER BY st.sort_order)
     FROM public.doctor_tags dt
     JOIN public.specialty_tags st ON st.id = dt.tag_id
     WHERE dt.doctor_id = d.id),
    '[]'::jsonb
  ) AS tags,
  d.trust_tier,
  CASE d.trust_tier
    WHEN 'gold' THEN 3
    WHEN 'silver' THEN 2
    WHEN 'bronze' THEN 1
    ELSE 0
  END AS tier_priority
FROM public.doctors d
JOIN public.profiles p ON p.id = d.profile_id
LEFT JOIN public.doctor_settings ds ON ds.doctor_id = d.id
WHERE d.is_listed_in_marketplace = true AND d.public_slug IS NOT NULL;

GRANT SELECT ON public.doctors_marketplace TO anon, authenticated;
