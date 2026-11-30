import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

export async function getSiteSettings() {
  try {
    const response = await fetch(`${API}/settings`, { next: { revalidate: 30 } });
    return response.ok ? response.json() : {};
  } catch {
    return {};
  }
}

export function getHeaderSettings(settings = {}) {
  return Object.fromEntries([
    'phone', 'email', 'stockListUrl', 'logoUrl', 'whatsappUrl', 'messengerUrl', 'viberUrl',
  ].filter((key) => settings[key] !== undefined).map((key) => [key, settings[key]]));
}

export function getFooterSettings(settings = {}) {
  return Object.fromEntries([
    'copyrightText', 'whatsappUrl', 'messengerUrl', 'viberUrl',
  ].filter((key) => settings[key] !== undefined).map((key) => [key, settings[key]]));
}

export function PublicPageHero({ title, subtitle }) {
  return (
    <section className="public-page-hero">
      <div className="site-container">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </section>
  );
}

export default function PublicPageShell({ settings = {}, children }) {
  return (
    <div id="top" className="site-shell flex flex-col">
      <SiteHeader initialSettings={getHeaderSettings(settings)} />
      <main className="flex-1 w-full">{children}</main>
      <SiteFooter settings={getFooterSettings(settings)} />
    </div>
  );
}