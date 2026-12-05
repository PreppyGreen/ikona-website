import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

const token = Buffer.from('uat-reviewer:uat-review-secret', 'utf8').toString('base64')
const yaml = readFileSync('infrastructure/templates/website.yaml', 'utf8')
const live = readFileSync('infrastructure/parameters/live.json', 'utf8')
const uat = readFileSync('infrastructure/parameters/uat.json', 'utf8')
const role = readFileSync('infrastructure/templates/circleci-oidc.yaml', 'utf8')

function functionSource() {
  const start = yaml.indexOf('function handler(event) {')
  const marker = yaml.indexOf('return diff === 0;', start)
  const close = yaml.indexOf('}', marker)
  return yaml.slice(start, close + 1).replaceAll('${BasicAuthToken}', token)
}

function invoke(event: { request: { uri: string, method: string, headers: Record<string, { value: string }> } }) {
  const sandbox: { event: typeof event, result?: { statusCode?: number, headers?: Record<string, { value: string }> } } = { event }
  runInNewContext(`${functionSource()}\nresult = handler(event);`, sandbox)
  return sandbox.result
}

describe('UAT CloudFront basic authentication', () => {
  it('rejects a missing, incorrect, or bearer credential', () => {
    for (const authorization of [undefined, { value: `Basic ${Buffer.from('uat-reviewer:wrong-password').toString('base64')}` }, { value: 'Bearer staff-session' }]) {
      const response = invoke({
        request: {
          uri: '/shop',
          method: 'GET',
          headers: authorization ? { authorization } : {},
        },
      })
      expect(response.statusCode).toBe(401)
      expect(response.headers?.['www-authenticate']?.value).toContain('Basic realm="IKONA UAT"')
      expect(response.headers?.['x-robots-tag']?.value).toBe('noindex, nofollow, noarchive')
      expect(response.headers?.['cache-control']?.value).toContain('no-store')
    }
  })

  it('accepts the shared credential and removes it before the origin', () => {
    const request = {
      uri: '/api/basket',
      method: 'POST',
      headers: { authorization: { value: `Basic ${token}` }, cookie: { value: 'ikona_basket=line' } },
    }
    const response = invoke({ request })
    expect(response).toBe(request)
    expect(request.headers.authorization).toBeUndefined()
    expect(request.headers.cookie?.value).toBe('ikona_basket=line')

    const scheme = {
      uri: '/account/callback',
      method: 'GET',
      headers: { authorization: { value: `bAsIc ${token}` } },
    }
    expect(invoke({ request: scheme })).toBe(scheme)
    expect(scheme.headers.authorization).toBeUndefined()
  })

  it('leaves robots.txt public', () => {
    const request = { uri: '/robots.txt', method: 'GET', headers: {} }
    expect(invoke({ request })).toBe(request)
    const robots = yaml.slice(yaml.indexOf('PathPattern: /robots.txt'), yaml.indexOf('PathPattern: /api'))
    expect(robots).not.toContain('FunctionAssociations')
  })

  it('attaches the gate to pages, static assets, and API behaviours', () => {
    expect(yaml.match(/FunctionAssociations:/g)?.length).toBe(16)
    expect(yaml).toContain('PathPattern: /_nuxt/*')
    expect(yaml).toContain('PathPattern: /images/*')
    expect(yaml).toContain('PathPattern: /brand/*')
    expect(yaml).toContain('PathPattern: /account/callback')
    expect(yaml).toContain('BasicAuthOnlyOnUat')
    expect(yaml).toContain('uat.ikonahair.com')
    expect(yaml).toContain("NUXT_ORIGIN_VERIFY: \"true\"")
    expect(yaml).toContain('Headers: ["Accept", "Accept-Language", "Content-Type", "Origin", "Referer"]')
    expect(yaml).not.toContain('Headers: ["Accept", "Accept-Language", "Content-Type", "Origin", "Referer", "Authorization"]')
  })

  it('enables the gate for UAT only and keeps the token out of git', () => {
    expect(uat).toContain('"EnableBasicAuth", "ParameterValue": "true"')
    expect(uat).toContain('"BasicAuthToken", "ParameterValue": ""')
    expect(live).toContain('"EnableBasicAuth", "ParameterValue": "false"')
    expect(live).toContain('"DomainName", "ParameterValue": "ikonahair.com"')
    expect(yaml).toContain('${BasicAuthToken}')
    expect(yaml).not.toContain(token)
  })

  it('permits the deploy role to publish only the UAT function', () => {
    expect(role).toContain('arn:aws:cloudfront::${AWS::AccountId}:function/uat-ikona-basic-auth')
    expect(role).toContain('cloudfront:CreateFunction')
    expect(role).toContain('cloudfront:PublishFunction')
    expect(role).toContain('cloudfront:DeleteFunction')
    expect(role).not.toContain('function/*')
    const deletion = role.slice(role.indexOf('Sid: UatDistributionDelete'), role.indexOf('Sid: UatBasicAuthFunctionCreate'))
    expect(deletion).toContain('cloudfront:DeleteDistribution')
    expect(deletion).toContain('aws:ResourceTag/Environment: uat')
    expect(deletion).toContain('aws:ResourceTag/Project: ikona-website')
    expect(role).toContain('cloudfront:DeleteCachePolicy')
    expect(role).toContain('cloudfront:DeleteOriginAccessControl')
    expect(role).toContain('DenyLiveCloudFront')
    expect(role).toContain('DenyManagedCloudFrontPolicyChanges')
    expect(role).toContain('658327ea-f89d-4fab-a63d-7e88639e58f6')
    expect(role).toContain('4135ea2d-6df8-44a3-9df3-4b5a84be39ad')
    expect(role).toContain('DenyDeployRoleChanges')
    expect(role).toContain('DenyCloudFrontPolicyAdministration')
    expect(role).not.toContain('AdministratorAccess')
    const gate = yaml.slice(yaml.indexOf('BasicAuthFunction:'), yaml.indexOf('Distribution:'))
    expect(gate).toContain('Key: Environment')
    expect(gate).toContain('Value: !Ref EnvironmentName')
    expect(gate).toContain('noindex, nofollow, noarchive')
  })
})
