import type { ReactNode } from 'react'
import clsx from 'clsx'

export function EmptyState({ icon, title, description, action, className, compact }: {
  icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string; compact?: boolean
}) {
  return (
    <div className={clsx('flex flex-col items-center justify-center text-center', compact ? 'gap-2 py-6' : 'gap-3 py-12', className)}>
      {icon && <div className="grid h-11 w-11 place-items-center rounded-full bg-hover text-muted">{icon}</div>}
      <div>
        <p className="text-[13px] font-medium">{title}</p>
        {description && <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <p className="text-[13px] text-danger">{message}</p>
      {onRetry && (
        <button className="text-xs text-accent hover:underline" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-md bg-hover', className)} />
}
