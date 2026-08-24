/**
 * Builders de JSON-LD (schema.org) — tipados ao minimo necessario.
 *
 * Convencoes:
 *  - Todos os builders retornam `Record<string, unknown>` pra colar direto
 *    em `<script type="application/ld+json">` via JSON.stringify.
 *  - URLs sempre absolutas — use `absoluteUrl()` da site.ts.
 *  - `@id` segue pattern `{SITE_URL}/#{tipo}` pra permitir cross-reference
 *    (ex: Person referenciando Organization como `employer`/`affiliation`).
 *  - Evite null em arrays — filtre antes. Google ignora nodes ruins mas
 *    polui o Rich Results Test.
 */

import { SITE_URL, SITE_NAME, SITE_LEGAL_NAME, SITE_DESCRIPTION, SOCIAL, SUPPORT, absoluteUrl } from "./site";

type SchemaNode = Record<string, unknown>;
type SchemaLanguage = string | string[];

const GLOBAL_SCHEMA_LANGUAGES = ["pt-BR", "en-US", "es-ES", "fr-FR", "de-DE", "zh-CN"];
const SEARCH_PREVIEW_ICON = "/icons/search-preview-icon-512.png";

// ─── Site-wide ───────────────────────────────────────────────────────────────

export function orgSchema(): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    legalName: SITE_LEGAL_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl(SEARCH_PREVIEW_ICON),
      width: 512,
      height: 512,
    },
    sameAs: Object.values(SOCIAL),
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: `+${SUPPORT.whatsapp}`,
        contactType: "customer support",
        areaServed: ["BR", "US"],
        availableLanguage: ["Portuguese", "English", "Spanish", "French", "German", "Chinese"],
      },
    ],
    description: SITE_DESCRIPTION,
  };
}

export function websiteSchema(input: { language?: SchemaLanguage } = {}): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: input.language ?? GLOBAL_SCHEMA_LANGUAGES,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/nutricionistas?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

/**
 * Schema do app. Aceita rating REAL opcional — se passado, inclui
 * aggregateRating no JSON-LD. Se nao, omite o campo (evita "review spam"
 * flag do Google quando ainda nao ha reviews verdadeiras).
 *
 * Conforme reviews reais acumulam em doctor_reviews, automaticamente
 * passam a aparecer aqui (via getPlatformStats + getRealRatingForSchema).
 */
export function softwareAppSchema(rating?: {
  ratingValue: string;
  reviewCount: number;
}): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${SITE_URL}/#app`,
    name: SITE_NAME,
    operatingSystem: "iOS, Android, Web",
    applicationCategory: "HealthApplication",
    applicationSubCategory: "Nutrition",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    image: absoluteUrl(SEARCH_PREVIEW_ICON),
    offers: [
      {
        "@type": "Offer",
        price: "0",
        priceCurrency: "BRL",
        eligibleRegion: "BR",
      },
      {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        eligibleRegion: "US",
      },
    ],
    ...(rating && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: rating.ratingValue,
        reviewCount: String(rating.reviewCount),
        bestRating: "5",
        worstRating: "1",
      },
    }),
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

// ─── Page-scoped ─────────────────────────────────────────────────────────────

export function webPageSchema(input: {
  title: string;
  description: string;
  url: string;
  language?: SchemaLanguage;
  datePublished?: string;
  dateModified?: string;
  primaryImage?: string;
}): SchemaNode {
  const abs = absoluteUrl(input.url);
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${abs}#webpage`,
    url: abs,
    name: input.title,
    description: input.description,
    inLanguage: input.language ?? "pt-BR",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    ...(input.primaryImage && {
      primaryImageOfPage: { "@type": "ImageObject", url: absoluteUrl(input.primaryImage) },
    }),
    ...(input.datePublished && { datePublished: input.datePublished }),
    ...(input.dateModified && { dateModified: input.dateModified }),
  };
}

export function breadcrumbsSchema(items: Array<{ name: string; url: string }>): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

export function faqSchema(items: Array<{ question: string; answer: string }>): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: q.answer,
      },
    })),
  };
}

// ─── Profissionais ───────────────────────────────────────────────────────────

const SCHEMA_SPECIALTY: Record<string, string> = {
  nutricionista: "Nutrition",
  personal_trainer: "PhysicalTherapy",
  medico: "Medical",
  psicologo: "Psychiatric",
  fisioterapeuta: "PhysicalTherapy",
};

