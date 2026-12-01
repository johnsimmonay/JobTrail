import { describe, expect, it } from 'vitest'
import { applicationSchema, emptyApplicationForm } from './applicationSchema'

const valid = { ...emptyApplicationForm(), company_name: 'Acme', job_title: 'Backend Developer' }

describe('applicationSchema', () => {
  it('turns empty optional fields into null for the API', () => {
    const result = applicationSchema.parse(valid)
    expect(result.source).toBeNull()
    expect(result.job_url).toBeNull()
    expect(result.location).toBeNull()
    expect(result.notes).toBeNull()
  })

  it('trims text fields', () => {
    const result = applicationSchema.parse({ ...valid, company_name: '  Acme  ', location: '  ' })
    expect(result.company_name).toBe('Acme')
    expect(result.location).toBeNull()
  })

  it('requires company and job title', () => {
    const result = applicationSchema.safeParse({ ...valid, company_name: ' ', job_title: '' })
    expect(result.success).toBe(false)
    const fields = result.error?.issues.map((issue) => issue.path[0])
    expect(fields).toEqual(expect.arrayContaining(['company_name', 'job_title']))
  })

  it('rejects a company name longer than 100 characters', () => {
    expect(applicationSchema.safeParse({ ...valid, company_name: 'a'.repeat(101) }).success).toBe(false)
  })

  it.each(['linkedin.com/jobs/1', 'ftp://example.com', 'not a url'])('rejects the link %s', (job_url) => {
    expect(applicationSchema.safeParse({ ...valid, job_url }).success).toBe(false)
  })

  it('accepts an https link', () => {
    const result = applicationSchema.parse({ ...valid, job_url: 'https://example.com/jobs/1' })
    expect(result.job_url).toBe('https://example.com/jobs/1')
  })
})
