import type {
  InputHTMLAttributes,
  ReactNode,
  Ref,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Field({
  label,
  htmlFor,
  error,
  hint,
  requerido,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  requerido?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="label-base">
        {label}
        {requerido && (
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  )
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>
  invalido?: boolean
}

export function Input({ className, invalido, ref, ...props }: InputProps) {
  return (
    <input
      ref={ref}
      aria-invalid={invalido || undefined}
      className={cn('input-base', invalido && 'border-danger focus:border-danger focus:ring-danger/20', className)}
      {...props}
    />
  )
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  ref?: Ref<HTMLSelectElement>
  invalido?: boolean
}

export function Select({ className, invalido, ref, children, ...props }: SelectProps) {
  return (
    <select
      ref={ref}
      aria-invalid={invalido || undefined}
      className={cn(
        'input-base appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9',
        "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")]",
        invalido && 'border-danger',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: Ref<HTMLTextAreaElement>
  invalido?: boolean
}

export function Textarea({ className, invalido, ref, ...props }: TextareaProps) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalido || undefined}
      className={cn('input-base min-h-[96px] resize-y', invalido && 'border-danger', className)}
      {...props}
    />
  )
}
