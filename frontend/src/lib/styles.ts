/*
  Shared Tailwind class strings. They live in a plain .ts file (not a component file)
  so React's fast refresh keeps working: component files should only export components.
*/
import type { ApplicationStatus } from '../api/types'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium ' +
  'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50'

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-stone-900 text-stone-50 hover:bg-stone-700',
  secondary: 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-100',
  ghost: 'text-stone-600 hover:bg-stone-200/60 hover:text-stone-900',
  danger: 'bg-rose-700 text-white hover:bg-rose-800',
}

/** Returns the classes for a button look. Also used on <Link> so links can look like buttons. */
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `${buttonBase} ${buttonVariants[variant]} ${extra}`
}

export const inputClass =
  'block w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 ' +
  'placeholder:text-stone-400 transition-colors duration-150 ' +
  'focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900 ' +
  'aria-invalid:border-rose-600 aria-invalid:focus:ring-rose-600'


/*
  Colour is reserved for meaning in this UI: each status has one colour,
  shown as a small dot next to the word. The word is always there too,
  so the status never depends on colour alone (accessibility).
*/
export const STATUS_DOT: Record<ApplicationStatus, string> = {
  applied: 'bg-sky-600',
  interview: 'bg-amber-500',
  offer: 'bg-emerald-600',
  rejected: 'bg-stone-400',
}

