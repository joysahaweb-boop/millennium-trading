import { permanentRedirect } from 'next/navigation';

export default async function LegacyBlogProductPage({ params }) {
  const { slug } = await params;
  permanentRedirect(`/product/${encodeURIComponent(slug)}`);
}