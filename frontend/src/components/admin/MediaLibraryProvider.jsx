'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ImagePlus, Search, Trash2, UploadCloud, X } from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const MediaLibraryContext = createContext({ openMediaLibrary: () => {} });

export function useMediaLibrary() {
  return useContext(MediaLibraryContext);
}

export function MediaSelectButton({ onSelect, label = 'Select / Upload Media', className = '', disabled = false }) {
  const { openMediaLibrary } = useMediaLibrary();
  return <button type="button" disabled={disabled} onClick={() => openMediaLibrary(onSelect)} className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-800 hover:border-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}><ImagePlus className="h-5 w-5" />{label}</button>;
}

function MediaLibraryModal({ onClose, onSelect }) {
  const [tab, setTab] = useState('library');
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [altText, setAltText] = useState('');
  const [savingAlt, setSavingAlt] = useState(false);
  const token = typeof window !== 'undefined' ? localStorage.getItem('millennium_admin_token') : '';

  const loadLibrary = useCallback(async (query = '') => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API}/media?search=${encodeURIComponent(query)}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load media library.');
      setItems(Array.isArray(data) ? data : []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(() => loadLibrary(), 0);
    return () => clearTimeout(timer);
  }, [loadLibrary]);

  useEffect(() => {
    if (tab !== 'library') return undefined;
    const timer = setTimeout(() => loadLibrary(search), 250);
    return () => clearTimeout(timer);
  }, [loadLibrary, search, tab]);

  const uploadFiles = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    setError('');
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append('file', file);
        const response = await fetch(`${API}/media/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || `Could not upload ${file.name}.`);
        setItems((current) => [data, ...current.filter((item) => item._id !== data._id)]);
        setSelected(data);
        setAltText(data.altText || '');
      }
      setTab('library');
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
    }
  };

  const deleteAsset = async (event, item) => {
    event.stopPropagation();
    if (!window.confirm(`Permanently delete “${item.originalFilename || item.publicId}” from Cloudinary? Any page using this URL will lose its image.`)) return;
    setError('');
    try {
      const response = await fetch(`${API}/media/${item._id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not delete media.');
      setItems((current) => current.filter((asset) => asset._id !== item._id));
      if (selected?._id === item._id) { setSelected(null); setAltText(''); }
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const saveAltText = async () => {
    if (!selected) return;
    setSavingAlt(true);
    setError('');
    try {
      const response = await fetch(`${API}/media/${selected._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ altText }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save alt text.');
      setItems((current) => current.map((item) => item._id === data._id ? data : item));
      setSelected(data);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingAlt(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-2 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="media-library-heading" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b px-5 py-4 sm:px-7">
          <div><h2 id="media-library-heading" className="text-xl font-bold text-slate-900">Media Library</h2><p className="text-sm text-slate-500">Cloudinary media for this website</p></div>
          <button type="button" aria-label="Close media library" onClick={onClose} className="rounded p-2 text-slate-600 hover:bg-slate-100"><X /></button>
        </header>
        <nav className="flex border-b px-5 sm:px-7" aria-label="Media tabs">
          {[['library', 'Media Library'], ['upload', 'Upload Files']].map(([key, label]) => <button type="button" key={key} onClick={() => { setTab(key); if (key === 'library') loadLibrary(search); }} className={`border-b-2 px-4 py-3 font-semibold ${tab === key ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-600'}`}>{label}</button>)}
        </nav>
        {error && <p role="alert" className="mx-5 mt-4 rounded bg-red-50 p-3 text-red-800 sm:mx-7">{error}</p>}
        {tab === 'upload' ? (
          <div className="flex-1 overflow-auto p-5 sm:p-8">
            <label onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); uploadFiles(event.dataTransfer.files); }} className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center hover:border-emerald-500">
              <UploadCloud className="mb-3 h-12 w-12 text-emerald-700" />
              <span className="text-lg font-semibold text-slate-800">{uploading ? 'Uploading to Cloudinary…' : 'Drop images here or choose files'}</span>
              <span className="mt-2 text-sm text-slate-500">Images up to 15 MB each</span>
              <input type="file" accept="image/*" multiple disabled={uploading} onChange={(event) => { uploadFiles(event.target.files); event.target.value = ''; }} className="sr-only" />
            </label>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="border-b p-4 sm:px-7"><label className="relative block"><Search className="absolute left-3 top-3 h-5 w-5 text-slate-400" /><input aria-label="Search media" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search media filename…" className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3" /></label></div>
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[1fr_280px]">
              <div className="min-h-64 overflow-y-auto p-4 sm:p-6">
                {loading ? <p className="p-8 text-center text-slate-500">Loading media…</p> : items.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{items.map((item) => <button type="button" key={item._id} onClick={() => { setSelected(item); setAltText(item.altText || ''); }} className={`group relative aspect-square overflow-hidden rounded-lg border-2 bg-slate-100 ${selected?._id === item._id ? 'border-emerald-600 ring-2 ring-emerald-200' : 'border-transparent hover:border-slate-300'}`} aria-label={`Select ${item.originalFilename || item.publicId}`}><img src={item.secureUrl} alt={item.altText || item.originalFilename || ''} className="h-full w-full object-cover" /><span className="absolute inset-x-0 bottom-0 truncate bg-slate-950/70 px-2 py-1 text-left text-xs text-white">{item.originalFilename || item.publicId}</span><span role="button" tabIndex={0} aria-label={`Delete ${item.originalFilename || item.publicId}`} onClick={(event) => deleteAsset(event, item)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') deleteAsset(event, item); }} className="absolute right-2 top-2 rounded bg-white/95 p-2 text-red-600 shadow hover:bg-red-50"><Trash2 className="h-4 w-4" /></span></button>)}</div> : <p className="p-8 text-center text-slate-500">No media found. Upload an image to get started.</p>}
              </div>
              <aside className="overflow-y-auto border-t bg-slate-50 p-4 md:border-l md:border-t-0">
                {selected ? <div className="space-y-3 text-sm"><img src={selected.secureUrl} alt={altText || selected.originalFilename || ''} className="aspect-video w-full rounded bg-white object-contain" /><h3 className="break-all font-semibold text-slate-900">{selected.originalFilename || selected.publicId}</h3><p className="text-slate-600">{selected.width || '—'} × {selected.height || '—'} px · {selected.format?.toUpperCase() || 'IMAGE'}</p><label className="block font-semibold">Alt text<input value={altText} onChange={(event) => setAltText(event.target.value)} onBlur={saveAltText} className="mt-1 w-full rounded border border-slate-300 p-2 font-normal" /></label><label className="block font-semibold">URL<input readOnly value={selected.secureUrl} className="mt-1 w-full rounded border border-slate-300 bg-white p-2 font-normal" /></label><button type="button" disabled={savingAlt} onClick={saveAltText} className="w-full rounded border border-slate-300 bg-white py-2 font-semibold disabled:opacity-50">{savingAlt ? 'Saving…' : 'Save alt text'}</button></div> : <p className="py-8 text-center text-slate-500">Select a media item to preview details.</p>}
              </aside>
            </div>
          </div>
        )}
        <footer className="flex items-center justify-between gap-3 border-t bg-white px-5 py-4 sm:px-7"><span className="truncate text-sm text-slate-500">{selected ? selected.originalFilename || selected.publicId : 'No media selected'}</span><div className="flex gap-2"><button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700">Cancel</button><button type="button" disabled={!selected} onClick={() => { onSelect(selected.secureUrl, selected); onClose(); }} className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50">Insert / Select Media</button></div></footer>
      </div>
    </div>
  );
}

export default function MediaLibraryProvider({ children }) {
  const [request, setRequest] = useState(null);
  const openMediaLibrary = (onSelect) => setRequest({ onSelect });
  const closeMediaLibrary = () => setRequest(null);
  const value = useMemo(() => ({ openMediaLibrary }), []);
  return <MediaLibraryContext.Provider value={value}>{children}{request && <MediaLibraryModal onSelect={request.onSelect} onClose={closeMediaLibrary} />}</MediaLibraryContext.Provider>;
}