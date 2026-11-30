export const socialProfiles = [
  {
    id: 'instagram',
    label: 'Follow IKONA on Instagram',
    href: 'https://www.instagram.com/IKONAHairUK/',
  },
  {
    id: 'facebook',
    label: 'Follow IKONA on Facebook',
    href: 'https://www.facebook.com/profile.php?id=61596506909114',
  },
  {
    id: 'tiktok',
    label: 'Follow IKONA on TikTok',
    href: 'https://www.tiktok.com/@ikonahairuk',
  },
] as const

export type SocialProfile = (typeof socialProfiles)[number]
export type SocialIconName = SocialProfile['id']
