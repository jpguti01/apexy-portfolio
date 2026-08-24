import { forwardRef, type HTMLAttributes } from 'react'
import { twMerge } from 'tailwind-merge'

type Size = 24 | 32 | 40 | 48 | 56 | 64

export interface Avatar2Props extends HTMLAttributes<HTMLDivElement> {
  initials: string
  size?: Size
  /** Custom background color (CSS string). Defaults to a deterministic hash of initials. */
  color?: string
  src?: string
  alt?: string
}

function deterministicColor(s: string): string {
  const palette = ['var(--brand-lime)', 'var(--brand-orange)', 'var(--brand-teal)', 'var(--brand-purple)', 'var(--brand-red)']
  let hash = 0
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0
  return palette[Math.abs(hash) % palette.length]
}

export const Avatar2 = forwardRef<HTMLDivElement, Avatar2Props>(function Avatar2(
  { initials, size = 40, color, src, alt, className, ...rest },
  ref,
) {
  const bg = color ?? deterministicColor(initials)
  const fontSize = Math.round(size * 0.4)
  return (
    <div
      ref={ref}
      data-design="2.0"
      style={{ width: size, height: size, background: src ? undefined : bg, fontSize }}
      className={twMerge(
        'inline-flex items-center justify-center rounded-full font-syne font-bold text-[#0a0a0a] overflow-hidden',
        className,
      )}
      {...rest}
    >
      {src ? (

        <img src={src} alt={alt ?? initials} width={size} height={size} className="h-full w-full object-cover" />
      ) : (
        initials.slice(0, 2).toUpperCase()
      )}
    </div>
  )
})
