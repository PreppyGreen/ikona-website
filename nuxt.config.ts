import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { CONTENT_DATABASE_FILENAME } from './shared/content/database-file'
import { studioModuleEnabled } from './shared/editorial/access'
import { embedPublishedEditorial } from './scripts/embed-published-editorial.mjs'

embedPublishedEditorial()

const isProduction = process.env.NODE_ENV === 'production'
const certificatePath = resolve('.certs/localhost.pem')
const certificateKeyPath = resolve('.certs/localhost-key.pem')
const localHttps = !isProduction
  && process.env.NUXT_DEV_HTTPS !== 'false'
  && existsSync(certificatePath)
  && existsSync(certificateKeyPath)

function developmentAllowedHost(value: string | undefined) {
  const host = value?.trim().toLowerCase()
  if (!host) {
    return undefined
  }
  const labels = host.split('.')
  const valid = labels.length > 1 && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
  if (!valid) {
    throw new Error('NUXT_DEV_ALLOWED_HOST must be one hostname. Do not use true, a wildcard, a leading dot, a scheme, or a port.')
  }
  return host
}

const devAllowedHost = developmentAllowedHost(process.env.NUXT_DEV_ALLOWED_HOST)
const studioDev = studioModuleEnabled(isProduction, process.env.NUXT_PUBLIC_ENVIRONMENT, process.env.NUXT_EDITORIAL_EDITORS)

function adminFrameHeaders(production: boolean) {
  return {
    xFrameOptions: false as const,
    contentSecurityPolicy: production
      ? {
          'base-uri': ["'none'"],
          'connect-src': ["'self'", 'https://cdn.shopify.com', 'https://admin.shopify.com', 'https://*.myshopify.com'],
          'font-src': ["'self'", 'https://cdn.shopify.com'],
          'form-action': ["'self'"],
          'frame-ancestors': ['https://admin.shopify.com'],
          'img-src': ["'self'", 'data:', 'https://cdn.shopify.com'],
          'object-src': ["'none'"],
          'script-src': ["'self'", 'https://cdn.shopify.com', "'strict-dynamic'", "'nonce-{{nonce}}'"],
          'script-src-attr': ["'none'"],
          'style-src': ["'self'", "'unsafe-inline'", 'https://cdn.shopify.com'],
          'upgrade-insecure-requests': true,
        }
      : false as const,
  }
}

