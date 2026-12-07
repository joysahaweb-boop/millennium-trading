const SITE_URL = 'https://www.millennium-trading.com';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: '/admin-millennium-trading/',
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}