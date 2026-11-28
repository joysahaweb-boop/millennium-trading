import PublicPageShell, { getSiteSettings } from '../../components/PublicPageShell';
import PostLoop from '../../components/PostLoop';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

export const metadata = {
  title: 'Stock List | Millennium Trading',
  description: 'View our currently available inventory of printing machinery and graphic equipment.',
};

async function getPublishedPosts() {
  try {
    const response = await fetch(`${API}/public`, { cache: 'no-store' });
    return response.ok ? response.json() : [];
  } catch {
    return [];
  }
}

export default async function StockListPage() {
  const [settings, posts] = await Promise.all([getSiteSettings(), getPublishedPosts()]);

  return (
    <PublicPageShell settings={settings}>
      <div className="site-container py-14 md:py-20">
        <div className="mb-10">
          <h1 className="mb-3 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">
            Current Stock List
          </h1>
          <p className="text-lg text-white/75">
            Explore our latest machinery inventory available for immediate purchase and worldwide dispatch.
          </p>
        </div>
        <PostLoop posts={posts} />
      </div>
    </PublicPageShell>
  );
}