import { getApiUrl } from '../lib/apiUrl';

const SITE_URL = 'https://www.millennium-trading.com';
const API = getApiUrl();

const STATIC_ROUTES = [
  '/',
  '/about',
  '/blog',
  '/contact',
  '/sell',
  '/spare-parts',
  '/stock-list',
];

async function fetchJson(path) {
  try {
    const response = await fetch(`${API}${path}`, { next: { revalidate: 3600 } });
    return response.ok ? response.json() : null;
  } catch {
    return null;
  }
}

export default async function sitemap() {
  const [postData, categories] = await Promise.all([
    fetchJson('/public?limit=100'),
    fetchJson('/categories'),
  ]);

  const posts = Array.isArray(postData)
    ? postData
    : Array.isArray(postData?.posts)
      ? postData.posts
      : [];

  const routes = STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: route === '/' ? 'daily' : 'weekly',
    priority: route === '/' ? 1 : 0.7,
  }));

  posts.forEach((post) => {
    if (post.slug) {
      routes.push({
        url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
        lastModified: post.updatedAt || post.publishedAt || undefined,
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  });

  if (Array.isArray(categories)) {
    const categoriesById = new Map(categories.map((category) => [String(category._id), category]));

    categories.forEach((category) => {
      if (!category.slug) return;

      const parentId = category.parent?._id || category.parent;
      const parent = parentId ? categoriesById.get(String(parentId)) : null;
      const path = parent
        ? `/category/${encodeURIComponent(parent.slug)}/${encodeURIComponent(category.slug)}`
        : `/category/${encodeURIComponent(category.slug)}`;

      routes.push({
        url: `${SITE_URL}${path}`,
        changeFrequency: 'weekly',
        priority: 0.5,
      });
    });
  }

  return routes;
}