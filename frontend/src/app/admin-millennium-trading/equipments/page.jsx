'use client';

import { getApiUrl } from '../../../lib/apiUrl';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Plus, Eye, Edit, Trash2 } from 'lucide-react';

const API_URL = getApiUrl();
const POSTS_CACHE_KEY = 'millennium-admin-equipments-cache-v1';
const CATEGORIES_CACHE_KEY = 'millennium-admin-categories-cache-v1';

function readCachedArray(key) {
  if (typeof window === 'undefined') return [];
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

export default function AdminPostsPage() {
  const [equipments, setPosts] = useState(() => readCachedArray(POSTS_CACHE_KEY));
  const [loading, setLoading] = useState(() => readCachedArray(POSTS_CACHE_KEY).length === 0);
  const [deleteModalPost, setDeleteModalPost] = useState(null);
  const [categories, setCategories] = useState(() => readCachedArray(CATEGORIES_CACHE_KEY));
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selectedPostIds, setSelectedPostIds] = useState([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sort, setSort] = useState('date-desc');
  const [statusFilter, setStatusFilter] = useState('all');
  const hasLoaded = useRef(readCachedArray(POSTS_CACHE_KEY).length > 0);
  const requestSequence = useRef(0);

  useEffect(() => {
    const categoryFromUrl = new URLSearchParams(window.location.search).get('category') || '';
    if (categoryFromUrl) setCategory(categoryFromUrl);
  }, []);

  const fetchPosts = useCallback(async (term = search, selected = category) => {
    const requestId = ++requestSequence.current;
    if (!hasLoaded.current) setLoading(true);
    try {
      const token = localStorage.getItem('millennium_admin_token');
      const params = new URLSearchParams();
      if (term) params.set('search', term);
      if (selected) params.set('category', selected);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const [sortBy, direction] = sort.split('-');
      params.set('sort', sortBy);
      params.set('direction', direction);
      const res = await fetch(`${API_URL}/equipments?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (requestId === requestSequence.current) {
          setPosts(Array.isArray(data) ? data : []);
          try { localStorage.setItem(POSTS_CACHE_KEY, JSON.stringify(Array.isArray(data) ? data : [])); } catch { /* Cache is optional. */ }
          hasLoaded.current = true;
        }
      } else {
        if (requestId === requestSequence.current) setPosts([]);
      }
    } catch {
      if (requestId === requestSequence.current) setPosts([]);
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [category, search, sort, statusFilter]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => { if (active) fetchPosts(); }, 0);
    fetch(`${API_URL}/categories`)
      .then((response) => (response.ok ? response.json() : []))
      .then((data) => {
        const result = Array.isArray(data) ? data : [];
        setCategories(result);
        try { localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(result)); } catch { /* Cache is optional. */ }
      })
      .catch(() => setCategories([]));
    return () => { active = false; clearTimeout(timer); };
  }, [fetchPosts]);

  const handleDelete = async () => {
    if (!deleteModalPost) return;
    try {
      const token = localStorage.getItem('millennium_admin_token');
      const res = await fetch(`${API_URL}/equipments/${deleteModalPost._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setPosts((current) => current.filter((equipment) => equipment._id !== deleteModalPost._id));
        setSelectedPostIds((current) => current.filter((id) => id !== deleteModalPost._id));
        setDeleteModalPost(null);
      } else {
        alert('Failed to delete equipment.');
      }
    } catch {
      alert('Delete error.');
    }
  };

  const togglePostSelection = (postId) => {
    setSelectedPostIds((selected) => selected.includes(postId)
      ? selected.filter((id) => id !== postId)
      : [...selected, postId]);
  };

  const toggleAllPosts = () => {
    const allVisibleSelected = equipments.length > 0 && equipments.every((equipment) => selectedPostIds.includes(equipment._id));
    setSelectedPostIds(allVisibleSelected ? [] : equipments.map((equipment) => equipment._id));
  };

  const handleBulkAction = async (action) => {
    if (!selectedPostIds.length) return;
    const selectedPosts = equipments.filter((equipment) => selectedPostIds.includes(equipment._id));
    if (action === 'delete' && !window.confirm(`Delete ${selectedPosts.length} selected equipment(s)? This cannot be undone.`)) return;

    setBulkLoading(true);
    try {
      const token = localStorage.getItem('millennium_admin_token');
      const requests = selectedPosts.map(async (equipment) => {
        const response = await fetch(`${API_URL}/equipments/${equipment._id}`, {
          method: action === 'delete' ? 'DELETE' : 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            ...(action !== 'delete' ? { 'Content-Type': 'application/json' } : {})
          },
          ...(action !== 'delete' ? { body: JSON.stringify({ status: action }) } : {})
        });
        if (!response.ok) throw new Error(`Could not ${action} ${equipment.title}`);
        return equipment._id;
      });
      const results = await Promise.allSettled(requests);
      const succeeded = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
      if (action === 'delete') setPosts((current) => current.filter((equipment) => !succeeded.includes(equipment._id)));
      else setPosts((current) => current.map((equipment) => succeeded.includes(equipment._id) ? { ...equipment, status: action } : equipment));
      setSelectedPostIds((current) => current.filter((id) => !succeeded.includes(id)));
      if (results.some((result) => result.status === 'rejected')) {
        alert(`${succeeded.length} equipment(s) updated; ${results.length - succeeded.length} failed.`);
      }
    } catch {
      alert('Could not complete the selected equipment action. Please refresh and try again.');
    } finally {
      setBulkLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">All Equipments</h1>
          <p className="text-slate-600 text-sm mt-1">Manage articles and drafts.</p>
        </div>
        <Link href="/admin-millennium-trading/equipments/new" className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-lg font-semibold flex items-center gap-2">
          <Plus className="w-5 h-5" /> Add New Equipment
        </Link>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b">
          <input aria-label="Search equipments" placeholder="Search equipments" value={search} onChange={(e) => setSearch(e.target.value)} className="border rounded-lg px-4 py-3 text-base text-slate-900" />
          <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="border rounded-lg px-4 py-3 text-base text-slate-900"><option value="">All categories</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.parent ? `— ${c.parent.name} → ` : ''}{c.name}</option>)}</select>
          <select aria-label="Sort equipments" value={sort} onChange={(event) => setSort(event.target.value)} className="border rounded-lg px-4 py-3 text-base"><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="name-asc">A to Z</option><option value="name-desc">Z to A</option></select>
          <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="border rounded-lg px-4 py-3 text-base"><option value="all">All statuses</option><option value="Published">Published</option><option value="Draft">Draft</option></select>
        </div>
        {selectedPostIds.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b bg-emerald-50" aria-label="Bulk actions">
            <span className="font-semibold text-slate-700">{selectedPostIds.length} selected</span>
            <button type="button" disabled={bulkLoading} onClick={() => handleBulkAction('Published')} className="px-4 py-2 rounded-lg bg-emerald-600 text-white disabled:opacity-50">Publish selected</button>
            <button type="button" disabled={bulkLoading} onClick={() => handleBulkAction('Draft')} className="px-4 py-2 rounded-lg bg-slate-700 text-white disabled:opacity-50">Set selected to draft</button>
            <button type="button" disabled={bulkLoading} onClick={() => handleBulkAction('delete')} className="px-4 py-2 rounded-lg bg-red-600 text-white disabled:opacity-50">Delete selected</button>
            <button type="button" disabled={bulkLoading} onClick={() => setSelectedPostIds([])} className="px-3 py-2 text-slate-700 underline disabled:opacity-50">Clear selection</button>
            {bulkLoading && <span role="status" className="text-sm text-slate-600">Working…</span>}
          </div>
        )}
        {loading && equipments.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-lg">Loading equipments...</div>
        ) : equipments.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-lg">No equipments found. Create your first equipment!</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                  <th className="p-4"><input type="checkbox" aria-label="Select all equipments" checked={equipments.length > 0 && equipments.every((equipment) => selectedPostIds.includes(equipment._id))} onChange={toggleAllPosts} /></th>
                  <th className="p-4">Title</th>
                  <th className="p-4">Categories</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Views</th>
                  <th className="p-4">Avg. time</th>
                  <th className="p-4">Publish date</th>
                  <th className="p-4">SEO Health</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800 text-base">
                {equipments.map((equipment) => (
                  <tr key={equipment._id} className="hover:bg-slate-50">
                    <td className="p-4"><input type="checkbox" aria-label={`Select ${equipment.title}`} checked={selectedPostIds.includes(equipment._id)} onChange={() => togglePostSelection(equipment._id)} /></td>
                    <td className="p-4 font-medium">
                      <Link href={`/admin-millennium-trading/equipments/${equipment._id}`} className="hover:text-emerald-700">{equipment.title}</Link>
                    </td>
                    <td className="p-4">
                      {equipment.categories?.length ? equipment.categories.map((category) => (
                        <a
                          key={category._id}
                          href={`/${category.parent?.slug ? `${category.parent.slug}/` : ''}${category.slug}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mr-2 text-emerald-700 underline hover:text-emerald-900"
                        >
                          {category.name}
                        </a>
                      )) : '—'}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded text-xs font-semibold ${equipment.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{equipment.status}</span>
                    </td>
                    <td className="p-4 font-semibold">{equipment.views || 0}</td>
                    <td className="p-4">{Math.floor((equipment.averageTimeSpentSeconds || 0) / 60)}m {Math.round((equipment.averageTimeSpentSeconds || 0) % 60)}s</td>
                    <td className="p-4">{equipment.publishedAt ? new Date(equipment.publishedAt).toLocaleDateString() : '—'}</td>
                    <td className="p-4">
                      <span title={equipment.seoSuggestions?.join('\n') || 'No suggestions'} className={`px-2.5 py-1 rounded-full text-sm font-bold ${equipment.seoScore === 'Good' ? 'bg-emerald-100 text-emerald-800' : equipment.seoScore === 'Needs Improvement' ? 'bg-amber-100 text-amber-900' : 'bg-red-100 text-red-800'}`}>{equipment.seoScore || 'Poor'}</span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        {equipment.status === 'Published' && (
                          <a href={`/equipment/${equipment.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${equipment.title}`} className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"><Eye className="w-4 h-4" /></a>
                        )}
                        <Link href={`/admin-millennium-trading/equipments/${equipment._id}`} className="p-2 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"><Edit className="w-4 h-4" /></Link>
                        <button onClick={() => setDeleteModalPost(equipment)} className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteModalPost && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border">
            <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Equipment</h3>
            <p className="text-slate-600 mb-6">Are you sure you want to delete &quot;{deleteModalPost.title}&quot;?</p>
            <div className="flex items-center justify-end gap-3">
              <button onClick={() => setDeleteModalPost(null)} className="px-4 py-2 bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
