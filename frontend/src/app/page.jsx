import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import Hero from '../components/home/Hero';
import HomeArticles from '../components/HomeArticles';
import SearchResults from '../components/SearchResults';
import HomeBelowLatest from '../components/home/HomeBelowLatest';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

async function getSiteSettings() {
  try {
    const response = await fetch(`${API}/settings`, { next: { revalidate: 30 } });
    return response.ok ? response.json() : {};
  } catch {
    return {};
  }
}

async function getPublishedPosts() {
  try {
    const response = await fetch(`${API}/public`, { next: { revalidate: 30 } });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data : data.posts || [];
  } catch {
    return [];
  }
}

export default async function HomePage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const searchQuery = String(resolvedSearchParams?.s || resolvedSearchParams?.search || '').trim();
  const [settings, posts] = await Promise.all([
    getSiteSettings(),
    searchQuery
      ? fetch(`${API}/public?search=${encodeURIComponent(searchQuery)}`, { cache: 'no-store' }).then(async (response) => {
          if (!response.ok) return [];
          const data = await response.json();
          return Array.isArray(data) ? data : data.posts || [];
        }).catch(() => [])
      : getPublishedPosts(),
  ]);
  if (searchQuery) return <SearchResults settings={settings} query={searchQuery} posts={posts} />;
  return <div id="top" className="site-shell flex flex-col">
    <SiteHeader initialSettings={settings}/>
    <main className="flex-1 w-full">
      <Hero posts={posts}/>
      <HomeArticles initialPosts={posts}/>
      <HomeBelowLatest posts={posts} settings={settings} logoSlides={settings.aboutLogoSlides || []} />
    </main>
    <SiteFooter settings={settings}/>
  </div>;
}