import { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/brand'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/admin-dashboard/',
        '/consumer-dashboard/',
        '/provider-dashboard/',
        '/chat/',
        '/expert-vetting/',
        '/_next/',
        '/favicon.ico',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
