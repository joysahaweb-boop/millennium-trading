'use client';

import { getApiUrl } from '../../lib/apiUrl';
import { optimizeCloudinaryUrl } from '../../lib/cloudinaryUrl';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ImagePlus, Search, UploadCloud, X } from 'lucide-react';

const API = getApiUrl();
const MEDIA_CACHE_KEY = 'millennium-media-library-cache-v1';
let mediaCacheLoaded = false;

function readMediaCache() {
  if (typeof window === 'undefined') return [];
  try {
    const cached = JSON.parse(localStorage.getItem(MEDIA_CACHE_KEY) || 'null');
    if (Array.isArray(cached)) {
      mediaCacheLoaded = true;
      return cached;
    }
  } catch { /* Cache is optional. */ }
  return [];
}
const MediaLibraryContext = createContext({ openMediaLibrary: () => {} });

export function useMediaLibrary() {
  return useContext(MediaLibraryContext);
}

export function MediaSelectButton({ onSelect, label = 'Select / Upload Media', className = '', disabled = false, multiple = false, attachedUrls = [], showAttachmentTabs = true, prioritizeAttached = false }) {
  const { openMediaLibrary } = useMediaLibrary();
  return <button type="button" disabled={disabled} onClick={() => openMediaLibrary(onSelect, { multiple, attachedUrls, showAttachmentTabs, prioritizeAttached })} className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-800 hover:border-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}><ImagePlus className="h-5 w-5" />{label}</button>;
}

