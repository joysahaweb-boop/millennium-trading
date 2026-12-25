import { getApiUrl } from "../../../lib/apiUrl";
import { notFound } from "next/navigation";
import PublicPageShell, {
  getSiteSettings,
} from "../../../components/PublicPageShell";
import PostLoop from "../../../components/common/EquipmentLoop";
import Link from "next/link";

const API = getApiUrl();

async function getCategoryArchive(categorySlug, childSlugs = []) {
  try {
    const slugs = [categorySlug, ...childSlugs];
    const leafSlug = slugs[slugs.length - 1];
    const categoriesResponse = await fetch(`${API}/categories`, {
      cache: "no-store",
    });
    if (!categoriesResponse.ok) return null;
    const categories = await categoriesResponse.json();
    const category = categories.find((item) => item.slug === leafSlug);
    if (!category) return null;
    const parent = category.parent?._id
      ? category.parent
      : categories.find((item) => item._id === category.parent);
    if (
      slugs.length > 1 &&
      (!parent || parent.slug !== slugs[slugs.length - 2])
    )
      return null;
    if (slugs.length === 1 && parent) return null;

    const fetchEquipments = async () => {
      const response = await fetch(
        `${API}/public?category=${encodeURIComponent(leafSlug)}&limit=100`,
        { cache: "no-store" },
      );
      if (!response.ok) return null;
      const data = await response.json();
      return Array.isArray(data)
        ? data
        : Array.isArray(data.equipments)
          ? data.equipments
          : [];
    };
    let equipments = await fetchEquipments();
    if (equipments === null) return null;
    if (!equipments.length) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      equipments = await fetchEquipments();
      if (equipments === null) return null;
    }
    return { category, parent, equipments };
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { category, child } = await params;
  const data = await getCategoryArchive(category, child || []);
  return data
    ? {
        title: `${data.category.name} | Millennium Trading`,
        description:
          data.category.description ||
          `Browse equipments in ${data.category.name}.`,
      }
    : { title: "Category not found | Millennium Trading" };
}

export default async function CategoryPage({ params }) {
  const { category: categorySlug, child } = await params;
  const [data, settings] = await Promise.all([
    getCategoryArchive(categorySlug, child || []),
    getSiteSettings(),
  ]);
  if (!data) notFound();
  const { category, parent, equipments } = data;
  return (
    <PublicPageShell settings={settings}>
      <div className="site-container md:px-8 md:mt-20 md:mb-20">
        <nav className="mb-5 text-sm text-white/60" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-white">
            Home
          </Link>
          <span className="mx-2">/</span>
          {parent && (
            <>
              <Link
                href={`/${parent.slug}/`}
                className="hover:text-white"
              >
                {parent.name}
              </Link>
              <span className="mx-2">/</span>
            </>
          )}
          <span className="text-white">{category.name}</span>
        </nav>
        <h1 className="mb-6 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">
          {category.name}
        </h1>
        {category.description && (
          <p className="mb-8 max-w-3xl text-lg text-white/75">
            {category.description}
          </p>
        )}
        <PostLoop equipments={equipments} />
      </div>
    </PublicPageShell>
  );
}
