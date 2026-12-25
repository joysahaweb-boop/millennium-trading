import { getApiUrl } from '../../../lib/apiUrl';
import { notFound } from 'next/navigation';
import PublicPageShell, { getSiteSettings } from '../../../components/PublicPageShell';
import PostLoop from '../../../components/common/EquipmentLoop';
import Link from 'next/link';

const API = getApiUrl();

async function getCategoryArchive(slugs) {
  try {
    const categorySlug = slugs[slugs.length - 1];
    const [categoriesResponse, postsResponse] = await Promise.all([
      fetch(`${API}/categories`, { next: { revalidate: 30 } }),
      fetch(`${API}/public?category=${encodeURIComponent(categorySlug)}`, { next: { revalidate: 30 } }),
    ]);
    if (!categoriesResponse.ok || !postsResponse.ok) return null;
    const categories = await categoriesResponse.json();
    const category = categories.find((item) => item.slug === categorySlug);
    if (!category) return null;
    const parent = category.parent?._id ? category.parent : categories.find((item) => item._id === category.parent);
    if (slugs.length > 1 && (!parent || parent.slug !== slugs[slugs.length - 2])) return null;
    if (slugs.length === 1 && parent) return null;
    const postData = await postsResponse.json();
    const equipments = Array.isArray(postData) ? postData : Array.isArray(postData.equipments) ? postData.equipments : [];
    return { category, parent, equipments };
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getCategoryArchive(slug);
  return data ? { title: `${data.category.name} | Millennium Trading`, description: data.category.description || `Browse equipments in ${data.category.name}.` } : { title: 'Category not found | Millennium Trading' };
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([getCategoryArchive(slug), getSiteSettings()]);
  if (!data) notFound();
  const { category, parent, equipments } = data;
  return (
    <PublicPageShell settings={settings}>
      <div className="site-container py-14 md:py-20">
        <nav className="mb-5 text-sm text-white/60" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-white">Home</Link><span className="mx-2">/</span>
          {parent && <><Link href={`/category/${parent.slug}/`} className="hover:text-white">{parent.name}</Link><span className="mx-2">/</span></>}
          <span className="text-white">{category.name}</span>
        </nav>
        <h1 className="mb-3 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">{category.name}</h1>
        {category.description && <p className="mb-8 max-w-3xl text-lg text-white/75">{category.description}</p>}
        <PostLoop equipments={equipments} />
      </div>
    </PublicPageShell>
  );
}