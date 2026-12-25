'use client';

import { getApiUrl } from '../../../lib/apiUrl';

import { useEffect, useState } from 'react';

const API = getApiUrl();
const INITIAL = { stockListTitle: 'Current Stock List', stockListCategories: [], stockListPosts: [] };

export default function StockListSettingsPage() {
  const [settings, setSettings] = useState(INITIAL);
  const [categories, setCategories] = useState([]);
  const [categorySearch, setCategorySearch] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [draggedCategoryId, setDraggedCategoryId] = useState(null);

  const normalizeSettings = (data) => ({
    ...INITIAL,
    ...data,
    stockListCategories: Array.isArray(data?.stockListCategories)
      ? data.stockListCategories.map((item) => item?._id || item).filter(Boolean)
      : [],
    stockListPosts: [],
  });

  useEffect(() => {
    Promise.all([
      fetch(`${API}/settings`).then(async (response) => {
        if (!response.ok) throw new Error('Could not load Stock List settings.');
        return response.json();
      }),
      fetch(`${API}/categories`).then(async (response) => {
        if (!response.ok) throw new Error('Could not load categories.');
        return response.json();
      }),
    ]).then(([data, categoryData]) => {
      setSettings(normalizeSettings(data));
      setCategories(Array.isArray(categoryData) ? categoryData : []);
    }).catch(() => setError('Could not load Stock List settings.'));
  }, []);

  const toggle = (field, id) => {
    const selected = (settings[field] || []).map((item) => item?._id || item);
    setSettings((current) => ({ ...current, [field]: selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id] }));
  };

  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save Stock List settings.');
      const refreshedResponse = await fetch(`${API}/settings`);
      if (!refreshedResponse.ok) throw new Error('Settings saved, but could not reload them.');
      setSettings(normalizeSettings(await refreshedResponse.json()));
      setMessage('Stock List page settings saved.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save Stock List settings.');
    } finally {
      setSaving(false);
    }
  };

  const isSelected = (field, item) => (settings[field] || []).some((value) => (value?._id || value) === item._id);
  const rootCategories = categories.filter((category) => !category.parent);
  const selectedCategories = (settings.stockListCategories || [])
    .map((id) => categories.find((category) => String(category._id) === String(id)))
    .filter(Boolean);
  const moveCategory = (draggedId, targetId) => {
    if (!draggedId || draggedId === targetId) return;
    setSettings((current) => {
      const order = [...(current.stockListCategories || [])];
      const from = order.indexOf(draggedId);
      const to = order.indexOf(targetId);
      if (from < 0 || to < 0) return current;
      order.splice(to, 0, order.splice(from, 1)[0]);
      return { ...current, stockListCategories: order };
    });
  };
  const normalizedSearch = categorySearch.trim().toLowerCase();
  const visibleCategories = categories
    .filter((category) => {
      if (!normalizedSearch) return true;
      const parentName = category.parent?.name || rootCategories.find((root) => root._id === (category.parent?._id || category.parent))?.name || '';
      return `${parentName} ${category.name}`.toLowerCase().includes(normalizedSearch);
    })
    .sort((left, right) => {
      const selectedDifference = Number(isSelected('stockListCategories', right)) - Number(isSelected('stockListCategories', left));
      return selectedDifference || left.name.localeCompare(right.name);
    });

  return <>
    <h1 className="text-3xl font-bold mb-2">Stock List Page</h1>
    <p className="text-slate-600 mb-6">Choose which categories appear on the live Stock List page.</p>
    {error && <p role="alert" className="bg-red-100 text-red-900 p-4 rounded mb-4">{error}</p>}
    {message && <p role="status" className="bg-emerald-100 text-emerald-900 p-4 rounded mb-4">{message}</p>}
    <form onSubmit={save} className="max-w-4xl">
      <section className="wp-card">
        <h2 className="text-xl font-bold mb-4">Page Content</h2>
        <label className="block font-semibold mb-2" htmlFor="stock-list-title">Page title</label>
        <input id="stock-list-title" value={settings.stockListTitle} onChange={(event) => setSettings({ ...settings, stockListTitle: event.target.value })} className="w-full border rounded-lg p-3 mb-4" />
      </section>
      <section className="wp-card">
        <h2 className="text-xl font-bold mb-3">Categories to Show</h2>
        <p className="text-sm text-slate-600 mb-4">For example: Pre Press, Press, Equipment Press / Bindery, Packaging, Web Press and Misc.</p>
        <input
          type="search"
          value={categorySearch}
          onChange={(event) => setCategorySearch(event.target.value)}
          placeholder="Search categories…"
          aria-label="Search Stock List categories"
          className="mb-3 w-full rounded-lg border p-3"
        />
        <div className="max-h-64 overflow-y-auto rounded border p-3">
          {visibleCategories.length ? visibleCategories.map((category) => (
            <label key={category._id} className="flex items-center gap-2 py-1">
              <input type="checkbox" checked={isSelected('stockListCategories', category)} onChange={() => toggle('stockListCategories', category._id)} />
              <span>{category.parent ? `— ${category.parent.name || rootCategories.find((root) => root._id === (category.parent?._id || category.parent))?.name} → ` : ''}{category.name}</span>
            </label>
          )) : <p className="py-2 text-sm text-slate-500">No categories match your search.</p>}
        </div>
        <div className="mt-5">
          <h3 className="mb-2 font-semibold">Selected categories (drag to reorder)</h3>
          {selectedCategories.length ? <div className="space-y-2" aria-label="Selected Stock List categories">
            {selectedCategories.map((category) => <div key={category._id} draggable onDragStart={() => setDraggedCategoryId(category._id)} onDragOver={(event) => event.preventDefault()} onDrop={() => moveCategory(draggedCategoryId, category._id)} onDragEnd={() => setDraggedCategoryId(null)} className="flex cursor-grab items-center gap-3 rounded-lg border bg-slate-50 px-3 py-2 active:cursor-grabbing"><span aria-hidden="true" className="text-slate-400">☷</span><span>{category.name}</span></div>)}
          </div> : <p className="text-sm text-slate-500">No categories selected yet.</p>}
        </div>
        {!settings.stockListCategories.length && <p className="mt-3 text-amber-700">Select at least one category to show featured equipment.</p>}
      </section>
      <button disabled={saving} className="bg-slate-900 text-white rounded-lg px-6 py-3 font-bold disabled:opacity-60">{saving ? 'Saving…' : 'Save Stock List settings'}</button>
    </form>
  </>;
}
