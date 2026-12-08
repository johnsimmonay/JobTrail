import { apiFetch } from './client'
import type { Token, User } from './types'

/*
  POST /auth/login uses FastAPI's OAuth2PasswordRequestForm.
  That expects a *form* body (not JSON) with fields named `username` and `password`.
  Our "username" is the email.
*/
export function login(email: string, password: string): Promise<Token> {
  const form = new URLSearchParams({ username: email, password })
  return apiFetch<Token>('/auth/login', { method: 'POST', body: form })
}

export function register(email: string, password: string): Promise<User> {
  return apiFetch<User>('/auth/register', { method: 'POST', body: { email, password } })
}

export function getMe(): Promise<User> {
  return apiFetch<User>('/auth/me')
}
