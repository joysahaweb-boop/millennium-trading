import PublicPageShell, {
  getSiteSettings,
} from "../../components/PublicPageShell";
import SparePartsListing from "../../components/common/SparePartsListing";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";

export const metadata = {
  title: "Spare Parts | Millennium Trading",
  description:
    "Browse spare parts and available printing machinery from Millennium Trading.",
};

export default async function SparePartsPage() {
  const [settings, allPosts] = await Promise.all([
    getSiteSettings(),
    fetch(`${API}/public?limit=100`, { next: { revalidate: 30 } })
      .then(async (response) => {
        if (!response.ok) return [];
        const data = await response.json();
        return Array.isArray(data) ? data : data.posts || [];
      })
      .catch(() => []),
  ]);
  const pageSettings = {
    ...settings,
    sparePartsPageSize: Math.min(
      15,
      Math.max(1, Number(settings.sparePartsPageSize) || 15),
    ),
  };

  return (
    <PublicPageShell settings={settings}>
      <div className="mx-auto w-full max-w-[1180px] px-3.5 pb-[72px] pt-[46px] md:px-5">
        <div className="mb-12 flex w-full items-center justify-center">
          <h1 className="text-[32px] font-semibold uppercase leading-[1.12] tracking-[0.04em] text-white md:text-[48px]">
            {settings.sparePartsTitle || "Spare Parts"}
          </h1>
        </div>
        <section
          className="spare-parts-listing"
          aria-label="Spare parts listings"
        >
          <SparePartsListing
            settings={pageSettings}
            allPosts={allPosts}
            tailwindOnly
          />
        </section>
      </div>
    </PublicPageShell>
  );
}
