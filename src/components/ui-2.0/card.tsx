import { forwardRef, type HTMLAttributes } from 'react'
import { twMerge } from 'tailwind-merge'

export interface Card2Props extends HTMLAttributes<HTMLDivElement> {
  /** Apply built-in padding (default true). */
  padded?: boolean
  /** Use the larger radius variant. */
  lg?: boolean
  /** Apply glass material gradient. */
  glass?: boolean
  /** Hover-elevate. */
  hover?: boolean
}

export const Card2 = forwardRef<HTMLDivElement, Card2Props>(function Card2(
  { padded = true, lg = false, glass = true, hover = false, className, style, children, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      data-design="2.0"
      data-glass={glass ? 'true' : undefined}
      data-hover={hover ? 'true' : undefined}
      style={glass ? { backgroundImage: 'var(--material-card)', ...style } : style}
      className={twMerge(
        'card2 border transition-shadow',
        glass ? '' : 'bg-[var(--color-bg2)]',
        'border-[var(--color-border)]',
        lg ? 'rounded-cardLg' : 'rounded-card',
        padded ? 'p-[18px]' : '',
        hover ? 'hover:shadow-[var(--shadow-elevated)]' : '',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
})
