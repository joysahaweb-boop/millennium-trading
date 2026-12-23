'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getApiUrl } from '../../../../../lib/apiUrl';
import { cleanPostContent } from '../../../../product/[slug]/SinglePostContent';

const API = getApiUrl();

export default function AdminPostPreviewPage() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch(`${API}/posts/${id}`, { headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` } })
      .then(async (response) => {
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(response.status === 404 ? 'Preview API route was not found. Restart/redeploy the backend and verify the API URL.' : `Preview request returned HTTP ${response.status}, not JSON.`);
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Preview could not be loaded.');
        setPost(data);
      })
      .catch((loadError) => setError(loadError.message));
  }, [id]);
  if (error) return <main className="mx-auto max-w-4xl p-8 text-red-800">{error}</main>;
  if (!post) return <main className="p-8 text-slate-700">Loading preview…</main>;
  const origin = API.replace(/\/api\/?$/, '');
  const image = post.featuredImage?.startsWith('http') ? post.featuredImage : `${origin}${post.featuredImage || ''}`;
  return <main className="mx-auto max-w-4xl px-6 py-10 text-slate-900"><p className="mb-4 inline-block rounded bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">Admin preview · {post.status}</p><h1 className="mb-5 text-4xl font-bold">{post.title}</h1>{image && <img src={image} alt={post.imageAlt || post.title} className="mb-8 max-h-[65vh] w-full rounded-xl object-cover" />}<p className="mb-8 text-xl text-slate-700">{post.excerpt}</p><article className="prose max-w-none" dangerouslySetInnerHTML={{ __html: cleanPostContent(post.content) }} /></main>;
}