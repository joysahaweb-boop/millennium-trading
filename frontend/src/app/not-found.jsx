import Link from 'next/link';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import { getFooterSettings, getHeaderSettings, getSiteSettings } from '../components/PublicPageShell';

export default async function NotFound() {
  const settings = await getSiteSettings();
  return (
    <div id="top" className="site-shell flex min-h-screen flex-col">
      <SiteHeader initialSettings={getHeaderSettings(settings)} />
      <main className="site-404-main">
        <div className="site-404-content">
          <span className="site-404-code">404</span>
          <p className="site-404-eyebrow">Page not found</p>
          <h1>This page has gone off the market.</h1>
          <p className="site-404-copy">The link may be outdated, or the page may have moved. Let’s get you back to the equipment and information you were looking for.</p>
          <div className="site-404-actions">
            <Link href="/" className="site-404-primary">Back to home</Link>
            <Link href="/stock-list" className="site-404-secondary">Browse stock list</Link>
          </div>
        </div>
      </main>
      <SiteFooter settings={getFooterSettings(settings)} />
    </div>
  );
}