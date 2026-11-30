'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const INITIAL = { stockListTitle: 'Current Stock List', stockListCategories: [], stockListPosts: [] };

export default function StockListSettingsPage() {
  const [settings, setSettings] = useState(INITIAL);
  const [categories, setCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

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
      fetch(`${API}/public?limit=100`).then(async (response) => {
        if (!response.ok) throw new Error('Could not load published posts.');
        return response.json();
      }),
    ]).then(([data, categoryData, postData]) => {
      setSettings({ ...INITIAL, ...data });
      setCategories(Array.isArray(categoryData) ? categoryData : []);
      setPosts(Array.isArray(postData) ? postData : Array.isArray(postData.posts) ? postData.posts : []);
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
      setSettings({ ...settings, ...(await refreshedResponse.json()) });
      setMessage('Stock List page settings saved.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save Stock List settings.');
    } finally {
      setSaving(false);
    }
  };

  const isSelected = (field, item) => (settings[field] || []).some((value) => (value?._id || value) === item._id);
  const rootCategories = categories.filter((category) => !category.parent);

  return <>
    <h1 className="text-3xl font-bold mb-2">Stock List Page</h1>
    <p className="text-slate-600 mb-6">Choose which categories and posts appear on the live Stock List page.</p>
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
        <p className="text-sm text-slate-600 mb-4">For example: Pre Press, Press, Post Press / Bindery, Packaging, Web Press and Misc.</p>
        <div className="max-h-64 overflow-y-auto border rounded p-3">{categories.map((category) => <label key={category._id} className="flex items-center gap-2 py-1"><input type="checkbox" checked={isSelected('stockListCategories', category)} onChange={() => toggle('stockListCategories', category._id)} /><span>{category.parent ? `— ${category.parent.name || rootCategories.find((root) => root._id === (category.parent?._id || category.parent))?.name} → ` : ''}{category.name}</span></label>)}</div>
      </section>
      <section className="wp-card">
        <h2 className="text-xl font-bold mb-3">Individual Posts to Show</h2>
        <p className="text-sm text-slate-600 mb-4">Choose individual published posts. If both categories and posts are selected, a post appears if it matches either selection.</p>
        <div className="max-h-80 overflow-y-auto border rounded p-3">{posts.map((post) => <label key={post._id} className="flex items-center gap-2 py-1"><input type="checkbox" checked={isSelected('stockListPosts', post)} onChange={() => toggle('stockListPosts', post._id)} /><span>{post.title}</span><small className="ml-auto text-slate-500">{post.categories?.map((category) => category.name).join(', ')}</small></label>)}</div>
        {!settings.stockListCategories.length && !settings.stockListPosts.length && <p className="mt-3 text-amber-700">No filters selected: the live page will show all published posts.</p>}
      </section>
      <button disabled={saving} className="bg-slate-900 text-white rounded-lg px-6 py-3 font-bold disabled:opacity-60">{saving ? 'Saving…' : 'Save Stock List settings'}</button>
    </form>
  </>;
}