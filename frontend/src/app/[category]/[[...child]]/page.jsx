import { getApiUrl } from "../../../lib/apiUrl";
import { notFound } from "next/navigation";
import PublicPageShell, {
  getSiteSettings,
} from "../../../components/PublicPageShell";
import CategoryArchiveContent from "../../../components/CategoryArchiveContent";
import EquipmentPage from "../../../components/EquipmentPage";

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

async function getEquipment(slug) {
  try {
    const response = await fetch(`${API}/public/${encodeURIComponent(slug)}`, { cache: "no-store" });
    return response.ok ? response.json() : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { category, child } = await params;
  if (!child?.length) {
    const equipment = await getEquipment(category);
    if (equipment) return { title: equipment.metaTitle || equipment.title, description: equipment.metaDescription || equipment.excerpt };
  }
  const data = await getCategoryArchive(category, child || []);
  const categoryPath = child?.length
    ? `/${encodeURIComponent(category)}/${encodeURIComponent(child[0])}`
    : `/${encodeURIComponent(category)}`;
  return data
    ? {
        title: `${data.category.name} | Millennium Trading`,
        description:
          data.category.description ||
          `Browse equipments in ${data.category.name}.`,
        alternates: { canonical: `https://www.millennium-trading.com${categoryPath}` },
      }
    : { title: "Category not found | Millennium Trading" };
}

export default async function CategoryPage({ params }) {
  const { category: categorySlug, child } = await params;
  if (!child?.length) {
    const equipment = await getEquipment(categorySlug);
    if (equipment) return <EquipmentPage equipment={equipment} />;
  }
  const [data, settings] = await Promise.all([
    getCategoryArchive(categorySlug, child || []),
    getSiteSettings(),
  ]);
  if (!data) notFound();
  const { category, parent, equipments } = data;
  return (
    <PublicPageShell settings={settings}>
      <div className="site-container md:px-8 md:mt-20 md:mb-20">
        <CategoryArchiveContent category={category} parent={parent} equipments={equipments} />
      </div>
    </PublicPageShell>
  );
}
