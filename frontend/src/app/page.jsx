import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import Hero from '../components/home/Hero';
import HomeArticles from '../components/HomeArticles';
import SearchResults from '../components/SearchResults';
import HomeBelowLatest from '../components/home/HomeBelowLatest';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

async function getSiteSettings() {
  try {
    const response = await fetch(`${API}/settings`, { cache: 'no-store' });
    return response.ok ? response.json() : {};
  } catch {
    return {};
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

export default async function HomePage({ searchParams }) {
  const searchQuery = String(searchParams?.s || searchParams?.search || '').trim();
  const [settings, posts] = await Promise.all([
    getSiteSettings(),
    searchQuery
      ? fetch(`${API}/public?search=${encodeURIComponent(searchQuery)}`, { cache: 'no-store' }).then((response) => response.ok ? response.json() : []).catch(() => [])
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