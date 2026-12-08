/*
  Where the JWT access token lives between page reloads.

  We use localStorage because it is simple and survives a refresh.
  Trade-off to know for interviews: any JavaScript on the page can read
  localStorage, so an XSS bug could steal the token. The safer alternative is
  an httpOnly cookie set by the backend, which JavaScript cannot read at all.
*/
const TOKEN_KEY = 'jobtrail.token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}
