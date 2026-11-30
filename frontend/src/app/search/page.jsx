import { redirect } from 'next/navigation';

export default function SearchRedirect({ searchParams }) {
  const query = String(searchParams?.s || searchParams?.search || '').trim();
  if (!query) redirect('/');
  redirect(`/?s=${encodeURIComponent(query)}`);
}