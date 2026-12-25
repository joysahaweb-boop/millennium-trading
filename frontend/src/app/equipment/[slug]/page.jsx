import { getApiUrl } from '../../../lib/apiUrl';
import { notFound } from 'next/navigation';
import AnalyticsTracker from './tracker';
import SiteHeader from '../../../components/SiteHeader';
import SiteFooter from '../../../components/SiteFooter';
import { getFooterSettings, getHeaderSettings } from '../../../components/PublicPageShell';
import SingleEquipmentContent from './SingleEquipmentContent';

const API = getApiUrl();

async function getSiteSettings() {
  try {
    const response = await fetch(`${API}/settings`, { next: { revalidate: 30 } });
    return response.ok ? response.json() : {};
  } catch {
    return {};
  }
}

async function getPost(slug) {
  try {
    const response = await fetch(`${API}/public/${encodeURIComponent(slug)}`, { cache: 'no-store' });
    return response.ok ? response.json() : null;
  } catch {
    return null;
  }
}

async function getPublishedPosts() {
  try {
    const response = await fetch(`${API}/public?limit=20`, { next: { revalidate: 30 } });
    return response.ok ? response.json() : [];
  } catch {
    return [];
  }
}

function getSafeSchemaJson(schemaMarkup) {
  if (typeof schemaMarkup !== 'string' || !schemaMarkup.trim()) return '';
  try {
    const parsed = JSON.parse(schemaMarkup);
    if (!parsed || typeof parsed !== 'object') return '';
    // Escape "<" to avoid breaking out of the <script> tag.
    return JSON.stringify(parsed).replace(/</g, '\\u003c');
  } catch {
    return '';
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const equipment = await getPost(slug);
  if (!equipment) return { title: 'Equipment not found | Millennium Trading' };
  const image = equipment.featuredImage
    ? equipment.featuredImage.startsWith('http')
      ? equipment.featuredImage
      : `${API.replace('/api', '')}${equipment.featuredImage}`
    : '';
  const canonical = typeof equipment.canonicalUrl === 'string' && equipment.canonicalUrl.trim()
    ? equipment.canonicalUrl.trim()
    : `/equipment/${equipment.slug}`;
  const shouldIndex = equipment.robotsIndex !== 'noindex';
  return {
    title: equipment.metaTitle || equipment.title,
    description: equipment.metaDescription || equipment.excerpt,
    alternates: { canonical },
    robots: { index: shouldIndex, follow: true },
    openGraph: {
      title: equipment.metaTitle || equipment.title,
      description: equipment.metaDescription || equipment.excerpt,
      images: image ? [image] : [],
    },
  };
}

export default async function SingleEquipmentPage({ params }) {
  const { slug } = await params;
  const [equipment, settings, equipments] = await Promise.all([
    getPost(slug),
    getSiteSettings(),
    getPublishedPosts(),
  ]);
  if (!equipment) notFound();

  // Handle both array and object response from /api/public
  const equipmentsArray = Array.isArray(equipments) ? equipments : (equipments.equipments || []);
  const safeSchemaJson = getSafeSchemaJson(equipment.schemaMarkup);

  return (
    <div id="top" className="site-shell">
      {safeSchemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeSchemaJson }}
        />
      )}
      <AnalyticsTracker slug={equipment.slug} />
      <SiteHeader initialSettings={getHeaderSettings(settings)} />
      <main className="single-equipment-main">
        <SingleEquipmentContent equipment={equipment} equipments={equipmentsArray.filter((item) => item._id !== equipment._id)} />
      </main>
      <SiteFooter settings={getFooterSettings(settings)} />
    </div>
  );
}