import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AuthShell } from '../components/AuthShell'
import { Alert, Button, Field } from '../components/ui'
import { inputClass } from '../lib/styles'

const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})
type LoginValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const { login } = useAuth()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  // handleSubmit only calls this after the Zod schema passes.
  async function onSubmit(values: LoginValues) {
    try {
      // No navigate() here: once login() stores the token, <GuestOnly> redirects
      // to the page the user originally asked for (see RequireAuth.tsx).
      await login(values.email, values.password)
    } catch (error) {
      // "root" is react-hook-form's slot for errors that belong to the whole form.
      const message = error instanceof ApiError ? error.message : 'Something went wrong. Try again.'
      setError('root', { message })
    }
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Pick up where you left off."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-stone-900 underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      {/* noValidate turns off the browser's own popups; Zod shows our messages instead. */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {errors.root && <Alert>{errors.root.message}</Alert>}

        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className={inputClass}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
          />
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className={inputClass}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
        </Field>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthShell>
  )
}
