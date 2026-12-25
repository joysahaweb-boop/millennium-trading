import mongoose from 'mongoose';

const SITE_URL = 'https://www.millennium-trading.com';
const MONGODB_URI = process.env.MONGODB_URI;
const MAX_DYNAMIC_ENTRIES = 50000;

const globalForSitemap = globalThis;

export const dynamic = 'force-dynamic';

const STATIC_ROUTES = [
  { route: '/', changeFrequency: 'daily', priority: 1 },
  { route: '/about', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/blog', changeFrequency: 'daily', priority: 0.8 },
  { route: '/contact', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/sell', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/spare-parts', changeFrequency: 'weekly', priority: 0.7 },
  { route: '/stock-list', changeFrequency: 'daily', priority: 0.8 },
];

async function getDatabase() {
  if (!MONGODB_URI) return null;

  try {
    if (!globalForSitemap.sitemapMongoConnection) {
      globalForSitemap.sitemapMongoConnection = mongoose
        .createConnection(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
        .asPromise()
        .catch((error) => {
          globalForSitemap.sitemapMongoConnection = null;
          throw error;
        });
    }
    return await globalForSitemap.sitemapMongoConnection;
  } catch {
    return null;
  }
}

function asDate(value, fallback) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : fallback;
}

export default async function sitemap() {
  const now = new Date();
  const routes = STATIC_ROUTES.map(({ route, changeFrequency, priority }) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency,
    priority,
  }));
  const urls = new Set(routes.map((route) => route.url));

  let equipments = [];
  let stockEquipments = [];
  let settings = null;
  let categories = [];
  const connection = await getDatabase();

  if (connection) {
    try {
      [equipments, settings, categories] = await Promise.all([
        connection.collection('posts')
          .find({ status: 'Published', robotsIndex: { $ne: 'noindex' } }, { projection: { slug: 1, updatedAt: 1, createdAt: 1 } })
          .limit(MAX_DYNAMIC_ENTRIES)
          .toArray(),
        connection.collection('sitesettings').findOne(
          { key: 'global' },
          { projection: { stockListPosts: 1 } },
        ),
        connection.collection('categories')
          .find({}, { projection: { slug: 1, parent: 1, updatedAt: 1, createdAt: 1 } })
          .limit(MAX_DYNAMIC_ENTRIES)
          .toArray(),
      ]);
    } catch {
      // Dynamic entries are best-effort; static routes remain available on DB errors.
    }

    if (Array.isArray(settings?.stockListPosts) && settings.stockListPosts.length) {
      try {
        const stockIds = settings.stockListPosts
          .filter((id) => mongoose.isValidObjectId(id))
          .map((id) => new mongoose.Types.ObjectId(id));
        stockEquipments = stockIds.length
          ? await connection.collection('posts')
            .find(
              { _id: { $in: stockIds }, status: 'Published', robotsIndex: { $ne: 'noindex' } },
              { projection: { slug: 1, updatedAt: 1, createdAt: 1 } },
            )
            .toArray()
          : [];
        equipments = [...equipments, ...stockEquipments];
      } catch {
        // Ignore stock list lookup errors while keeping other sitemap entries.
      }
    }
  }

  const addEquipmentRoute = (equipment, priority) => {
    const slug = typeof equipment?.slug === 'string' ? equipment.slug.trim() : '';
    if (!slug || slug.includes('/') || slug === '.' || slug === '..') return;

    const url = `${SITE_URL}/equipment/${encodeURIComponent(slug)}`;
    if (urls.has(url)) return;
    urls.add(url);
    routes.push({
      url,
      lastModified: asDate(equipment.updatedAt, asDate(equipment.createdAt, now)),
      changeFrequency: 'monthly',
      priority,
    });
  };

  equipments.forEach((equipment) => addEquipmentRoute(equipment, 0.6));

  // Stock-list items use the shared /equipment/[slug] detail route.
  stockEquipments.forEach((equipment) => addEquipmentRoute(equipment, 0.6));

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