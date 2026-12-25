import { getApiUrl } from '../../../lib/apiUrl';
import { notFound } from 'next/navigation';
import AnalyticsTracker from './tracker';
import SiteHeader from '../../../components/SiteHeader';
import SiteFooter from '../../../components/SiteFooter';
import { getFooterSettings, getHeaderSettings } from '../../../components/PublicPageShell';
import SinglePostContent from './SinglePostContent';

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
  const post = await getPost(slug);
  if (!post) return { title: 'Product not found | Millennium Trading' };
  const image = post.featuredImage
    ? post.featuredImage.startsWith('http')
      ? post.featuredImage
      : `${API.replace('/api', '')}${post.featuredImage}`
    : '';
  const canonical = typeof post.canonicalUrl === 'string' && post.canonicalUrl.trim()
    ? post.canonicalUrl.trim()
    : `/product/${post.slug}`;
  const shouldIndex = post.robotsIndex !== 'noindex';
  return {
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt,
    alternates: { canonical },
    robots: { index: shouldIndex, follow: true },
    openGraph: {
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt,
      images: image ? [image] : [],
    },
  };
}

export default async function SinglePostPage({ params }) {
  const { slug } = await params;
  const [post, settings, posts] = await Promise.all([
    getPost(slug),
    getSiteSettings(),
    getPublishedPosts(),
  ]);
  if (!post) notFound();

  // Handle both array and object response from /api/public
  const postsArray = Array.isArray(posts) ? posts : (posts.posts || []);
  const safeSchemaJson = getSafeSchemaJson(post.schemaMarkup);

  return (
    <div id="top" className="site-shell">
      {safeSchemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeSchemaJson }}
        />
      )}
      <AnalyticsTracker slug={post.slug} />
      <SiteHeader initialSettings={getHeaderSettings(settings)} />
      <main className="single-post-main">
        <SinglePostContent post={post} posts={postsArray.filter((item) => item._id !== post._id)} />
      </main>
      <SiteFooter settings={getFooterSettings(settings)} />
    </div>
  );
}