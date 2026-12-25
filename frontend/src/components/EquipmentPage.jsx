import AnalyticsTracker from './EquipmentPageTracker';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import { getFooterSettings, getHeaderSettings, getSiteSettings } from './PublicPageShell';
import SingleEquipmentContent from '../app/equipment/[slug]/SingleEquipmentContent';

export default async function EquipmentPage({ equipment }) {
  const settings = await getSiteSettings();
  return (
    <div id="top" className="site-shell">
      <AnalyticsTracker slug={equipment.slug} />
      <SiteHeader initialSettings={getHeaderSettings(settings)} />
      <main className="single-equipment-main">
        <SingleEquipmentContent equipment={equipment} equipments={[]} />
      </main>
      <SiteFooter settings={getFooterSettings(settings)} />
    </div>
  );
}