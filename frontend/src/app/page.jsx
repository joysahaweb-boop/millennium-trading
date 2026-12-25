import { getApiUrl } from '../lib/apiUrl';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import Hero from '../components/home/Hero';
import HomeArticles from '../components/HomeArticles';
import SearchResults from '../components/SearchResults';
import HomeBelowLatest from '../components/home/HomeBelowLatest';
import { getFooterSettings, getHeaderSettings } from '../components/PublicPageShell';

const API = getApiUrl();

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

async function getCategories() {
  try {
    const response = await fetch(`${API}/categories`, { cache: 'no-store' });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export default async function HomePage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const searchQuery = String(resolvedSearchParams?.s || resolvedSearchParams?.search || '').trim();
  const [settings, posts, categories] = await Promise.all([
    getSiteSettings(),
    searchQuery
      ? fetch(`${API}/public?search=${encodeURIComponent(searchQuery)}`, { cache: 'no-store' }).then(async (response) => {
          if (!response.ok) return [];
          const data = await response.json();
          return Array.isArray(data) ? data : data.posts || [];
        }).catch(() => [])
      : getPublishedPosts(),
    searchQuery ? Promise.resolve([]) : getCategories(),
  ]);
  if (searchQuery) return <SearchResults settings={settings} query={searchQuery} posts={posts} />;
  const homeSectionSettings = Object.fromEntries([
    'homeAboutImageUrl', 'homeAboutImageAlt', 'homeAboutHeading', 'homeAboutSubheading',
    'homeAboutParagraph1', 'homeAboutParagraph2', 'homeAboutParagraph3', 'homeAboutParagraph4',
    'homeBrowseCategoryIds', 'homeBrowseManufacturerIds',
  ].filter((key) => settings[key] !== undefined).map((key) => [key, settings[key]]));
  return <div id="top" className="site-shell flex flex-col">
    <SiteHeader initialSettings={getHeaderSettings(settings)}/>
    <main className="flex-1 w-full">
      <Hero posts={posts}/>
      <HomeArticles initialPosts={posts}/>
      <HomeBelowLatest posts={posts} settings={homeSectionSettings} initialCategories={categories} logoSlides={settings.aboutLogoSlides || []} />
    </main>
    <SiteFooter settings={getFooterSettings(settings)}/>
  </div>;
}