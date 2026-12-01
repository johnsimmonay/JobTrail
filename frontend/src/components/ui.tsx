/*
  Small building blocks shared by every page.
  Keeping the Tailwind classes here means a button looks the same everywhere,
  and a style change happens in one place.
*/
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { buttonClass, type ButtonVariant } from '../lib/styles'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonProps) {
  // type="button" by default: a plain <button> inside a <form> would otherwise submit it.
  return <button type={type} className={buttonClass(variant, className)} {...props} />
}

interface FieldProps {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}

/** A label + input + error message, wired together for screen readers. */
export function Field({ label, htmlFor, error, hint, children, className = '' }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-stone-700">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-sm text-rose-700">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-stone-500">{hint}</p>
      ) : null}
    </div>
  )
}

/** A full-width message box for errors coming back from the API. */
export function Alert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
      {children}
    </div>
  )
}
