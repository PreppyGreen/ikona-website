import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const username = 'uat-reviewer'
const password = 'uat-review-secret'
const token = Buffer.from(`${username}:${password}`, 'utf8').toString('base64')
const origin = 'origin-secret-for-the-unit-test'

function overridesFrom(text: string) {
  return text.split('\n').flatMap((line) => {
    const body = line.startsWith('- ') ? line.slice(2) : ''
    const previous = body.match(/^ParameterKey=([A-Za-z][A-Za-z0-9]*),UsePreviousValue=true$/)
    if (previous?.[1]) {
      return [{ ParameterKey: previous[1], UsePreviousValue: true }]
    }
    const value = body.match(/^([A-Za-z][A-Za-z0-9]*): "(.*)"$/)
    if (!value?.[1] || value[2] === undefined) {
      return []
    }
    return [{ ParameterKey: value[1], ParameterValue: value[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\') }]
  })
}

function run(file: string, extra: NodeJS.ProcessEnv = {}, stackExists = false) {
  const directory = mkdtempSync(join(tmpdir(), 'ikona-overrides-'))
  const out = join(directory, 'overrides.yaml')
  const result = spawnSync('python3', [
    'scripts/prepare-deploy-overrides.py',
    file,
    '--expect',
    'uat',
    ...(stackExists ? ['--stack-exists'] : []),
    '--out',
    out,
  ], {
    encoding: 'utf8',
    env: {
      ...process.env,
      IKONA_CERTIFICATE_ARN: 'arn:aws:acm:us-east-1:123456789012:certificate/11111111-1111-1111-1111-111111111111',
      IKONA_ORIGIN_SECRET: origin,
      IKONA_BASIC_AUTH_USERNAME: username,
      IKONA_BASIC_AUTH_PASSWORD: password,
      ...extra,
    },
  })
  const written = result.status === 0 ? readFileSync(out, 'utf8') : ''
  rmSync(directory, { recursive: true, force: true })
  return { ...result, written }
}

describe('UAT deploy overrides', () => {
  it('derives the CloudFront token without printing the password', () => {
    const result = run('infrastructure/parameters/uat.json', {
      IKONA_BASIC_AUTH_TOKEN: 'SHOULD-NOT-APPEAR',
    })
    const output = `${result.stdout}${result.stderr}`
    expect(result.status, output).toBe(0)
    expect(output).not.toContain(password)
    expect(output).not.toContain(token)
    expect(output).not.toContain(origin)
    expect(output).not.toContain('SHOULD-NOT-APPEAR')
    expect(output).toContain('BasicAuthToken: environment')
    const overrides = overridesFrom(result.written)
    expect(overrides.find(item => item.ParameterKey === 'BasicAuthToken')?.ParameterValue).toBe(token)
    expect(overrides.find(item => item.ParameterKey === 'EnableBasicAuth')?.ParameterValue).toBe('true')
    expect(overrides.find(item => item.ParameterKey === 'EnvironmentName')?.ParameterValue).toBe('uat')
  })

  it('refuses to deploy UAT with basic authentication disabled', () => {
    const directory = mkdtempSync(join(tmpdir(), 'ikona-parameters-'))
    const file = join(directory, 'uat.json')
    const parameters = JSON.parse(readFileSync('infrastructure/parameters/uat.json', 'utf8')) as Array<{ ParameterKey: string, ParameterValue: string }>
    for (const item of parameters) {
      if (item.ParameterKey === 'EnableBasicAuth') {
        item.ParameterValue = 'false'
      }
    }
    writeFileSync(file, JSON.stringify(parameters))
    try {
      const result = run(file)
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('UAT basic authentication must stay enabled')
      expect(`${result.stdout}${result.stderr}`).not.toContain(password)
      expect(result.written).toBe('')
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })

  it('refuses a short password without echoing it', () => {
    const result = run('infrastructure/parameters/uat.json', {
      IKONA_BASIC_AUTH_PASSWORD: 'too-short',
    })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('at least 16 characters')
    expect(`${result.stdout}${result.stderr}`).not.toContain('too-short')
  })
})
