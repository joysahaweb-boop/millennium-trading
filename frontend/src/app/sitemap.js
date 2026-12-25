import { getApiUrl } from '../lib/apiUrl';

const SITE_URL = 'https://www.millennium-trading.com';
const API = getApiUrl();
const PAGE_SIZE = 100;

export const dynamic = 'force-dynamic';

const STATIC_ROUTES = [
  { route: '/', changeFrequency: 'daily', priority: 1 },
  { route: '/about', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/contact', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/sell', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/spare-parts', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/stock-list', changeFrequency: 'daily', priority: 0.8 },
];

function asDate(value, fallback) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : fallback;
}

function validSlug(value) {
  return typeof value === 'string'
    && value.trim()
    && !value.includes('/')
    && value !== '.'
    && value !== '..';
}

async function getJson(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) return null;
  return response.json();
}

async function getAllPublishedEquipments() {
  const equipments = [];
  let page = 1;

  while (true) {
    const data = await getJson(`${API}/public?page=${page}&limit=${PAGE_SIZE}`);
    if (!data) return equipments;
    const batch = Array.isArray(data) ? data : (Array.isArray(data.equipments) ? data.equipments : []);
    equipments.push(...batch);
    const totalPages = Number(data.pages) || (batch.length < PAGE_SIZE ? page : page + 1);
    if (!batch.length || page >= totalPages) break;
    page += 1;
  }

  return equipments;
}

function categoryPath(category, categoriesById) {
  if (!validSlug(category?.slug)) return null;
  const parentId = category.parent?._id || category.parent;
  const parent = parentId ? categoriesById.get(String(parentId)) : null;
  if (parent && !validSlug(parent.slug)) return null;
  return parent
    ? `/${encodeURIComponent(parent.slug)}/${encodeURIComponent(category.slug)}`
    : `/${encodeURIComponent(category.slug)}`;
}

export default async function sitemap() {
  const now = new Date();
  const routes = STATIC_ROUTES.map(({ route, changeFrequency, priority }) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency,
    priority,
  }));
  const urls = new Set(routes.map((route) => route.url));

  const addRoute = (route, metadata) => {
    const url = `${SITE_URL}${route}`;
    if (urls.has(url)) return;
    urls.add(url);
    routes.push({ url, ...metadata });
  };

  const [equipments, categoriesData] = await Promise.all([
    getAllPublishedEquipments(),
    getJson(`${API}/categories`),
  ]);
  const categories = Array.isArray(categoriesData) ? categoriesData : [];

  equipments.forEach((equipment) => {
    if (!validSlug(equipment?.slug)) return;
    addRoute(`/equipment/${encodeURIComponent(equipment.slug)}`, {
      lastModified: asDate(equipment.updatedAt, asDate(equipment.createdAt, now)),
      changeFrequency: 'monthly',
      priority: 0.6,
    });
  });

  const categoriesById = new Map(categories.map((category) => [String(category._id), category]));
  categories.forEach((category) => {
    const route = categoryPath(category, categoriesById);
    if (!route) return;
    addRoute(route, {
      lastModified: asDate(category.updatedAt, asDate(category.createdAt, now)),
      changeFrequency: 'weekly',
      priority: 0.5,
    });
  });

  return routes;
}