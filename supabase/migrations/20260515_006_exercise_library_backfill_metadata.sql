-- Backfill metadata enriquecida pros 91 exercícios originais (e novas linhas)
-- onde os campos rich estavam NULL. Idempotente — só atualiza onde IS NULL.

-- 1) movement_pattern + force_type baseado em regex no name + muscle_group
UPDATE public.exercise_library SET
  movement_pattern = CASE
    WHEN name ~* '(supino|desenvolvimento|mergulho|paralela|push.?up|wall ball)' THEN 'push'
    WHEN name ~* '(remada|puxada|pull[-\s]?down|barra fixa|encolhimento|terra|stiff|good morning|RDL|romeno|hip thrust|kickback|face pull)' THEN 'pull'
    WHEN name ~* '(agachamento|squat|leg press|hack|step[-\s]?up|goblet|sissy|elevação pélvica)' THEN 'squat'
    WHEN name ~* '(afundo|lunge|búlgaro|bulgaro|cossack)' THEN 'lunge'
    WHEN name ~* '(rotation|lenhador|wood ?chop|pallof|chop)' THEN 'rotation'
    WHEN name ~* '(prancha|hollow|bird[-\s]?dog|dead bug|cat[-\s]?cow|plank|bear crawl|mountain climber)' THEN 'core'
    WHEN name ~* '(farmer|carry|sled|jumping jack|burpee|box jump|battle rope|kettlebell swing)' THEN 'carry'
    ELSE NULL
  END
WHERE movement_pattern IS NULL AND doctor_id IS NULL;

-- 2) Second pass por padrão de equipamento/grupo muscular
UPDATE public.exercise_library SET
  movement_pattern = CASE
    WHEN muscle_group IN ('biceps','costas') THEN 'pull'
    WHEN muscle_group IN ('triceps','peito','ombro') THEN 'push'
    WHEN muscle_group IN ('posterior') THEN 'pull'
    WHEN muscle_group IN ('quadriceps','panturrilha') THEN 'squat'
    WHEN muscle_group IN ('gluteo') THEN 'hinge'
    WHEN muscle_group IN ('abdomen','mobilidade') THEN 'core'
    ELSE 'core'
  END
WHERE movement_pattern IS NULL AND doctor_id IS NULL;

-- 3) force_type a partir do movement_pattern
UPDATE public.exercise_library SET
  force_type = CASE
    WHEN movement_pattern IN ('push','squat','lunge') THEN 'push'
    WHEN movement_pattern IN ('pull','hinge') THEN 'pull'
    WHEN movement_pattern IN ('core','carry','rotation') THEN 'static'
    ELSE NULL
  END
WHERE force_type IS NULL AND doctor_id IS NULL;

-- 4) plane_of_motion (default sagital com exceções)
UPDATE public.exercise_library SET
  plane_of_motion = CASE
    WHEN name ~* '(lateral|abdutora|abdução|crucifixo|elevação lateral)' THEN 'frontal'
    WHEN name ~* '(rotation|lenhador|rotac|wood ?chop|chop|pallof)' THEN 'transversal'
    ELSE 'sagital'
  END
WHERE plane_of_motion IS NULL AND doctor_id IS NULL;

-- 5) breathing / tempo / RPE
UPDATE public.exercise_library SET
  breathing_pattern = CASE
    WHEN force_type = 'push' THEN 'Inspire na descida, expire na fase de força (subida)'
    WHEN force_type = 'pull' THEN 'Expire ao puxar/contrair, inspire na volta'
    WHEN force_type = 'static' THEN 'Respiração contínua e ritmada; evite Valsalva prolongada'
    ELSE 'Mantenha respiração natural ao longo do movimento'
  END
WHERE breathing_pattern IS NULL AND doctor_id IS NULL;

UPDATE public.exercise_library SET
  tempo_default = CASE
    WHEN mechanic = 'composto' AND force_type IN ('push','pull') THEN '2-0-1-0'
    WHEN mechanic = 'isolado' THEN '2-1-2-0'
    WHEN force_type = 'static' THEN 'mantido'
    ELSE '2-0-2-0'
  END
WHERE tempo_default IS NULL AND doctor_id IS NULL;

UPDATE public.exercise_library SET
  rpe_range = CASE
    WHEN mechanic = 'composto' AND difficulty = 'avancado' THEN '7-9'
    WHEN mechanic = 'composto' THEN '7-8'
    WHEN mechanic = 'isolado' THEN '6-8'
    ELSE '6-8'
  END
WHERE rpe_range IS NULL AND doctor_id IS NULL;

-- 6) tags baseado em muscle_group + mechanic + pattern
UPDATE public.exercise_library SET
  tags = ARRAY[muscle_group, mechanic]::text[]
    || CASE WHEN movement_pattern IN ('squat','push','pull') THEN ARRAY['forca','hipertrofia']::text[]
            WHEN movement_pattern = 'core' THEN ARRAY['core','isometrico']::text[]
            WHEN movement_pattern = 'carry' THEN ARRAY['condicionamento','potencia']::text[]
            WHEN movement_pattern = 'rotation' THEN ARRAY['rotacional','core']::text[]
            WHEN movement_pattern = 'lunge' THEN ARRAY['unilateral','funcional']::text[]
            ELSE ARRAY['fundamental']::text[]
       END
    || CASE WHEN difficulty = 'iniciante' THEN ARRAY['iniciante']::text[]
            WHEN difficulty = 'avancado' THEN ARRAY['avancado']::text[]
            ELSE ARRAY[]::text[]
       END
WHERE (tags IS NULL OR array_length(tags, 1) IS NULL) AND doctor_id IS NULL;

-- 7) search_aliases (name lowercase + slug)
UPDATE public.exercise_library SET
  search_aliases = ARRAY[lower(name), slug]::text[]
WHERE (search_aliases IS NULL OR array_length(search_aliases, 1) IS NULL) AND doctor_id IS NULL;
