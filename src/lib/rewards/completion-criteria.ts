export type CompletionLevel = 'bronze' | 'silver' | 'gold';

export interface CompletenessInput {
  photo_url: string | null;
  cover_image_url: string | null;
  bio: string | null;
  formation: string | null;
  tagline: string | null;
  years_experience: number | null;
  tag_count: number;
  public_slug: string | null;
  is_listed_in_marketplace: boolean;
  price_primeira_consulta: number | null;
  payout_pix_key: string | null;
  instagram_handle?: string | null;
  review_count?: number;
  public_bookings?: number;
}

export interface CompletionCriterion {
  id: string;
  level: CompletionLevel;
  label: string;
  hint: string;
  field: string;
  href: string;
  test: (input: CompletenessInput) => boolean;
  weight: number;
}

export const CRITERIA: CompletionCriterion[] = [
  // Bronze
  {
    id: 'has-photo', level: 'bronze', weight: 1,
    label: 'Foto de perfil', hint: 'Adicione uma foto profissional',
    field: 'photo_url', href: '/preferencias/perfil/identidade#foto',
    test: (i) => !!i.photo_url,
  },
  {
    id: 'has-bio', level: 'bronze', weight: 1,
    label: 'Bio (≥100 caracteres)', hint: 'Conte sua história em pelo menos 100 caracteres',
    field: 'bio', href: '/preferencias/perfil/identidade#bio',
    test: (i) => (i.bio?.length ?? 0) >= 100,
  },
  {
    id: 'has-tagline', level: 'bronze', weight: 1,
    label: 'Tagline', hint: 'Frase curta que resume seu trabalho',
    field: 'tagline', href: '/preferencias/perfil/identidade#tagline',
    test: (i) => !!i.tagline && i.tagline.trim().length > 0,
  },
  {
    id: 'has-price', level: 'bronze', weight: 1,
    label: 'Preço da primeira consulta', hint: 'Defina o valor da primeira consulta',
    field: 'price_primeira_consulta', href: '/preferencias/negocio/precos#primeira',
    test: (i) => (i.price_primeira_consulta ?? 0) > 0,
  },

  // Silver
  {
    id: 'has-cover', level: 'silver', weight: 1,
    label: 'Capa do perfil', hint: 'Adicione uma capa pra dar identidade visual',
    field: 'cover_image_url', href: '/preferencias/perfil/identidade#capa',
    test: (i) => !!i.cover_image_url,
  },
  {
    id: 'has-formation-250', level: 'silver', weight: 1,
    label: 'Formação detalhada (≥250 caracteres)', hint: 'Liste sua formação acadêmica e cursos',
    field: 'formation', href: '/preferencias/perfil/identidade#formacao',
    test: (i) => (i.formation?.length ?? 0) >= 250,
  },
  {
    id: 'has-3-tags', level: 'silver', weight: 1,
    label: 'Pelo menos 3 áreas de atuação', hint: 'Tags ajudam pacientes a te encontrarem',
    field: 'tags', href: '/preferencias/perfil/areas',
    test: (i) => i.tag_count >= 3,
  },
  {
    id: 'has-instagram', level: 'silver', weight: 1,
    label: 'Instagram', hint: 'Conecte seu Instagram pra dar prova social',
    field: 'instagram_handle', href: '/preferencias/perfil/identidade#instagram',
    test: (i) => !!i.instagram_handle,
  },
  {
    id: 'has-experience', level: 'silver', weight: 1,
    label: 'Anos de experiência', hint: 'Informe há quantos anos atende',
    field: 'years_experience', href: '/preferencias/perfil/identidade#experiencia',
    test: (i) => (i.years_experience ?? 0) >= 1,
  },

  // Gold
  {
    id: 'is-listed', level: 'gold', weight: 1,
    label: 'Listado no marketplace', hint: 'Ative seu perfil público',
    field: 'is_listed_in_marketplace', href: '/preferencias/perfil/marketplace',
    test: (i) => !!i.is_listed_in_marketplace,
  },
  {
    id: 'has-pix', level: 'gold', weight: 1,
    label: 'Chave PIX cadastrada', hint: 'Necessária pra receber payouts',
    field: 'payout_pix_key', href: '/preferencias/negocio/recebimentos',
    test: (i) => !!i.payout_pix_key,
  },
  {
    id: 'has-5-reviews', level: 'gold', weight: 1,
    label: 'Pelo menos 5 avaliações', hint: 'Construa reputação atendendo pacientes',
    field: 'review_count', href: '/marketplace',
    test: (i) => (i.review_count ?? 0) >= 5,
  },
  {
    id: 'has-public-bookings', level: 'gold', weight: 1,
    label: 'Pelo menos 3 agendamentos do marketplace', hint: 'Pacientes vindos do marketplace público',
    field: 'public_bookings', href: '/marketplace',
    test: (i) => (i.public_bookings ?? 0) >= 3,
  },
];

const LEVEL_ORDER: CompletionLevel[] = ['bronze', 'silver', 'gold'];

/**
 * Versão serializável de `CompletionCriterion` — sem o método `test`.
 * Server passa isto pra Client Components (Next/React não serializa funções).
 */
export type SerializableCriterion = Omit<CompletionCriterion, 'test'>;

export interface ComputeLevelResult {
  current: CompletionLevel | null;
  next: CompletionLevel | null;
  byLevel: Record<CompletionLevel, {
    passed: number;
    total: number;
    missing: SerializableCriterion[];
  }>;
}

export function computeLevel(input: CompletenessInput): ComputeLevelResult {
  const byLevel: ComputeLevelResult['byLevel'] = {
    bronze: { passed: 0, total: 0, missing: [] },
    silver: { passed: 0, total: 0, missing: [] },
    gold: { passed: 0, total: 0, missing: [] },
  };

  for (const c of CRITERIA) {
    byLevel[c.level].total += 1;
    if (c.test(input)) {
      byLevel[c.level].passed += 1;
    } else {
      const { test: _test, ...rest } = c;
      void _test;
      byLevel[c.level].missing.push(rest);
    }
  }

  let current: CompletionLevel | null = null;
  for (const level of LEVEL_ORDER) {
    if (byLevel[level].passed === byLevel[level].total && byLevel[level].total > 0) {
      current = level;
    } else {
      break;
    }
  }

  let next: CompletionLevel | null = null;
  const currentIdx = current ? LEVEL_ORDER.indexOf(current) : -1;
  if (currentIdx + 1 < LEVEL_ORDER.length) next = LEVEL_ORDER[currentIdx + 1];

  return { current, next, byLevel };
}
