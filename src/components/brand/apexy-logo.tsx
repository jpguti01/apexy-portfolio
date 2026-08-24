import Image from 'next/image'
import { cn } from '@/lib/utils'

interface SymbolProps {
  size?: number
  className?: string
  priority?: boolean
}

// Ícone original com fundo transparente real.
export function ApexySymbol({ size = 80, className, priority = false }: SymbolProps) {
  return (
    <Image
      src="/brand/apexy-icon-t.png"
      alt="APEXY"
      width={size}
      height={size}
      priority={priority}
      className={cn('object-contain', className)}
      style={{ width: size, height: size }}
    />
  )
}

type WordmarkSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

interface WordmarkProps {
  size?: WordmarkSize
  /** Largura explícita em CSS (ex: "280px", "70vw"). Sobrescreve `size`. */
  width?: string
  className?: string
  priority?: boolean
}

// Native dimensions of the Design 2.0 wordmark PNG.
const WORDMARK_NATIVE_W = 667
const WORDMARK_NATIVE_H = 121

// Largura em px por tamanho — wordmark agora é retangular (~5.5:1),
// altura é derivada automaticamente via height:auto + native intrinsic.
const WORDMARK_WIDTH: Record<WordmarkSize, number> = {
  xs: 100,
  sm: 160,
  md: 220,
  lg: 280,
  xl: 360,
  '2xl': 480,
}

// Nome original com fundo transparente real.
export function ApexyWordmark({ size = 'md', width, className, priority = false }: WordmarkProps) {
  const w = width ?? WORDMARK_WIDTH[size]
  return (
    <Image
      src="/brand/apexy-wordmark-t.png"
      alt="APEXY"
      width={WORDMARK_NATIVE_W}
      height={WORDMARK_NATIVE_H}
      priority={priority}
      className={cn('object-contain', className)}
      style={{ width: typeof w === 'number' ? w : w, height: 'auto' }}
    />
  )
}

interface LockupProps {
  size?: number
  wordmarkSize?: WordmarkSize
  orientation?: 'vertical' | 'horizontal'
  className?: string
}

export function ApexyLockup({
  size = 96,
  wordmarkSize = 'md',
  orientation = 'vertical',
  className,
}: LockupProps) {
  return (
    <div
      className={cn(
        'flex items-center',
        orientation === 'vertical' ? 'flex-col gap-5' : 'flex-row gap-3',
        className
      )}
    >
      <ApexySymbol size={size} />
      <ApexyWordmark size={wordmarkSize} />
    </div>
  )
}
