import tailwindcss from '@tailwindcss/vite'

const isProduction = process.env.NODE_ENV === 'production'

export default defineNuxtConfig({
  compatibilityDate: '2026-11-28',
  devtools: { enabled: !isProduction },
  modules: ['@nuxt/eslint', 'nuxt-security'],
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  nitro: {
    preset: 'aws-lambda',
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
  runtimeConfig: {
    originSecret: '',
    originSecretPrevious: '',
    originVerify: 'false',
    public: {
      siteUrl: 'http://127.0.0.1:3000',
      environment: 'local',
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en-GB' },
      title: 'IKONA Hair',
      meta: [
        {
          name: 'description',
          content: 'Draft IKONA Hair storefront. Catalogue and editorial pages are not yet published.',
        },
        { name: 'robots', content: 'noindex, nofollow' },
      ],
    },
  },
  eslint: {
    config: {
      stylistic: false,
    },
  },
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
})
