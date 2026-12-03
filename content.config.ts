import { defineCollection, defineContentConfig, z } from '@nuxt/content'
import { EDITORIAL_FRAMES, EDITORIAL_KINDS } from './shared/editorial/document'

const authoring = process.env.NUXT_EDITORIAL_AUTHORING === 'true'
  && process.env.NODE_ENV !== 'production'
  && !['production', 'live', 'uat'].includes(process.env.NUXT_PUBLIC_ENVIRONMENT ?? '')

const storefrontSource = {
  include: 'editorial/published/**/*.md',
  exclude: ['editorial/draft/**', 'editorial/private/**'],
}

export default defineContentConfig({
  collections: {
    editorial: defineCollection({
      type: 'page',
      source: authoring
        ? [
            { include: 'editorial/published/**/*.md', exclude: ['editorial/draft/**', 'editorial/private/**'] },
            { include: 'editorial/private/**/*.md', exclude: ['editorial/draft/**'] },
          ]
        : storefrontSource,
      schema: z.object({
        draft: z.boolean().default(true),
        kind: z.enum(EDITORIAL_KINDS).optional(),
        status: z.enum(['draft', 'in-review', 'approved', 'published']).default('draft'),
        introduction: z.string().optional(),
        seoTitle: z.string().optional(),
        seoDescription: z.string().optional(),
        hero: z.enum(EDITORIAL_FRAMES).optional(),
        heroAlt: z.string().optional(),
        category: z.string().optional(),
        slug: z.string().optional(),
        publishedAt: z.string().optional(),
        ogFrame: z.enum(EDITORIAL_FRAMES).optional(),
        relatedArticles: z.string().optional(),
        relatedGuides: z.string().optional(),
        relatedProducts: z.string().optional(),
        relatedCollections: z.string().optional(),
        gallery: z.string().optional(),
        splitFrame: z.enum(EDITORIAL_FRAMES).optional(),
        discoveryHeading: z.string().optional(),
        discoveryIntro: z.string().optional(),
        crumb: z.string().optional(),
        headerActions: z.boolean().optional(),
        splitHeading: z.string().optional(),
        splitBody: z.string().optional(),
        actionLabel: z.string().optional(),
        actionHref: z.string().optional(),
        ctaHeading: z.string().optional(),
        ctaBody: z.string().optional(),
        secondaryLabel: z.string().optional(),
        secondaryHref: z.string().optional(),
        heroPosition: z.enum(['center', 'top', 'bottom', 'left', 'right']).optional(),
        contents: z.boolean().optional(),
        categories: z.string().optional(),
        group1: z.string().optional(),
        group2: z.string().optional(),
        group3: z.string().optional(),
        group4: z.string().optional(),
        group5: z.string().optional(),
        group6: z.string().optional(),
        question1: z.string().optional(),
        answer1: z.string().optional(),
        question2: z.string().optional(),
        answer2: z.string().optional(),
        question3: z.string().optional(),
        answer3: z.string().optional(),
        question4: z.string().optional(),
        answer4: z.string().optional(),
        question5: z.string().optional(),
        answer5: z.string().optional(),
        question6: z.string().optional(),
        answer6: z.string().optional(),
        updatedAt: z.string().optional(),
      }),
    }),
  },
})
