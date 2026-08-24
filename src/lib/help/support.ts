const FALLBACK_PHONE = '5500000000000';

export function buildWhatsAppUrl(name?: string): string {
  const phone = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || FALLBACK_PHONE;
  const cleanPhone = phone.replace(/\D/g, '');
  const trimmed = name?.trim();
  const firstName = trimmed ? trimmed.split(/\s+/)[0] : undefined;
  const text = firstName ? `Oi, sou ${firstName} pela Apex` : 'Oi, vim da Apex';
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
