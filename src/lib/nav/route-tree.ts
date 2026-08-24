/**
 * Direção da transição de página entre rotas.
 *
 * - `left`: rota destino é mais profunda (e.g. /pacientes → /pacientes/abc)
 * - `right`: rota destino é mais rasa (e.g. /pacientes/abc → /pacientes)
 * - `fade`: laterais (mesmo nível, sub-árvores diferentes) ou mesma rota
 *
 * Apex Excellence Foundation PR 7/16.
 */
export type RouteDirection = 'left' | 'right' | 'fade'

function normalize(path: string): string {
  return path.replace(/\/+$/, '') || '/'
}

export function getRouteDirection(from: string, to: string): RouteDirection {
  const fromN = normalize(from)
  const toN = normalize(to)
  if (fromN === toN) return 'fade'

  const fromSegs = fromN.split('/').filter(Boolean)
  const toSegs = toN.split('/').filter(Boolean)

  // Quantos segmentos coincidem do início
  const minLen = Math.min(fromSegs.length, toSegs.length)
  let sharedPrefix = 0
  for (let i = 0; i < minLen; i++) {
    if (fromSegs[i] !== toSegs[i]) break
    sharedPrefix++
  }

  // De /a/b pra /a/b/c → from contido em to, vai mais fundo → left
  if (sharedPrefix === fromSegs.length && toSegs.length > fromSegs.length) {
    return 'left'
  }

  // De /a/b/c pra /a/b → to contido em from, voltou → right
  if (sharedPrefix === toSegs.length && fromSegs.length > toSegs.length) {
    return 'right'
  }

  // Divergiram em algum segmento → laterais
  return 'fade'
}
