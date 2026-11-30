import { notFound } from 'next/navigation';
import AnalyticsTracker from './tracker';
import SiteHeader from '../../../components/SiteHeader';
import SiteFooter from '../../../components/SiteFooter';
import SinglePostContent from './SinglePostContent';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

async function getSiteSettings() {
  try {
    const response = await fetch(`${API}/settings`, { cache: 'no-store' });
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
    const response = await fetch(`${API}/public`, { cache: 'no-store' });
    return response.ok ? response.json() : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }) {
  const post = await getPost(params.slug);
  if (!post) return { title: 'Article not found | Millennium Blog' };
  const image = post.featuredImage
    ? post.featuredImage.startsWith('http')
      ? post.featuredImage
      : `${API.replace('/api', '')}${post.featuredImage}`
    : '';
  return {
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt,
      images: image ? [image] : [],
    },
  };
}

export default async function SinglePostPage({ params }) {
  const [post, settings, posts] = await Promise.all([
    getPost(params.slug),
    getSiteSettings(),
    getPublishedPosts(),
  ]);
  if (!post) notFound();

  return (
    <div id="top" className="site-shell">
      <AnalyticsTracker slug={post.slug} />
      <SiteHeader initialSettings={settings} />
      <main className="single-post-main">
        <SinglePostContent post={post} posts={posts.filter((item) => item._id !== post._id)} />
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}