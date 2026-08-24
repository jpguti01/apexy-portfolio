import QRCode from 'qrcode';

/**
 * Gera QR code como data URL pronto pra <Image src=...> do react-pdf.
 * PNG renderiza melhor no PDF que SVG inline. Erro-correction 'M' (médio)
 * equilibra tamanho e robustez de scan.
 */
export async function generateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    margin: 1,
    width: 240, // 80pt @ 3x density
    color: { dark: '#0a1400', light: '#ffffff' },
  });
}
