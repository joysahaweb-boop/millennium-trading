'use client';

import { getApiUrl } from '../../../lib/apiUrl';

import { useEffect, useState } from 'react';

const API = getApiUrl();
const INITIAL = { sparePartsTitle: 'Spare Parts', sparePartsAllPosts: true, sparePartsCategories: [], sparePartsPosts: [], sparePartsPageSize: 15 };

export default function SparePartsSettingsPage() {
  const [settings, setSettings] = useState(INITIAL);
  const [categories, setCategories] = useState([]);
  const [posts, setPosts] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/settings`).then(async (response) => {
        if (!response.ok) throw new Error('Could not load Spare Parts settings.');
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
    }).catch(() => setError('Could not load Spare Parts settings.'));
  }, []);

  const toggle = (field, id) => {
    const selected = (settings[field] || []).map((item) => item?._id || item);
    setSettings((current) => ({ ...current, [field]: selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id] }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save settings.');
      const refreshedResponse = await fetch(`${API}/settings`);
      if (!refreshedResponse.ok) throw new Error('Settings saved, but could not reload them.');
      const refreshed = await refreshedResponse.json();
      setSettings({ ...INITIAL, ...refreshed });
      setMessage('Spare Parts page settings saved.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  const selected = (field, item) => (settings[field] || []).some((value) => (value?._id || value) === item._id);
  const rootCategories = categories.filter((category) => !category.parent);

  return <>
    <h1 className="text-3xl font-bold mb-2">Spare Parts Page</h1>
    <p className="text-slate-600 mb-6">Control the live Spare Parts page content, post selection and pagination.</p>
    {error && <p role="alert" className="bg-red-100 text-red-900 p-4 rounded mb-4">{error}</p>}
    {message && <p role="status" className="bg-emerald-100 text-emerald-900 p-4 rounded mb-4">{message}</p>}
    <form onSubmit={save} className="max-w-4xl">
      <section className="wp-card">
        <h2 className="text-xl font-bold mb-4">Page Content</h2>
        <label className="block font-semibold mb-2" htmlFor="spare-parts-title">Page title</label>
        <input id="spare-parts-title" value={settings.sparePartsTitle} onChange={(event) => setSettings({ ...settings, sparePartsTitle: event.target.value })} className="w-full border rounded-lg p-3 mb-4" />
      </section>
      <section className="wp-card">
        <h2 className="text-xl font-bold mb-3">Posts to Display</h2>
        <label className="flex items-center gap-3 mb-4"><input type="checkbox" checked={settings.sparePartsAllPosts} onChange={(event) => setSettings({ ...settings, sparePartsAllPosts: event.target.checked })} /><span className="font-semibold">Show all published posts</span></label>
        {!settings.sparePartsAllPosts && <>
          <p className="text-sm text-slate-600 mb-4">Select categories and/or individual posts. If both lists have selections, posts matching either selection will appear.</p>
          <fieldset className="mb-5"><legend className="font-semibold mb-2">Categories</legend><div className="max-h-56 overflow-y-auto border rounded p-3">{categories.map((category) => <label key={category._id} className="flex items-center gap-2 py-1"><input type="checkbox" checked={selected('sparePartsCategories', category)} onChange={() => toggle('sparePartsCategories', category._id)} /><span>{category.parent ? `— ${category.parent.name || rootCategories.find((root) => root._id === (category.parent?._id || category.parent))?.name} → ` : ''}{category.name}</span></label>)}</div></fieldset>
          <fieldset><legend className="font-semibold mb-2">Individual posts</legend><div className="max-h-72 overflow-y-auto border rounded p-3">{posts.map((post) => <label key={post._id} className="flex items-center gap-2 py-1"><input type="checkbox" checked={selected('sparePartsPosts', post)} onChange={() => toggle('sparePartsPosts', post._id)} /><span>{post.title}</span><small className="ml-auto text-slate-500">{post.categories?.map((category) => category.name).join(', ')}</small></label>)}</div></fieldset>
        </>}
      </section>
      <section className="wp-card">
        <h2 className="text-xl font-bold mb-3">Pagination</h2>
        <label className="block font-semibold mb-2" htmlFor="spare-parts-page-size">Posts per page (maximum 15)</label>
        <input id="spare-parts-page-size" type="number" min="1" max="15" value={settings.sparePartsPageSize} onChange={(event) => setSettings({ ...settings, sparePartsPageSize: Math.min(15, Math.max(1, Number(event.target.value) || 1)) })} className="w-36 border rounded-lg p-3" />
        <p className="text-sm text-slate-500 mt-2">Next/Previous navigation appears when the selected posts span multiple pages.</p>
      </section>
      <button disabled={saving} className="bg-slate-900 text-white rounded-lg px-6 py-3 font-bold disabled:opacity-60">{saving ? 'Saving…' : 'Save Spare Parts settings'}</button>
    </form>
  </>;
}
