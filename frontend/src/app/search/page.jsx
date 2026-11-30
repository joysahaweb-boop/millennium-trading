import { redirect } from 'next/navigation';

export default async function SearchRedirect({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const query = String(resolvedSearchParams?.s || resolvedSearchParams?.search || '').trim();
  if (!query) redirect('/');
  redirect(`/?s=${encodeURIComponent(query)}`);
}