import Link from 'next/link';
import { notFound } from 'next/navigation';
import AnalyticsTracker from './tracker';
import SiteHeader from '../../../components/SiteHeader';
import SiteFooter from '../../../components/SiteFooter';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
async function getSiteSettings() {
  try { const response = await fetch(`${API}/settings`, { cache: 'no-store' }); return response.ok ? response.json() : {}; }
  catch { return {}; }
}
async function getPost(slug) {
  try { const response = await fetch(`${API}/public/${encodeURIComponent(slug)}`, { cache: 'no-store' }); return response.ok ? response.json() : null; }
  catch { return null; }
}
export async function generateMetadata({ params }) {
  const post = await getPost(params.slug);
  if (!post) return { title: 'Article not found | Millennium Blog' };
  return { title: post.metaTitle || post.title, description: post.metaDescription || post.excerpt, alternates: { canonical: `/blog/${post.slug}` }, openGraph: { title: post.metaTitle || post.title, description: post.metaDescription || post.excerpt, images: post.featuredImage ? [post.featuredImage.startsWith('http') ? post.featuredImage : `${API.replace('/api', '')}${post.featuredImage}`] : [] } };
}
export default async function SinglePostPage({ params }) {
  const [post, settings] = await Promise.all([getPost(params.slug), getSiteSettings()]);
  if (!post) notFound();
  const image = post.featuredImage && (post.featuredImage.startsWith('http') ? post.featuredImage : `${API.replace('/api', '')}${post.featuredImage}`);
  return <div id="top" className="site-shell"><AnalyticsTracker slug={post.slug}/><SiteHeader initialSettings={settings}/><main className="site-container py-12 md:py-16"><div className="flex flex-wrap gap-2 mb-5">{post.categories?.map((cat) => <span key={cat._id} className="site-category">{cat.name}</span>)}</div><h1 className="site-heading text-4xl md:text-6xl font-semibold mb-5">{post.title}</h1><p className="site-muted mb-8">{post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : ''}</p>{image && <img src={image} alt={post.imageAlt || post.title} className="w-full max-h-[560px] object-cover rounded-md mb-10"/>}<article className="site-article" dangerouslySetInnerHTML={{ __html: post.content }}/></main><SiteFooter settings={settings}/></div>;
}