export function personSchema(input: {
  slug: string;
  name: string;
  specialty: string | null;
  specialtyLabel: string;
  bio?: string | null;
  photoUrl?: string | null;
  city?: string | null;
  crn?: string | null;
  rating?: { average: number; total: number } | null;
  pricePrimeira?: number | null;
}): SchemaNode {
  const url = absoluteUrl(`/nutricionistas/${input.slug}`);
  const schemaSpec = SCHEMA_SPECIALTY[input.specialty ?? ""] ?? "Medical";

  return {
    "@context": "https://schema.org",
    "@type": ["Person", "MedicalBusiness"],
    "@id": `${url}#person`,
    name: input.name,
    url,
    jobTitle: input.specialtyLabel,
    medicalSpecialty: schemaSpec,
    ...(input.photoUrl && { image: input.photoUrl }),
    ...(input.bio && { description: input.bio.slice(0, 500) }),
    ...(input.city && {
      address: { "@type": "PostalAddress", addressLocality: input.city, addressCountry: "BR" },
    }),
    ...(input.crn && {
      identifier: { "@type": "PropertyValue", propertyID: "CRN/CRM", value: input.crn },
    }),
    affiliation: { "@id": `${SITE_URL}/#organization` },
    worksFor: { "@id": `${SITE_URL}/#organization` },
    ...(input.rating && input.rating.total > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: input.rating.average.toFixed(1),
        reviewCount: input.rating.total,
        bestRating: 5,
        worstRating: 1,
      },
    }),
    ...(input.pricePrimeira != null && {
      makesOffer: {
        "@type": "Offer",
        priceCurrency: "BRL",
        price: input.pricePrimeira.toFixed(2),
        category: "Primeira consulta",
        availability: "https://schema.org/InStock",
      },
    }),
  };
}

// ─── Collection ──────────────────────────────────────────────────────────────

export function collectionPageSchema(input: {
  title: string;
  description: string;
  url: string;
  language?: SchemaLanguage;
  itemCount?: number;
}): SchemaNode {
  const abs = absoluteUrl(input.url);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${abs}#collection`,
    url: abs,
    name: input.title,
    description: input.description,
    inLanguage: input.language ?? "pt-BR",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    ...(input.itemCount != null && {
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: input.itemCount,
      },
    }),
  };
}

// ─── Article (blog) ──────────────────────────────────────────────────────────

export function articleSchema(input: {
  title: string;
  description: string;
  url: string;
  language?: SchemaLanguage;
  image?: string;
  datePublished: string;
  dateModified?: string;
  authorName?: string;
}): SchemaNode {
  const abs = absoluteUrl(input.url);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${abs}#article`,
    headline: input.title,
    description: input.description,
    url: abs,
    inLanguage: input.language ?? "pt-BR",
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    image: input.image ? absoluteUrl(input.image) : absoluteUrl(SEARCH_PREVIEW_ICON),
    publisher: { "@id": `${SITE_URL}/#organization` },
    author: {
      "@type": "Person",
      name: input.authorName ?? "Equipe Apexy",
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": abs },
  };
}

// ─── About + Contact + Founder ───────────────────────────────────────────────

/**
 * Schema pra pagina "/sobre" (institucional). Reforca E-E-A-T pro Google
 * (especialmente importante em YMYL/saude).
 */
export function aboutPageSchema(input: {
  title: string;
  description: string;
  url: string;
  language?: SchemaLanguage;
}): SchemaNode {
  const abs = absoluteUrl(input.url);
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${abs}#aboutpage`,
    url: abs,
    name: input.title,
    description: input.description,
    inLanguage: input.language ?? "pt-BR",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#organization` },
    mainEntity: { "@id": `${SITE_URL}/#organization` },
  };
}

/**
 * Schema pra pagina "/contato".
 */
export function contactPageSchema(input: {
  title: string;
  description: string;
  url: string;
  language?: SchemaLanguage;
}): SchemaNode {
  const abs = absoluteUrl(input.url);
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${abs}#contactpage`,
    url: abs,
    name: input.title,
    description: input.description,
    inLanguage: input.language ?? "pt-BR",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#organization` },
  };
}

/**
 * Schema do fundador. Vai como Person separado + linkado ao Organization
 * via founder/employee. Importante pra E-E-A-T em saude — Google quer
 * saber quem esta por tras de conteudo medico/nutricional.
 *
 * Inclua sameAs apontando pra LinkedIn pessoal (signal forte de identidade).
 */
export function founderSchema(input: {
  name: string;
  jobTitle: string;
  bio: string;
  imageUrl?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
}): SchemaNode {
  const sameAs: string[] = [];
  if (input.linkedinUrl) sameAs.push(input.linkedinUrl);
  if (input.twitterUrl) sameAs.push(input.twitterUrl);

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}/sobre#founder`,
    name: input.name,
    jobTitle: input.jobTitle,
    description: input.bio,
    worksFor: { "@id": `${SITE_URL}/#organization` },
    ...(input.imageUrl && { image: absoluteUrl(input.imageUrl) }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

// ─── Graph wrapper ───────────────────────────────────────────────────────────

/**
 * Empacota multiplos schemas em um unico <script> via `@graph`.
 * Google prefere isto a multiplos <script> separados.
 */
export function schemaGraph(nodes: SchemaNode[]): SchemaNode {
  return {
    "@context": "https://schema.org",
    "@graph": nodes.map(({ "@context": _ctx, ...rest }) => rest),
  };
}
