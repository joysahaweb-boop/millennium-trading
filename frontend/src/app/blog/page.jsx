import { getApiUrl } from "../../lib/apiUrl";
import PublicPageShell, {
  getSiteSettings,
} from "../../components/PublicPageShell";
import PostLoop from "../../components/common/EquipmentLoop";

const API = getApiUrl();

export const metadata = {
  title: "Blog & Articles | Millennium Trading",
  description:
    "Read our latest insights, news, and technical articles on industrial and printing machinery.",
};

async function getPublishedPosts() {
  try {
    const response = await fetch(`${API}/public`, { next: { revalidate: 30 } });
    return response.ok ? response.json() : [];
  } catch {
    return [];
  }
}

export default async function BlogPage() {
  const [settings, equipments] = await Promise.all([
    getSiteSettings(),
    getPublishedPosts(),
  ]);

  return (
    <PublicPageShell settings={settings}>
      <div className="site-container md:px-8 md:mt-20 md:mb-20">
        <div className="mb-10">
          <h1 className="mb-6 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">
            Blog & Articles
          </h1>
          <p className="text-lg text-white/75">
            Explore expert insights, company updates, and technical guides.
          </p>
        </div>
        <PostLoop equipments={equipments} />
      </div>
    </PublicPageShell>
  );
}
