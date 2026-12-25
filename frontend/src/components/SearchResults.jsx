import PublicPageShell from './PublicPageShell';
import PostLoop from './common/EquipmentLoop';

export default function SearchResults({ settings, query, equipments }) {
  return (
    <PublicPageShell settings={settings}>
      <div className="site-container py-14 md:py-20">
        <h1 className="mb-3 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">Search Results</h1>
        <p className="mb-10 text-lg text-white/75">Results for: <strong className="text-white">{query}</strong></p>
        <PostLoop equipments={equipments} />
      </div>
    </PublicPageShell>
  );
}