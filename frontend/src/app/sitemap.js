import { getApiUrl } from '../lib/apiUrl';

const SITE_URL = 'https://www.millennium-trading.com';
const API = getApiUrl();

const STATIC_ROUTES = [
  { route: '/', changeFrequency: 'daily', priority: 1 },
  { route: '/about', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/blog', changeFrequency: 'daily', priority: 0.8 },
  { route: '/contact', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/sell', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/spare-parts', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/stock-list', changeFrequency: 'daily', priority: 0.8 },
];

async function fetchJson(path) {
  try {
    const response = await fetch(`${API}${path}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    return response.ok ? response.json() : null;
  } catch {
    return null;
  }
}

function asDate(value, fallback) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : fallback;
}

async function fetchPublishedPosts() {
  const posts = [];
  const maxPages = 50;

  for (let page = 1; page <= maxPages; page += 1) {
    const data = await fetchJson(`/public?limit=100&page=${page}`);
    if (!data) break;

    const pagePosts = Array.isArray(data) ? data : data.posts;
    if (!Array.isArray(pagePosts) || pagePosts.length === 0) break;
    posts.push(...pagePosts);

    const totalPages = Number(data.pages);
    if (Number.isFinite(totalPages) ? page >= totalPages : pagePosts.length < 100) break;
  }

  return posts;
}

export default async function sitemap() {
  const [posts, settings, categories] = await Promise.all([
    fetchPublishedPosts(),
    fetchJson('/settings'),
    fetchJson('/categories'),
  ]);

  const now = new Date();
  const routes = STATIC_ROUTES.map(({ route, changeFrequency, priority }) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency,
    priority,
  }));
  const urls = new Set(routes.map((route) => route.url));

  const addPostRoute = (post, priority) => {
    const slug = typeof post?.slug === 'string' ? post.slug.trim() : '';
    if (!slug || slug.includes('/') || slug === '.' || slug === '..') return;

    const url = `${SITE_URL}/product/${encodeURIComponent(slug)}`;
    if (urls.has(url)) return;
    urls.add(url);
    routes.push({
      url,
      lastModified: asDate(post.updatedAt, asDate(post.createdAt, now)),
      changeFrequency: 'monthly',
      priority,
    });
  };

  posts.forEach((post) => addPostRoute(post, 0.6));

  // Stock-list items use the shared /product/[slug] detail route.
  if (Array.isArray(settings?.stockListPosts)) {
    settings.stockListPosts.forEach((post) => addPostRoute(post, 0.6));
  }

  if (Array.isArray(categories)) {
    const categoriesById = new Map(categories.map((category) => [String(category._id), category]));

    categories.forEach((category) => {
      if (typeof category.slug !== 'string' || !category.slug.trim() || category.slug.includes('/')) return;

      const parentId = category.parent?._id || category.parent;
      const parent = parentId ? categoriesById.get(String(parentId)) : null;
      if (parent && (!parent.slug || parent.slug.includes('/'))) return;
      const path = parent
        ? `/category/${encodeURIComponent(parent.slug)}/${encodeURIComponent(category.slug)}`
        : `/category/${encodeURIComponent(category.slug)}`;
      const url = `${SITE_URL}${path}`;
      if (urls.has(url)) return;
      urls.add(url);

      routes.push({
        url,
        lastModified: asDate(category.updatedAt, asDate(category.createdAt, now)),
        changeFrequency: 'weekly',
        priority: 0.5,
      });
    });
  }

  return routes;
}