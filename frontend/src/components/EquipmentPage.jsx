import AnalyticsTracker from './EquipmentPageTracker';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import { getFooterSettings, getHeaderSettings, getSiteSettings } from './PublicPageShell';
import SingleEquipmentContent from '../app/equipment/[slug]/SingleEquipmentContent';
import { getApiUrl } from '../lib/apiUrl';

const API = getApiUrl();

async function getPublishedEquipments() {
  try {
    const response = await fetch(`${API}/public?limit=20`, { cache: 'no-store' });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data : (data.equipments || []);
  } catch {
    return [];
  }
}

export default async function EquipmentPage({ equipment }) {
  const [settings, equipments] = await Promise.all([
    getSiteSettings(),
    getPublishedEquipments(),
  ]);
  const relatedEquipments = equipments.filter((item) => item._id !== equipment._id);
  return (
    <div id="top" className="site-shell">
      <AnalyticsTracker slug={equipment.slug} />
      <SiteHeader initialSettings={getHeaderSettings(settings)} />
      <main className="single-equipment-main">
        <SingleEquipmentContent equipment={equipment} equipments={relatedEquipments} />
      </main>
      <SiteFooter settings={getFooterSettings(settings)} />
    </div>
  );
}