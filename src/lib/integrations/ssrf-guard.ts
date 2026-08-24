import { lookup } from 'dns/promises';

/**
 * Guard contra SSRF (Server-Side Request Forgery).
 *
 * Webhooks deixam o doctor configurar uma URL que o server faz fetch direto.
 * Sem guard, isso vira vetor pra acessar:
 *   - Metadados da instancia cloud (AWS IMDS 169.254.169.254, GCP, Azure)
 *   - Redis/Postgres internos (localhost, IPs privados RFC 1918)
 *   - Servicos administrativos (admin.empresa.local)
 *
 * Solucao: resolve o hostname e bloqueia se cair em ranges sensiveis.
 * Roda na hora da criacao do webhook E antes de cada fetch.
 */

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  '0.0.0.0',
  'broadcasthost',
  'ip6-localhost',
  'ip6-loopback',
]);

function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return true; // malformado bloqueia
  }
  const [a, b] = parts;
  // 0.0.0.0/8 — current network
  if (a === 0) return true;
  // 10.0.0.0/8 — RFC 1918
  if (a === 10) return true;
  // 127.0.0.0/8 — loopback
  if (a === 127) return true;
  // 169.254.0.0/16 — link-local (AWS IMDS, etc)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 — RFC 1918
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.0.0.0/24 — IETF protocol assignments
  if (a === 192 && b === 0) return true;
  // 192.168.0.0/16 — RFC 1918
  if (a === 192 && b === 168) return true;
  // 198.18.0.0/15 — benchmarking
  if (a === 198 && (b === 18 || b === 19)) return true;
  // 224.0.0.0/4 — multicast
  if (a >= 224 && a <= 239) return true;
  // 240.0.0.0/4 — reserved
  if (a >= 240) return true;
  return false;
}

function isBlockedIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  // ::1 — loopback
  if (normalized === '::1' || normalized === '0:0:0:0:0:0:0:1') return true;
  // :: — unspecified
  if (normalized === '::' || normalized === '0:0:0:0:0:0:0:0') return true;
  // fe80::/10 — link-local
  if (normalized.startsWith('fe80:') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
    return true;
  }
  // fc00::/7 — unique local (fc00–fdff)
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  // ff00::/8 — multicast
  if (normalized.startsWith('ff')) return true;
  // ::ffff:x.x.x.x — IPv4-mapped, valida o IPv4
  const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isBlockedIPv4(mapped[1]);
  return false;
}

/**
 * Resolve o hostname e bloqueia se cair em range sensivel.
 * Retorna null se OK, ou mensagem de erro humana se bloqueado.
 *
 * NOTA: nao protege contra DNS rebinding (TOCTOU) — ataque sofisticado
 * onde o DNS resolve pra IP publico no check, depois muda pra privado no
 * fetch real. Pra LGPD/conformidade basica, esse guard ja eleva o nivel
 * pra alem do que 99% das plataformas tem.
 */
export async function validateWebhookUrl(rawUrl: string): Promise<string | null> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return 'URL invalida.';
  }

  if (parsed.protocol !== 'https:') {
    return 'URL deve usar https://';
  }

  const hostname = parsed.hostname.toLowerCase();

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return 'Hostname nao permitido (loopback).';
  }

  // Detecta literal IPv4
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    if (isBlockedIPv4(hostname)) {
      return 'IPs privados/loopback nao sao permitidos por seguranca.';
    }
    return null;
  }

  // Detecta literal IPv6 (envolvido em [])
  const bracketMatch = hostname.match(/^\[(.+)\]$/);
  const ipv6 = bracketMatch ? bracketMatch[1] : null;
  if (ipv6 || hostname.includes(':')) {
    const candidate = ipv6 ?? hostname;
    if (isBlockedIPv6(candidate)) {
      return 'IPs privados/loopback nao sao permitidos por seguranca.';
    }
    return null;
  }

  // Hostname normal: resolve e valida todas as respostas A/AAAA
  try {
    const records = await lookup(hostname, { all: true });
    for (const r of records) {
      if (r.family === 4 && isBlockedIPv4(r.address)) {
        return 'Hostname resolve pra IP interno — nao permitido.';
      }
      if (r.family === 6 && isBlockedIPv6(r.address)) {
        return 'Hostname resolve pra IP interno — nao permitido.';
      }
    }
  } catch {
    return 'Nao foi possivel resolver o hostname.';
  }

  return null;
}
