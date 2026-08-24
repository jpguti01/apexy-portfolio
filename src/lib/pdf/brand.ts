export interface DoctorBrand {
  accentColor: string;        // #RRGGBB
  accentColorSoft: string;    // rgba(R,G,B,0.15)
  logoUrl: string | null;     // brand_logo_url ou null (usa photo se null)
  photoUrl: string;           // photo_url ou Apexy default
  tagline: string;            // tagline doctor ou frase Apexy default
  publicSlug: string | null;  // pra QR doctor
}

interface DoctorSettingsLike {
  accent_color?: string | null;
  brand_logo_url?: string | null;
  photo_url?: string | null;
  tagline?: string | null;
}

interface DoctorLike {
  public_slug?: string | null;
}

const DEFAULT_ACCENT = '#d4f56a';
const DEFAULT_PHOTO = 'https://api.dicebear.com/7.x/initials/png?seed=Apexy';
const DEFAULT_TAGLINE = 'Sua jornada de saúde, do jeito Apexy.';

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * @react-pdf/renderer's <Image> só renderiza raster (PNG/JPG/GIF/BMP/WebP).
 * SVG passa pelo pdfkit que crasha em alguns elementos (ex: <mask> do DiceBear
 * avataaars). Sanitizamos no resolver: SVGs do DiceBear viram PNG no mesmo
 * endpoint; outros SVGs caem no DEFAULT_PHOTO (que já é PNG).
 */
function sanitizePhotoUrl(url: string | null | undefined): string {
  if (!url) return DEFAULT_PHOTO;
  if (url.includes('api.dicebear.com') && url.includes('/svg')) {
    return url.replace('/svg', '/png');
  }
  if (/\.svg(\?|$)/i.test(url) || url.includes('/svg?')) {
    return DEFAULT_PHOTO;
  }
  return url;
}

export function resolveDoctorBrand(
  settings: DoctorSettingsLike | null,
  doctor: DoctorLike | null
): DoctorBrand {
  const accentColor = settings?.accent_color ?? DEFAULT_ACCENT;
  return {
    accentColor,
    accentColorSoft: hexToRgba(accentColor, 0.15),
    logoUrl: settings?.brand_logo_url ?? null,
    photoUrl: sanitizePhotoUrl(settings?.photo_url),
    tagline: settings?.tagline ?? DEFAULT_TAGLINE,
    publicSlug: doctor?.public_slug ?? null,
  };
}
