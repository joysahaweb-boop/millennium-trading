import { getApiUrl } from "../../lib/apiUrl";
import PublicPageShell, {
  getSiteSettings,
} from "../../components/PublicPageShell";
import SparePartsListing from "../../components/common/SparePartsListing";

const API = getApiUrl();
export const metadata = {
  title: "Stock List | Millennium Trading",
  description:
    "View our currently available inventory of printing machinery and graphic equipment.",
};

async function getPublishedPosts() {
  try {
    const response = await fetch(`${API}/public?limit=100`, {
      next: { revalidate: 30 },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data : data.equipments || [];
  } catch {
    return [];
  }
}

export default async function StockListPage() {
  const [settings, equipments] = await Promise.all([
    getSiteSettings(),
    getPublishedPosts(),
  ]);
  const stockCategories = settings.stockListCategories || [];
  const orderedStockCategories = stockCategories;

  return (
    <PublicPageShell settings={settings}>
      <div className="mx-auto w-full max-w-[1180px] px-4 pb-[72px] pt-[46px]">
        {/* TOP */}
        <div className="mb-20 w-full text-white">
          {/* Page Title Banner */}
          <div className="mb-6 md:mb-12 flex h-[150px] w-full items-center justify-center border border-white/10 bg-[#1a1a1a] px-6 text-center lg:h-[320px]">
            <h1 className="text-[32px] font-semibold uppercase leading-[1.12] tracking-[0.04em] text-white md:text-[48px]">
              {settings.stockListTitle || "Stock List"}
            </h1>
          </div>

          {/* Category Navigation */}
          {orderedStockCategories.length > 0 && (
            <nav
              className="grid grid-cols-2 md:gap-5 md:grid-cols-2"
              aria-label="Stock categories"
            >
              {orderedStockCategories.map((category) =>
                (() => {
                  const parent = category.parent;
                  const parentSlug =
                    typeof parent === "object" ? parent?.slug : null;
                  const href = parentSlug
                    ? `/${parentSlug}/${category.slug}/`
                    : `/${category.slug}/`;

                  return (
                    <a
                      key={category._id}
                      href={href}
                      className="flex min-h-[90px] md:min-h-[110px] w-full items-center justify-center border border-white/10 bg-[#0d0d0d] px-2.5 py-3 md:px-6 md:py-5 text-center text-[20px] md:text-[28px] font-medium tracking-tight text-white no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-black md:text-[40px]"
                    >
                      {category.name}
                    </a>
                  );
                })(),
              )}
            </nav>
          )}
        </div>

        {/* POST LIST */}
        <section aria-label="Stock list equipments">
          {/* Section Title Banner */}
          <div className="mb-6 md:mb-12 flex h-[150px] w-full items-center justify-center border border-white/10 bg-[#1a1a1a] px-6 text-center lg:h-[320px]">
            <h2 className="text-[32px] font-semibold uppercase leading-[1.12] tracking-[0.04em] text-white md:text-[48px]">
              Featured Equipment
            </h2>
          </div>

          <SparePartsListing
            settings={{
              sparePartsAllPosts: false,
              sparePartsPosts: [],
              sparePartsCategories: settings.stockListCategories || [],
              sparePartsPageSize: 15,
            }}
            allPosts={equipments}
            pageSizeLimit={15}
            tailwindOnly
          />
        </section>
      </div>
    </PublicPageShell>
  );
}
