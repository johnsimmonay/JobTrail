import type { ReactNode } from 'react'
import { Logo } from './Layout'

/** Shared frame for the login and register pages. */
export function AuthShell({ title, subtitle, children, footer }: {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <div className="min-h-dvh px-4 py-10 sm:py-20">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-10 flex items-center gap-2 font-semibold tracking-tight">
          <Logo />
          JobTrail
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 mb-8 text-stone-500">{subtitle}</p>
        {children}
        <p className="mt-8 border-t border-stone-200 pt-6 text-sm text-stone-500">{footer}</p>
      </div>
    </div>
  )
}
