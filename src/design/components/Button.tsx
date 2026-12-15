import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 font-display font-semibold tracking-wide rounded-xl transition-all duration-200 select-none disabled:opacity-45 disabled:pointer-events-none active:scale-[0.98]'
const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-[#7a3cff] to-neon-purple text-white uppercase shadow-[0_0_0_1px_rgb(180_140_255/0.55),0_8px_30px_-8px_rgb(152_94_255/0.9)] hover:brightness-115 hover:shadow-[0_0_0_1px_rgb(200_170_255/0.8),0_10px_38px_-6px_rgb(152_94_255/1)]',
  secondary: 'bg-raised/80 text-ink border border-line-strong hover:border-neon-purple/60 hover:bg-raised',
  ghost: 'text-dim hover:text-ink hover:bg-white/5',
  danger: 'bg-neon-red/15 text-[#ff8a9a] border border-neon-red/40 hover:bg-neon-red/25',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-13 px-7 text-base',
}

export function buttonClasses(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(base, variants[variant], sizes[size], className)
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, className, children, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
    </button>
  )
})

export function ButtonLink({ variant = 'primary', size = 'md', icon, className, children, ...rest }: LinkProps & { variant?: Variant; size?: Size; icon?: ReactNode }) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}