function cloudinaryIdFromUrl(url) {
  if (typeof url !== 'string') return '';
  const uploadIndex = url.indexOf('/image/upload/');
  if (uploadIndex < 0) return '';
  let path = url.slice(uploadIndex + '/image/upload/'.length).split(/[?#]/)[0];
  const version = path.match(/(?:^|\/)v\d+\/(.*)$/i);
  if (version) path = version[1];
  else {
    const parts = path.split('/');
    while (parts.length > 1 && /^(?:f_|q_|c_|w_|h_|dpr_|e_|g_|ar_|r_|fl_|l_|b_)/i.test(parts[0])) parts.shift();
    path = parts.join('/');
  }
  return path.replace(/\.[^/.]+$/, '');
}

function isMediaAttachedToUrls(item, attachedUrls) {
  return (attachedUrls || []).some((url) => url === item.secureUrl || (cloudinaryIdFromUrl(url) && cloudinaryIdFromUrl(url) === item.publicId));
}

function imageThumbnailUrl(url, width = 240) {
  const optimized = optimizeCloudinaryUrl(url, width);
  if (optimized === url && typeof url === 'string' && url.includes('/image/upload/')) {
    return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  return optimized;
}

function MediaLibraryModal({ onClose, onSelect, multiple, attachedUrls, showAttachmentTabs, prioritizeAttached }) {
  const [tab, setTab] = useState('library');
  const [items, setItems] = useState(readMediaCache);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [altText, setAltText] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [savingAlt, setSavingAlt] = useState(false);
  const [mediaType, setMediaType] = useState('all');
  const [attachmentFilter, setAttachmentFilter] = useState(showAttachmentTabs && attachedUrls?.length ? 'attached' : 'all');
  const sort = 'date-desc';
  const [picked, setPicked] = useState([]);
  const [attachedOrder, setAttachedOrder] = useState([]);
  const [draggedAttachedId, setDraggedAttachedId] = useState(null);
  const [deselectedAttached, setDeselectedAttached] = useState([]);
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0, failed: [] });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [defaultSortApplied, setDefaultSortApplied] = useState(false);
  const token = typeof window !== 'undefined' ? localStorage.getItem('millennium_admin_token') : '';
  const isAttachedToCurrent = (item) => isMediaAttachedToUrls(item, attachedUrls);
  const defaultAttachedIds = [...items].filter(isAttachedToCurrent).sort((left, right) => {
    const leftUrlIndex = attachedUrls.findIndex((url) => url === left.secureUrl || cloudinaryIdFromUrl(url) === left.publicId);
    const rightUrlIndex = attachedUrls.findIndex((url) => url === right.secureUrl || cloudinaryIdFromUrl(url) === right.publicId);
    return leftUrlIndex - rightUrlIndex;
  }).map((item) => item._id);
  const currentAttached = items.find(isAttachedToCurrent) || null;
  const activeSelected = selected || (multiple ? currentAttached : prioritizeAttached ? currentAttached : null);

  const loadLibrary = useCallback(async (query = '', requestedPage = 1, append = false) => {
    if (!mediaCacheLoaded || query || append) setLoading(true);
    setError('');
    try {
      const [sortBy, direction] = sort.split('-');
      const response = await fetch(`${API}/media?search=${encodeURIComponent(query)}&limit=100&page=${requestedPage}&sort=${sortBy}&direction=${direction}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not load media library.');
      const results = Array.isArray(data) ? data : (data.items || []);
      const reordered = prioritizeAttached && !defaultSortApplied && sort === 'date-desc'
        ? [...results].sort((left, right) => Number(isMediaAttachedToUrls(right, attachedUrls)) - Number(isMediaAttachedToUrls(left, attachedUrls)))
        : results;
      setItems((current) => append ? [...current, ...reordered] : reordered);
      if (!append && !query && requestedPage === 1) {
        mediaCacheLoaded = true;
        try { localStorage.setItem(MEDIA_CACHE_KEY, JSON.stringify(results)); } catch { /* Cache quota is not critical. */ }
      }
      if (!append) setDefaultSortApplied(true);
      setPage(data.page || 1);
      setPages(data.pages || 1);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [attachedUrls, defaultSortApplied, prioritizeAttached, sort, token]);

  useEffect(() => {
    if (tab !== 'library') return undefined;
    Promise.resolve().then(() => loadLibrary(search, 1, false));
    return undefined;
  }, [loadLibrary, search, tab]);

  const orderedItems = items;
  const activeAttachedOrder = attachedOrder.length ? attachedOrder : defaultAttachedIds;
  const orderedAttachedItems = [...items].sort((left, right) => {
    if (!isAttachedToCurrent(left) || !isAttachedToCurrent(right)) return 0;
    return activeAttachedOrder.indexOf(left._id) - activeAttachedOrder.indexOf(right._id);
  });
  const selectedMediaIds = multiple
    ? [...new Set([...picked, ...(attachmentFilter === 'attached' ? items.filter((item) => isAttachedToCurrent(item) && !deselectedAttached.includes(item._id)).map((item) => item._id) : [])])]
    : activeSelected ? [activeSelected._id] : [];
  const deletablePicked = selectedMediaIds.filter((id) => items.some((item) => item._id === id));
  const isSelected = (item) => multiple ? selectedMediaIds.includes(item._id) : activeSelected?._id === item._id;
  const toggleItem = (item) => {
    if (multiple) {
      const shouldDeselect = selectedMediaIds.includes(item._id);
      if (isAttachedToCurrent(item)) setDeselectedAttached((current) => shouldDeselect ? [...new Set([...current, item._id])] : current.filter((id) => id !== item._id));
      setPicked((current) => shouldDeselect ? current.filter((id) => id !== item._id) : [...new Set([...current, item._id])]);
      setSelected(item);
      setAltText(item.altText || '');
      setDisplayName(item.displayName || item.originalFilename || '');
      return;
    }
    setSelected((current) => current?._id === item._id ? null : item);
    setAltText(item.altText || '');
    setDisplayName(item.displayName || item.originalFilename || '');
  };

  const uploadFiles = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    setError('');
    const fileList = Array.from(files);
    setUploadProgress({ done: 0, total: fileList.length, failed: [] });
    try {
      let nextIndex = 0;
      const failed = [];
      const workers = Array.from({ length: Math.min(fileList.length, 3) }, async () => {
        while (nextIndex < fileList.length) {
          const index = nextIndex++;
          const file = fileList[index];
          try {
            if (file.size > 15 * 1024 * 1024) throw new Error('File exceeds the 15 MB server limit.');
            if (!/^image\/(jpeg|png|webp|gif|x-icon|vnd\.microsoft\.icon|svg\+xml)$/i.test(file.type)) throw new Error('Unsupported image type. Use JPG, PNG, WebP, GIF, ICO, or SVG.');
            const form = new FormData();
            form.append('file', file);
            let response;
            let data;
            for (let attempt = 0; attempt < 3; attempt += 1) {
              try {
                response = await fetch(`${API}/media/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
                data = await response.json().catch(() => ({}));
                if (response.ok || response.status < 500) break;
              } catch {
                if (attempt === 2) throw new Error(`Network error uploading ${file.name}. Check the connection and retry.`);
              }
              await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
            }
            if (!response?.ok) throw new Error(data?.error || `Upload failed (HTTP ${response?.status || 'network error'}).`);
            setItems((current) => [data, ...current.filter((item) => item._id !== data._id)]);
            setPicked((current) => multiple ? [...new Set([...current, data._id])] : current);
            setSelected(data);
            setAltText(data.altText || '');
            setDisplayName(data.displayName || data.originalFilename || '');
          } catch (uploadError) {
            failed.push(`${file.name}: ${uploadError.message}`);
          } finally {
            setUploadProgress((current) => ({ ...current, done: current.done + 1 }));
          }
        }
      });
      await Promise.all(workers);
      setUploadProgress((current) => ({ ...current, failed }));
      if (failed.length) setError(failed.join(' · '));
      setTab('library');
    } finally {
      setUploading(false);
    }
  };

  const deleteSelected = async () => {
    const deleteIds = selectedMediaIds.filter((id) => items.some((item) => item._id === id));
    if (!deleteIds.length) return;
    if (!window.confirm(`Permanently delete ${deleteIds.length} selected media item(s) from Cloudinary? This may break images used by equipments.`)) return;
    setError('');
    try {
      const results = await Promise.all(deleteIds.map(async (id) => {
        const response = await fetch(`${API}/media/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
        const data = await response.json().catch(() => ({}));
        return { id, ok: response.ok, error: response.ok ? '' : (data.error || `HTTP ${response.status}`) };
      }));
      const removed = new Set(results.filter((result) => result.ok).map((result) => result.id));
      setItems((current) => current.filter((asset) => !removed.has(asset._id)));
      setPicked((current) => current.filter((id) => !removed.has(id)));
      setDeselectedAttached((current) => current.filter((id) => !removed.has(id)));
      if (selected && removed.has(selected._id)) { setSelected(null); setAltText(''); }
      if (results.some((result) => !result.ok)) setError(`${removed.size} deleted; ${results.length - removed.size} failed. ${results.filter((entry) => !entry.ok).map((entry) => entry.error).join(' ')}`);
    } catch (deleteError) { setError(deleteError.message); }
  };

  const activeName = displayName || activeSelected?.displayName || activeSelected?.originalFilename || '';
  const activeAlt = altText || activeSelected?.altText || '';

  const saveAltText = async () => {
    if (!activeSelected) return;
    setSavingAlt(true);
    setError('');
    try {
      const response = await fetch(`${API}/media/${activeSelected._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ altText: activeAlt, displayName: activeName }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save alt text.');
      setItems((current) => current.map((item) => item._id === data._id ? data : item));
      setSelected(data);
      setAltText(data.altText || '');
      setDisplayName(data.displayName || data.originalFilename || '');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingAlt(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-2 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="media-library-heading" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="flex h-[94vh] w-full max-w-[min(96vw,1600px)] flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b px-5 py-4 sm:px-7">
          <div><h2 id="media-library-heading" className="text-xl font-bold text-slate-900">Media Library</h2><p className="text-sm text-slate-500">Cloudinary media for this website</p></div>
          <button type="button" aria-label="Close media library" onClick={onClose} className="rounded p-2 text-slate-600 hover:bg-slate-100"><X /></button>
        </header>
        <nav className="flex border-b px-5 sm:px-7" aria-label="Media tabs">
          {[['upload', 'Upload files'], ['library', 'Media Library']].map(([key, label]) => <button type="button" key={key} onClick={() => { setTab(key); if (key === 'library') loadLibrary(search); }} className={`border-b-2 px-4 py-3 font-semibold ${tab === key ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600'}`}>{label}</button>)}
        </nav>
        {error && <p role="alert" className="mx-5 mt-4 rounded bg-red-50 p-3 text-red-800 sm:mx-7">{error}</p>}
        {tab === 'upload' ? (
          <div className="flex-1 overflow-auto p-5 sm:p-8">
            <label onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); uploadFiles(event.dataTransfer.files); }} className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center hover:border-emerald-500">
              <UploadCloud className="mb-3 h-12 w-12 text-emerald-700" />
            <span className="text-lg font-semibold text-slate-800">{uploading ? `Uploading ${uploadProgress.done} of ${uploadProgress.total}…` : 'Drop images here or choose files'}</span>
              <span className="mt-2 text-sm text-slate-500">Images up to 15 MB each</span>
              <input type="file" accept="image/*" multiple disabled={uploading} onChange={(event) => { uploadFiles(event.target.files); event.target.value = ''; }} className="sr-only" />
            </label>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-end gap-4 border-b p-4 sm:px-7">
              <label className="text-sm font-medium text-slate-700">Filter by type<select value={mediaType} onChange={(event) => setMediaType(event.target.value)} className="mt-1 block min-w-32 rounded border border-slate-300 bg-white px-3 py-2"><option value="all">All media</option><option value="image">Images</option></select></label>
              <label className="relative ml-auto block min-w-64"><span className="mb-1 block text-sm font-medium text-slate-700">Search for media</span><Search className="absolute left-3 top-10 h-4 w-4 text-slate-400" /><input aria-label="Search media" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search media…" className="w-full rounded border border-slate-300 py-2 pl-9 pr-3" /></label>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2 sm:px-7">
              {showAttachmentTabs && [['attached', 'Attached'], ['unattached', 'Unattached'], ['all', 'All']].map(([key, label]) => <button key={key} type="button" disabled={key === 'attached' && (!attachedUrls || attachedUrls.length === 0)} onClick={() => setAttachmentFilter(key)} className={`rounded-full px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${attachmentFilter === key ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{label}</button>)}
              {multiple && <button type="button" onClick={() => setPicked(items.every((item) => selectedMediaIds.includes(item._id)) ? [] : items.map((item) => item._id))} className="ml-auto text-sm font-semibold text-blue-700">{items.length && items.every((item) => selectedMediaIds.includes(item._id)) ? 'Unselect all' : 'Select all'}</button>}
              <span className="text-sm text-slate-600">{selectedMediaIds.length} selected</span>
              <button type="button" disabled={!deletablePicked.length} onClick={deleteSelected} className="rounded bg-red-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">Delete selected</button>
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[minmax(0,1fr)_300px]">
              <div className="min-h-64 overflow-y-auto p-4 sm:p-6">
                {loading && !items.length ? <p className="p-8 text-center text-slate-500">Loading media…</p> : items.length ? <><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">{(attachmentFilter === 'attached' ? orderedAttachedItems : orderedItems).filter((item) => (mediaType === 'all' || (item.resourceType || 'image') === mediaType) && (attachmentFilter === 'all' || isAttachedToCurrent(item) === (attachmentFilter === 'attached'))).map((item) => { const isAttached = isAttachedToCurrent(item); const checked = isSelected(item); return <div role="button" tabIndex={0} key={item._id} draggable={attachmentFilter === 'attached'} onDragStart={(event) => { setDraggedAttachedId(item._id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', item._id); }} onDragOver={(event) => { if (attachmentFilter !== 'attached') return; event.preventDefault(); const fromId = draggedAttachedId || event.dataTransfer.getData('text/plain'); if (!fromId || fromId === item._id || !isAttachedToCurrent(item)) return; setAttachedOrder((current) => { const next = [...(current.length ? current : defaultAttachedIds)]; const from = next.indexOf(fromId); const to = next.indexOf(item._id); if (from < 0 || to < 0) return current; next.splice(to, 0, next.splice(from, 1)[0]); return next; }); }} onDrop={(event) => { event.preventDefault(); setDraggedAttachedId(null); }} onDragEnd={() => setDraggedAttachedId(null)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleItem(item); } }} onClick={() => toggleItem(item)} className={`group relative cursor-pointer overflow-hidden border bg-white text-left ${checked ? 'border-blue-600 ring-2 ring-blue-500' : 'border-slate-300 hover:border-slate-500'}`} aria-label={`Select ${item.originalFilename || item.publicId}${attachmentFilter === 'attached' ? ', drag to reorder' : ''}`}><span className="absolute left-1 top-1 z-10"><input type="checkbox" aria-label={`Select ${item.originalFilename || item.publicId} for bulk action`} checked={checked} onClick={(event) => event.stopPropagation()} onChange={() => toggleItem(item)} className="h-5 w-5 accent-blue-600" /></span><span className="block aspect-square bg-slate-100"><img src={imageThumbnailUrl(item.secureUrl, 240)} alt={item.altText || ''} loading="lazy" decoding="async" width={item.width || 240} height={item.height || 240} className="h-full w-full object-cover" /></span><span className="block truncate px-2 py-1.5 text-xs font-semibold text-slate-800">{item.displayName || item.originalFilename || item.publicId}</span>{isAttached && <span className="absolute right-1 top-1 rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white">IN THIS POST</span>}</div>; })}</div>{attachmentFilter === 'attached' && <p className="mt-3 text-center text-xs text-slate-500">Drag images to change their order.</p>}{page < pages && <button type="button" disabled={loading} onClick={() => loadLibrary(search, page + 1, true)} className="mx-auto mt-5 block rounded border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">{loading ? 'Loading…' : 'Load more media'}</button>}</> : <p className="p-8 text-center text-slate-500">No media found. Upload an image to get started.</p>}
              </div>
              <aside className="overflow-y-auto border-t bg-slate-50 p-4 md:border-l md:border-t-0">
                {!selected && currentAttached && <p className="mb-2 text-xs font-semibold text-emerald-800">Current equipment image: {currentAttached.displayName || currentAttached.originalFilename || currentAttached.publicId}</p>}
                {activeSelected ? <div className="space-y-3 text-sm"><img src={imageThumbnailUrl(activeSelected.secureUrl, 600)} alt={activeAlt} loading="eager" decoding="async" className="aspect-video w-full rounded border bg-white object-contain" /><p className="text-slate-600">{activeSelected.width || '—'} × {activeSelected.height || '—'} px · {activeSelected.format?.toUpperCase() || 'IMAGE'} · {activeSelected.bytes ? `${(activeSelected.bytes / 1024).toFixed(0)} KB` : 'size unknown'}</p><label className="block font-semibold text-slate-800">Media name<input value={activeName} onChange={(event) => setDisplayName(event.target.value)} className="mt-1 w-full rounded border border-slate-300 bg-white p-2 font-normal text-slate-900" /></label><label className="block font-semibold text-slate-800">Alternative text<input value={activeAlt} onChange={(event) => setAltText(event.target.value)} className="mt-1 w-full rounded border border-slate-300 bg-white p-2 font-normal text-slate-900 placeholder:text-slate-400" /></label><label className="block font-semibold text-slate-800">File URL<input readOnly value={activeSelected.secureUrl} className="mt-1 w-full rounded border border-slate-300 bg-white p-2 font-normal text-slate-900" /></label><button type="button" disabled={savingAlt} onClick={saveAltText} className="w-full rounded border border-slate-300 bg-white py-2 font-semibold text-slate-800 disabled:opacity-50">{savingAlt ? 'Saving…' : 'Save media details'}</button></div> : <p className="py-8 text-center text-slate-500">Select a media item to preview details.</p>}
              </aside>
            </div>
          </div>
        )}
        <footer className="flex items-center justify-between gap-3 border-t bg-white px-5 py-4 sm:px-7"><span className="truncate text-sm text-slate-500">{multiple ? `${selectedMediaIds.length} media selected` : activeSelected ? activeSelected.displayName || activeSelected.originalFilename || activeSelected.publicId : 'No media selected'}</span><div className="flex gap-2"><button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700">Cancel</button><button type="button" disabled={multiple ? !selectedMediaIds.length : !activeSelected} onClick={() => { if (multiple) onSelect(items.filter((item) => selectedMediaIds.includes(item._id)).sort((left, right) => { const leftOrder = attachedOrder.indexOf(left._id); const rightOrder = attachedOrder.indexOf(right._id); return leftOrder < 0 && rightOrder < 0 ? 0 : leftOrder < 0 ? 1 : rightOrder < 0 ? -1 : leftOrder - rightOrder; })); else onSelect(activeSelected.secureUrl, activeSelected); onClose(); }} className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{multiple ? 'Insert selected images' : 'Insert / Select Media'}</button></div></footer>
      </div>
    </div>
  );
}

export default function MediaLibraryProvider({ children }) {
  const [request, setRequest] = useState(null);
  const openMediaLibrary = (onSelect, options = {}) => setRequest({ onSelect, ...options });
  const closeMediaLibrary = () => setRequest(null);
  const value = useMemo(() => ({ openMediaLibrary }), []);
  return <MediaLibraryContext.Provider value={value}>{children}{request && <MediaLibraryModal onSelect={request.onSelect} multiple={request.multiple} attachedUrls={request.attachedUrls} showAttachmentTabs={request.showAttachmentTabs} prioritizeAttached={request.prioritizeAttached} onClose={closeMediaLibrary} />}</MediaLibraryContext.Provider>;
}
