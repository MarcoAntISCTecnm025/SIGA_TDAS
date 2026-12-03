import { cn, iniciales, tonoAvatar } from '@/lib/utils'

export function Avatar({
  nombre,
  tamano = 'md',
  className,
}: {
  nombre: string
  tamano?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const tamanos = {
    sm: 'h-8 w-8 text-2xs',
    md: 'h-10 w-10 text-xs',
    lg: 'h-14 w-14 text-base',
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold',
        tamanos[tamano],
        tonoAvatar(nombre),
        className,
      )}
    >
      {iniciales(nombre)}
    </span>
  )
}
