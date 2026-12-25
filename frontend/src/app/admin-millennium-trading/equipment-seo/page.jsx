'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { getApiUrl } from '../../../lib/apiUrl';

const API = getApiUrl();

async function readApiResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API returned ${response.status} (${contentType || 'unknown content type'}), not JSON. Check that the backend is running and the API URL is correct.`);
  }
  return response.json();
}

function getMissingSeoFields(equipment) {
  const missing = [];
  if (!equipment.focusKeyword?.trim()) missing.push('Focus keyword');
  if (!equipment.metaTitle?.trim()) missing.push('Meta title');
  if (!equipment.metaDescription?.trim()) missing.push('Meta description');
  if (!equipment.excerpt?.trim()) missing.push('Description');
  if (!equipment.imageAlt?.trim()) missing.push('Image alt');
  if (!equipment.schemaMarkup?.trim()) missing.push('Schema');
  return missing;
}

function seoBadgeClass(score) {
  if (score === 'Good') return 'bg-emerald-100 text-emerald-800';
  if (score === 'Needs Improvement') return 'bg-amber-100 text-amber-900';
  return 'bg-red-100 text-red-800';
}

export default function SeoAdminPage() {
  const [equipments, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [seoFilter, setSeoFilter] = useState('all');

  const loadPosts = useCallback(async () => {
    setError('');
    try {
      const response = await fetch(`${API}/equipments?sort=date&direction=desc`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || 'Could not load equipments.');
      setPosts(Array.isArray(data) ? data : []);
    } catch (loadError) {
      setError(loadError.message || 'Could not load equipments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadPosts, 0);
    return () => clearTimeout(timer);
  }, [loadPosts]);

  const filteredPosts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return equipments.filter((equipment) => {
      if (statusFilter !== 'all' && equipment.status !== statusFilter) return false;
      if (seoFilter === 'missing' && getMissingSeoFields(equipment).length === 0) return false;
      if (seoFilter === 'needs-work' && equipment.seoScore === 'Good') return false;
      if (seoFilter === 'good' && equipment.seoScore !== 'Good') return false;
      if (term) {
        const haystack = `${equipment.title || ''} ${equipment.slug || ''}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [equipments, search, statusFilter, seoFilter]);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">AI SEO</h1>
        <p className="mt-1 text-slate-600">Select any equipment to generate factual SEO suggestions, review old vs new fields, and approve before saving.</p>
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-100 p-4 text-red-900">{error}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <input
            aria-label="Search equipments"
            placeholder="Search by title or slug"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-base text-slate-900"
          />
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-base text-slate-900"
          >
            <option value="all">All statuses</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
          <select
            aria-label="Filter by SEO status"
            value={seoFilter}
            onChange={(event) => setSeoFilter(event.target.value)}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-base text-slate-900"
          >
            <option value="all">All SEO states ({equipments.length})</option>
            <option value="missing">Missing SEO fields</option>
            <option value="needs-work">Poor / Needs Improvement</option>
            <option value="good">Good SEO</option>
          </select>
        </div>

        {loading ? (
          <p role="status" className="p-10 text-center text-slate-500">Loading equipments…</p>
        ) : filteredPosts.length === 0 ? (
          <p className="p-10 text-center text-slate-500">No matching equipments found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-sm font-semibold text-slate-700">
                  <th className="p-4">Equipment</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">SEO Health</th>
                  <th className="p-4">Missing Fields</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-base text-slate-800">
                {filteredPosts.map((equipment) => {
                  const missing = getMissingSeoFields(equipment);
                  return (
                    <tr key={equipment._id} className="hover:bg-slate-50">
                      <td className="p-4">
                        <p className="font-semibold text-slate-900">{equipment.title}</p>
                        <p className="text-sm text-slate-500">{equipment.slug}</p>
                        {equipment.robotsIndex === 'noindex' && (
                          <span className="mt-1 inline-block rounded bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">noindex</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`rounded px-2.5 py-1 text-xs font-semibold ${equipment.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                          {equipment.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          title={equipment.seoSuggestions?.join('\n') || 'No suggestions'}
                          className={`rounded-full px-2.5 py-1 text-sm font-bold ${seoBadgeClass(equipment.seoScore)}`}
                        >
                          {equipment.seoScore || 'Poor'}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-600">
                        {missing.length ? missing.join(', ') : 'All filled'}
                      </td>
                      <td className="whitespace-nowrap p-4 text-right">
                        <Link
                          href={`/admin-millennium-trading/equipment-seo/${equipment._id}`}
                          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
                        >
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                          Improve SEO with AI
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}