export default defineNuxtConfig({
  $production: {
    studio: false,
    devtools: { enabled: false },
  },
  compatibilityDate: '2026-11-28',
  devtools: { enabled: !isProduction && process.env.NUXT_DEVTOOLS !== 'false' },
  modules: ['@nuxt/eslint', 'nuxt-security', '@nuxt/content', ...(studioDev ? ['nuxt-studio'] : [])],
  css: ['~/assets/css/main.css'],
  components: [
    { path: '~/components', pathPrefix: false },
  ],
  vite: {
    plugins: [tailwindcss()],
    vue: {
      template: {
        compilerOptions: {
          isCustomElement: (tag: string) => tag.startsWith('s-'),
        },
      },
    },
  },
  ...(process.env.NUXT_BUILD_DIR ? { buildDir: process.env.NUXT_BUILD_DIR } : {}),
  nitro: {
    preset: 'aws-lambda',
    ...(process.env.IKONA_ISOLATED_OUTPUT ? { output: { dir: process.env.IKONA_ISOLATED_OUTPUT } } : {}),
  },
  content: {
    database: {
      type: 'sqlite',
      filename: CONTENT_DATABASE_FILENAME,
    },
    experimental: {
      sqliteConnector: 'native',
    },
    preview: {
      dev: false,
    },
    llms: false,
  },
  devServer: {
    host: localHttps ? 'localhost' : '127.0.0.1',
    port: 3000,
    https: localHttps
      ? {
          key: certificateKeyPath,
          cert: certificatePath,
        }
      : false,
    ...(devAllowedHost ? { allowedHosts: [devAllowedHost] } : {}),
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
  vue: {
    compilerOptions: {
      isCustomElement: (tag: string) => tag.startsWith('s-'),
    },
  },
  runtimeConfig: {
    originSecret: '',
    originSecretPrevious: '',
    originVerify: 'false',
    shopifyStoreDomain: '',
    shopifyStorefrontPrivateToken: '',
    shopifyAdminClientId: '',
    shopifyAdminClientSecret: '',
    shopifyCustomerClientId: '',
    shopifySessionKey: '',
    shopifyLiveWrite: '',
    shopifyTaxesIncluded: '',
    editorialEditors: '',
    editorialAuthoring: process.env.NUXT_EDITORIAL_AUTHORING === 'true'
      && process.env.NODE_ENV !== 'production'
      && !['production', 'live', 'uat'].includes(process.env.NUXT_PUBLIC_ENVIRONMENT ?? ''),
    public: {
      siteUrl: localHttps ? 'https://localhost:3000' : 'http://127.0.0.1:3000',
      environment: 'local',
      indexLive: '',
      accountDevUi: false,
      professionalDeskPreview: false,
      shopifyAdminClientId: process.env.NUXT_SHOPIFY_ADMIN_CLIENT_ID ?? '',
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en-GB' },
      title: 'IKONA Hair',
      meta: [
        {
          name: 'description',
          content: 'IKONA Hair. Where hair becomes iconic.',
        },
        { name: 'robots', content: 'noindex, nofollow, noarchive' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      ],
    },
  },
  eslint: {
    config: {
      stylistic: false,
    },
  },
  ...(studioDev
    ? {
        studio: {
          route: '/_studio',
          ai: false,
          repository: {
            provider: 'github' as const,
            owner: 'PreppyGreen',
            repo: 'ikona-website',
            branch: 'main',
            private: true,
          },
          auth: {
            github: {
              moderators: process.env.NUXT_EDITORIAL_EDITORS || '',
            },
          },
        },
      }
    : {}),
  security: {
    nonce: true,
    rateLimiter: false,
    removeLoggers: false,
    headers: {
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: isProduction
        ? {
            'base-uri': ["'none'"],
            'connect-src': ["'self'"],
            'font-src': ["'self'"],
            'form-action': ["'self'"],
            'frame-ancestors': ["'none'"],
            'img-src': ["'self'", 'data:'],
            'object-src': ["'none'"],
            'script-src': ["'self'", "'strict-dynamic'", "'nonce-{{nonce}}'"],
            'script-src-attr': ["'none'"],
            'style-src': ["'self'", "'unsafe-inline'"],
            'upgrade-insecure-requests': true,
          }
        : false,
      referrerPolicy: 'strict-origin-when-cross-origin',
      strictTransportSecurity: isProduction
        ? { maxAge: 31536000, includeSubdomains: true }
        : false,
      xContentTypeOptions: 'nosniff',
      xFrameOptions: 'DENY',
      permissionsPolicy: {
        camera: [],
        geolocation: [],
        microphone: [],
      },
    },
  },
  routeRules: {
    '/admin/professionals': { security: { headers: adminFrameHeaders(isProduction) } },
    '/admin/professionals/**': { security: { headers: adminFrameHeaders(isProduction) } },
    '/journal/caring-for-extensions': { redirect: { to: '/haircare-guide', statusCode: 301 } },
    '/stories/our-story': { redirect: { to: '/about', statusCode: 301 } },
    '/stories/hair-quality': { redirect: { to: '/hair-quality', statusCode: 301 } },
    '/stories/delivery-returns': { redirect: { to: '/delivery-returns', statusCode: 301 } },
    '/stories/contact': { redirect: { to: '/contact', statusCode: 301 } },
    '/guides/length': { redirect: { to: '/length-guide', statusCode: 301 } },
    '/guides/colour': { redirect: { to: '/colour-guide', statusCode: 301 } },
    '/guides/hair-care': { redirect: { to: '/haircare-guide', statusCode: 301 } },
  },
})
