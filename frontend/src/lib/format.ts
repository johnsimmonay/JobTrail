import type { ApplicationStatus, JobPlatform } from '../api/types'

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
}

export const SOURCE_LABELS: Record<JobPlatform, string> = {
  linkedin: 'LinkedIn',
  jobstreet: 'JobStreet',
  indeed: 'Indeed',
  kalibrr: 'Kalibrr',
  company_website: 'Company website',
  other: 'Other',
}

const dateFormatter = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/*
  "2026-11-30" -> "Nov 30, 2026".
  We split the string ourselves instead of new Date("2026-11-30"), because that
  is read as midnight UTC and can show the previous day in some time zones.
*/
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number)
  return dateFormatter.format(new Date(year, month - 1, day))
}

/** Like formatDate, but drops the year when it is this year: "Nov 30". Good for tables. */
export function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number)
  const date = new Date(year, month - 1, day)
  if (year === new Date().getFullYear()) {
    return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(date)
  }
  return dateFormatter.format(date)
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )
}

/** Today as "YYYY-MM-DD" in the user's own time zone (the value an <input type="date"> uses). */
export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** "https://www.linkedin.com/jobs/123" -> "linkedin.com" */
export function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
