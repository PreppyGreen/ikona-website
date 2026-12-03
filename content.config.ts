import { defineCollection, defineContentConfig, z } from '@nuxt/content'

export default defineContentConfig({
  collections: {
    editorial: defineCollection({
      type: 'page',
      source: {
        include: 'editorial/**/*.md',
        exclude: ['editorial/draft/**', 'editorial/private/**'],
      },
      schema: z.object({
        draft: z.boolean().default(false),
      }),
    }),
  },
})
