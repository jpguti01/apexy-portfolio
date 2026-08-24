export type RestrictionGroup =
  | 'estilo'
  | 'alergia'
  | 'condicao_fisica'
  | 'saude_mental'
  | 'preferencia';

export type RestrictionCategory =
  | 'alimentacao'
  | 'alergias'
  | 'metabolica'
  | 'musculoesqueletica'
  | 'mental_neurologica'
  | 'gastrointestinal'
  | 'outras'
  | 'preferencias';

export interface Restriction {
  value: string;
  label: string;
  group: RestrictionGroup;
  category?: RestrictionCategory;
  searchTerms?: string[];
  /**
   * Quando true, geração automática de plano IA é bloqueada para esse paciente.
   * Indica patologia que exige acompanhamento profissional contínuo (não apenas disclaimer).
   */
  blocks_ai_plan?: boolean;
}

export const RESTRICTIONS: Restriction[] = [
  { value: 'nenhuma', label: 'Nenhuma restrição', group: 'estilo', category: 'alimentacao' },
  // Estilos alimentares
  { value: 'vegetariano', label: 'Vegetariano', group: 'estilo', category: 'alimentacao' },
  { value: 'vegano', label: 'Vegano', group: 'estilo', category: 'alimentacao' },
  { value: 'pescetariano', label: 'Pescetariano', group: 'estilo', category: 'alimentacao' },
  { value: 'low_carb', label: 'Low-carb', group: 'estilo', category: 'alimentacao' },
  { value: 'cetogenica', label: 'Cetogênica', group: 'estilo', category: 'alimentacao' },
  { value: 'mediterranea', label: 'Mediterrânea', group: 'estilo', category: 'alimentacao' },
  { value: 'jejum_intermitente', label: 'Jejum intermitente', group: 'estilo', category: 'alimentacao' },
  // Alergias / intolerâncias
  { value: 'sem_lactose', label: 'Sem lactose', group: 'alergia', category: 'alergias' },
  { value: 'sem_gluten', label: 'Sem glúten', group: 'alergia', category: 'alergias', searchTerms: ['celiaca', 'celiaco', 'trigo'] },
  { value: 'sem_frutos_do_mar', label: 'Sem frutos do mar', group: 'alergia', category: 'alergias', searchTerms: ['camarao', 'crustaceos'] },
  { value: 'alergia_amendoim', label: 'Alergia a amendoim', group: 'alergia', category: 'alergias' },
  { value: 'alergia_castanhas', label: 'Alergia a castanhas', group: 'alergia', category: 'alergias' },
  { value: 'alergia_ovo', label: 'Alergia a ovo', group: 'alergia', category: 'alergias' },
  { value: 'alergia_soja', label: 'Alergia a soja', group: 'alergia', category: 'alergias' },
  // Condições físicas
  { value: 'diabetes_tipo_1', label: 'Diabetes tipo 1', group: 'condicao_fisica', category: 'metabolica', blocks_ai_plan: true },
  { value: 'diabetes_tipo_2', label: 'Diabetes tipo 2', group: 'condicao_fisica', category: 'metabolica', blocks_ai_plan: true },
  { value: 'pre_diabetes', label: 'Pré-diabetes', group: 'condicao_fisica', category: 'metabolica' },
  { value: 'hipertensao', label: 'Hipertensão', group: 'condicao_fisica', category: 'metabolica', searchTerms: ['pressao alta', 'sodio'] },
  { value: 'colesterol_alto', label: 'Colesterol alto', group: 'condicao_fisica', category: 'metabolica' },
  { value: 'hipotireoidismo', label: 'Hipotireoidismo', group: 'condicao_fisica', category: 'metabolica' },
  { value: 'hipertireoidismo', label: 'Hipertireoidismo', group: 'condicao_fisica', category: 'metabolica' },
  { value: 'sop', label: 'SOP (ovários policísticos)', group: 'condicao_fisica', category: 'metabolica' },
  { value: 'esteatose_hepatica', label: 'Gordura no fígado', group: 'condicao_fisica', category: 'metabolica' },
  { value: 'sii_intestino', label: 'Síndrome do intestino irritável', group: 'condicao_fisica', category: 'gastrointestinal', searchTerms: ['intestino', 'sii'] },
  { value: 'gastrite_refluxo', label: 'Gastrite / refluxo', group: 'condicao_fisica', category: 'gastrointestinal', searchTerms: ['gastr', 'azia'] },
  { value: 'doenca_celiaca', label: 'Doença celíaca', group: 'condicao_fisica', category: 'gastrointestinal', searchTerms: ['celiaca', 'celiaco', 'gluten'] },
  { value: 'pos_bariatrica', label: 'Pós-cirurgia bariátrica', group: 'condicao_fisica', category: 'gastrointestinal', blocks_ai_plan: true },
  { value: 'fibromialgia', label: 'Fibromialgia', group: 'condicao_fisica', category: 'musculoesqueletica' },
  { value: 'artrite_artrose', label: 'Artrite / artrose', group: 'condicao_fisica', category: 'musculoesqueletica' },
  { value: 'osteoporose', label: 'Osteoporose', group: 'condicao_fisica', category: 'musculoesqueletica', blocks_ai_plan: true },
  { value: 'dor_lombar', label: 'Dor lombar crônica', group: 'condicao_fisica', category: 'musculoesqueletica', blocks_ai_plan: true },
  { value: 'lesao_joelho', label: 'Lesão de joelho', group: 'condicao_fisica', category: 'musculoesqueletica', searchTerms: ['joelho', 'impacto'] },
  { value: 'lesao_ombro', label: 'Lesão de ombro', group: 'condicao_fisica', category: 'musculoesqueletica', blocks_ai_plan: true },
  { value: 'hernia_disco', label: 'Hérnia de disco', group: 'condicao_fisica', category: 'musculoesqueletica', searchTerms: ['coluna', 'lombar'] },
  { value: 'endometriose', label: 'Endometriose', group: 'condicao_fisica', category: 'outras' },
  { value: 'anemia', label: 'Anemia', group: 'condicao_fisica', category: 'outras' },
  { value: 'doenca_renal', label: 'Doença renal', group: 'condicao_fisica', category: 'outras', blocks_ai_plan: true },
  { value: 'apneia_sono', label: 'Apneia do sono', group: 'condicao_fisica', category: 'mental_neurologica' },
  { value: 'enxaqueca', label: 'Enxaqueca crônica', group: 'condicao_fisica', category: 'mental_neurologica' },
  { value: 'asma', label: 'Asma', group: 'condicao_fisica', category: 'outras' },
  { value: 'gravidez', label: 'Gravidez', group: 'condicao_fisica', category: 'outras', blocks_ai_plan: true },
  { value: 'amamentacao', label: 'Amamentação', group: 'condicao_fisica', category: 'outras', blocks_ai_plan: true },
  // Saúde mental / neurológica
  { value: 'ansiedade', label: 'Ansiedade', group: 'saude_mental' },
  { value: 'depressao', label: 'Depressão', group: 'saude_mental' },
  { value: 'tdah', label: 'TDAH', group: 'saude_mental' },
  { value: 'toc', label: 'TOC', group: 'saude_mental' },
  { value: 'burnout', label: 'Burnout', group: 'saude_mental' },
  { value: 'estresse_cronico', label: 'Estresse crônico', group: 'saude_mental' },
  { value: 'insonia', label: 'Insônia', group: 'saude_mental' },
  { value: 'compulsao_alimentar', label: 'Compulsão alimentar', group: 'saude_mental', blocks_ai_plan: true },
  { value: 'transtorno_alimentar', label: 'Transtorno alimentar', group: 'saude_mental', blocks_ai_plan: true },
  { value: 'sindrome_panico', label: 'Síndrome do pânico', group: 'saude_mental' },
  { value: 'bipolaridade', label: 'Bipolaridade', group: 'saude_mental' },
  { value: 'autismo', label: 'Autismo (TEA)', group: 'saude_mental' },
  // Preferências religiosas / culturais
  { value: 'kosher', label: 'Kosher', group: 'preferencia' },
  { value: 'halal', label: 'Halal', group: 'preferencia' },
  { value: 'sem_carne_vermelha', label: 'Sem carne vermelha', group: 'preferencia' },
  { value: 'sem_porco', label: 'Sem porco', group: 'preferencia' },
];

export const GROUP_LABELS: Record<RestrictionGroup, string> = {
  estilo: 'Estilo alimentar',
  alergia: 'Alergias e intolerâncias',
  condicao_fisica: 'Condições físicas de saúde',
  saude_mental: 'Saúde mental e neurológica',
  preferencia: 'Preferências',
};

export const CATEGORY_LABELS: Record<RestrictionCategory, string> = {
  alimentacao: 'Estilo alimentar e objetivos',
  alergias: 'Alergias e intolerâncias',
  metabolica: 'Metabólica e cardiovascular',
  musculoesqueletica: 'Lesões e musculoesquelética',
  mental_neurologica: 'Mental, sono e neurológica',
  gastrointestinal: 'Gastrointestinal',
  outras: 'Outras condições',
  preferencias: 'Preferências culturais',
};
