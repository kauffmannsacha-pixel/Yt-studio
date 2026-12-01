import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import clsx from 'clsx'
import { Loader2 } from 'lucide-react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'brand'
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md'
  icon?: ReactNode
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'secondary', size = 'md', icon, loading, className, children, disabled, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-7 px-3 text-xs' : 'h-9 px-4 text-[13px]',
        variant === 'primary' && 'bg-accent text-white hover:brightness-110 dark:text-[#0f0f0f]',
        variant === 'brand' && 'bg-brand text-white hover:brightness-110',
        variant === 'secondary' && 'bg-hover text-fg hover:bg-line',
        variant === 'ghost' && 'text-fg hover:bg-hover',
        variant === 'danger' && 'bg-danger/15 text-danger hover:bg-danger/25',
        className
      )}
      {...rest}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : icon}
      {children}
    </button>
  )
})
