import { permanentRedirect } from 'next/navigation';

export default async function LegacyBlogEquipmentPage({ params }) {
  const { slug } = await params;
  permanentRedirect(`/equipment/${encodeURIComponent(slug)}`);
}