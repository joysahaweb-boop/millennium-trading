'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { getApiUrl } from '../../../lib/apiUrl';
import { optimizeCloudinaryUrl } from '../../../lib/cloudinaryUrl';

const API = getApiUrl();

function imageThumbnailUrl(url, width = 320) {
  const optimized = optimizeCloudinaryUrl(url, width);
  if (optimized === url && typeof url === 'string' && url.includes('/image/upload/')) {
    return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  return optimized;
}

function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (!value) return '—';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminMediaPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 });
  const [showDropzone, setShowDropzone] = useState(false);
  const [draggingOver, setDraggingOver] = useState(false);

  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [attachmentFilter, setAttachmentFilter] = useState('all');
  const [sort, setSort] = useState('date-desc');

  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const [activeItem, setActiveItem] = useState(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editAltText, setEditAltText] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const fileInputRef = useRef(null);

  const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('millennium_admin_token') : '');

  const loadMedia = useCallback(async ({ requestedPage = 1, append = false, sync = false } = {}) => {
    if (sync) setSyncing(true);
    else if (append) setLoadingMore(true);
    else setLoading(true);
    setError('');
    try {
      const [sortBy, direction] = sort.split('-');
      const params = new URLSearchParams({
        limit: '48',
        page: String(requestedPage),
        sort: sortBy,
        direction,
      });
      if (search.trim()) params.set('search', search.trim());
      if (attachmentFilter !== 'all') params.set('attachment', attachmentFilter);
      if (sync) params.set('sync', 'true');

      const response = await fetch(`${API}/media?${params}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not load media library.');

      const nextItems = Array.isArray(data) ? data : (data.items || []);
      setItems((current) => (append ? [...current, ...nextItems] : nextItems));
      setTotal(Number(data.total ?? nextItems.length));
      setPage(Number(data.page || requestedPage));
      setPages(Number(data.pages || 1));
      if (sync) setMessage('Synced media library with Cloudinary.');
    } catch (loadError) {
      setError(loadError.message || 'Could not load media library.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setSyncing(false);
    }
  }, [attachmentFilter, search, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadMedia({ requestedPage: 1, append: false });
    }, 150);
    return () => clearTimeout(timer);
  }, [loadMedia]);

  const openDetails = (item) => {
    setActiveItem(item);
    setEditDisplayName(item.displayName || item.originalFilename || '');
    setEditAltText(item.altText || '');
  };

  const toggleBulkItem = (id) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const handleItemClick = (item) => {
    if (bulkMode) {
      toggleBulkItem(item._id);
      return;
    }
    openDetails(item);
  };

  const uploadFiles = async (files) => {
    const fileList = Array.from(files || []);
    if (!fileList.length) return;
    setUploading(true);
    setError('');
    setMessage('');
    setUploadProgress({ done: 0, total: fileList.length });

    const failed = [];
    let uploadedCount = 0;
    let firstUploaded = null;

    for (const file of fileList) {
      try {
        if (file.size > 15 * 1024 * 1024) {
          throw new Error('File exceeds the 15 MB server limit.');
        }
        if (!/^image\/(jpeg|png|webp|gif|x-icon|vnd\.microsoft\.icon|svg\+xml)$/i.test(file.type)) {
          throw new Error('Unsupported image type. Use JPG, PNG, WebP, GIF, ICO, or SVG.');
        }
        const form = new FormData();
        form.append('file', file);
        const response = await fetch(`${API}/media/upload`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${getToken()}` },
          body: form,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || `Upload failed (HTTP ${response.status}).`);
        setItems((current) => [data, ...current.filter((entry) => entry._id !== data._id)]);
        setTotal((current) => current + 1);
        uploadedCount += 1;
        if (!firstUploaded) firstUploaded = data;
      } catch (uploadError) {
        failed.push(`${file.name}: ${uploadError.message}`);
      } finally {
        setUploadProgress((current) => ({ ...current, done: current.done + 1 }));
      }
    }

    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (firstUploaded) openDetails(firstUploaded);
    if (failed.length) {
      setError(failed.join(' · '));
    }
    if (uploadedCount > 0) {
      setMessage(`Uploaded ${uploadedCount} media ${uploadedCount === 1 ? 'file' : 'files'}.`);
      setShowDropzone(false);
    }
  };

  const saveDetails = async (event) => {
    event.preventDefault();
    if (!activeItem) return;
    setSavingDetails(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${API}/media/${activeItem._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          displayName: editDisplayName,
          altText: editAltText,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not save media details.');
      const updated = { ...activeItem, ...data };
      setActiveItem(updated);
      setItems((current) => current.map((entry) => (entry._id === updated._id ? updated : entry)));
      setMessage('Media details updated.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save media details.');
    } finally {
      setSavingDetails(false);
    }
  };

  const deleteSingle = async (item) => {
    if (!item) return;
    const label = item.displayName || item.originalFilename || 'this media item';
    if (!window.confirm(`Permanently delete “${label}”? This removes it from Cloudinary and cannot be undone.`)) {
      return;
    }
    setDeletingId(item._id);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${API}/media/${item._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not delete media item.');
      setItems((current) => current.filter((entry) => entry._id !== item._id));
      setTotal((current) => Math.max(0, current - 1));
      setSelectedIds((current) => current.filter((id) => id !== item._id));
      if (activeItem?._id === item._id) setActiveItem(null);
      setMessage('Media item permanently deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete media item.');
    } finally {
      setDeletingId('');
    }
  };

  const deleteSelected = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Permanently delete ${selectedIds.length} selected media item(s)? This cannot be undone.`)) {
      return;
    }
    setBulkDeleting(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`${API}/media/bulk-delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not delete selected media.');
      const deletedIds = new Set(
        (data.results || []).filter((entry) => entry.ok).map((entry) => String(entry.id)),
      );
      setItems((current) => current.filter((entry) => !deletedIds.has(String(entry._id))));
      setTotal((current) => Math.max(0, current - deletedIds.size));
      if (activeItem && deletedIds.has(String(activeItem._id))) setActiveItem(null);
      setSelectedIds([]);
      setBulkMode(false);
      if (data.failed) {
        setError(`${data.deleted || 0} deleted, ${data.failed} failed to delete.`);
      } else {
        setMessage(`${data.deleted || deletedIds.size} media item(s) permanently deleted.`);
      }
    } catch (bulkError) {
      setError(bulkError.message || 'Could not delete selected media.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const copyUrl = async (item) => {
    if (!item?.secureUrl) return;
    try {
      await navigator.clipboard.writeText(item.secureUrl);
      setCopiedId(item._id);
      setTimeout(() => setCopiedId((current) => (current === item._id ? '' : current)), 1800);
    } catch {
      setError('Could not copy URL to clipboard.');
    }
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Media Library</h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload, edit alternative text, copy URLs, and manage images across your site.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowDropzone((current) => !current)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            Add New Media File
          </button>
          <button
            type="button"
            disabled={syncing || loading}
            onClick={() => loadMedia({ requestedPage: 1, append: false, sync: true })}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {syncing ? 'Syncing…' : 'Sync Cloudinary'}
          </button>
        </div>
      </div>

      {showDropzone && (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDraggingOver(true);
          }}
          onDragLeave={() => setDraggingOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDraggingOver(false);
            uploadFiles(event.dataTransfer.files);
          }}
          className={`mb-6 rounded-xl border-2 border-dashed p-8 text-center transition ${
            draggingOver
              ? 'border-emerald-600 bg-emerald-50'
              : 'border-slate-300 bg-white'
          }`}
        >
          <UploadCloud className="mx-auto mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
          <p className="text-base font-semibold text-slate-800">
            Drop images here to upload
          </p>
          <p className="mt-1 text-sm text-slate-500">
            JPG, PNG, WebP, GIF, ICO, or SVG · Maximum file size 15 MB
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon,image/svg+xml"
            onChange={(event) => uploadFiles(event.target.files)}
            className="hidden"
          />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {uploading
                ? `Uploading (${uploadProgress.done}/${uploadProgress.total})…`
                : 'Select Files'}
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => setShowDropzone(false)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-100 p-4 text-sm text-red-900">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-lg bg-emerald-100 p-4 text-sm text-emerald-900">{message}</p>}

      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-slate-300 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`rounded-md p-2 ${viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`rounded-md p-2 ${viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <select
            aria-label="Filter by attachment"
            value={attachmentFilter}
            onChange={(event) => setAttachmentFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="all">All media items</option>
            <option value="attached">Attached to equipments</option>
            <option value="unattached">Unattached</option>
          </select>

          <select
            aria-label="Sort media"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="name-asc">Name A to Z</option>
            <option value="name-desc">Name Z to A</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setBulkMode((current) => !current);
              setSelectedIds([]);
            }}
            className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
              bulkMode
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {bulkMode ? 'Cancel Bulk Select' : 'Bulk select'}
          </button>

          {bulkMode && items.length > 0 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === items.length ? [] : items.map((item) => item._id),
                  )
                }
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {selectedIds.length === items.length ? 'Clear selection' : 'Select all'}
              </button>
              <button
                type="button"
                disabled={!selectedIds.length || bulkDeleting}
                onClick={deleteSelected}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {bulkDeleting ? 'Deleting…' : `Delete permanently (${selectedIds.length})`}
              </button>
            </>
          )}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            aria-label="Search media"
            placeholder="Search media…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900"
          />
        </div>
      </div>

      <div className={`grid gap-6 ${activeItem && !bulkMode ? 'lg:grid-cols-3' : 'grid-cols-1'}`}>
        <div className={activeItem && !bulkMode ? 'lg:col-span-2' : ''}>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            {loading ? (
              <p role="status" className="py-12 text-center text-slate-500">Loading media library…</p>
            ) : !items.length ? (
              <div className="py-12 text-center text-slate-500">
                <p className="font-medium">No media items found.</p>
                <p className="mt-1 text-sm">Upload an image or adjust your search/filter.</p>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {items.map((item) => {
                  const isPicked = bulkMode
                    ? selectedIds.includes(item._id)
                    : activeItem?._id === item._id;
                  const label = item.displayName || item.originalFilename || 'Media item';
                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className={`group relative aspect-square overflow-hidden rounded-lg border bg-slate-100 text-left transition ${
                        isPicked
                          ? 'border-emerald-600 ring-2 ring-emerald-600'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={imageThumbnailUrl(item.secureUrl, 320)}
                        alt={item.altText || label}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      {isPicked && (
                        <span className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                      <span className="absolute inset-x-0 bottom-0 truncate bg-slate-900/75 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                      {bulkMode && <th className="p-3 w-10" />}
                      <th className="p-3">File</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Size</th>
                      <th className="p-3">Dimensions</th>
                      <th className="p-3">Date</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {items.map((item) => {
                      const label = item.displayName || item.originalFilename || 'Media item';
                      const checked = selectedIds.includes(item._id);
                      return (
                        <tr
                          key={item._id}
                          onClick={() => handleItemClick(item)}
                          className={`cursor-pointer hover:bg-slate-50 ${activeItem?._id === item._id && !bulkMode ? 'bg-emerald-50/60' : ''}`}
                        >
                          {bulkMode && (
                            <td className="p-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleBulkItem(item._id)}
                                onClick={(event) => event.stopPropagation()}
                                aria-label={`Select ${label}`}
                              />
                            </td>
                          )}
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={imageThumbnailUrl(item.secureUrl, 120)}
                                alt={item.altText || label}
                                className="h-12 w-12 shrink-0 rounded border border-slate-200 bg-slate-100 object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900">{label}</p>
                                <p className="truncate text-xs text-slate-500">{item.originalFilename}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.attached ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                              {item.attached ? 'Attached' : 'Unattached'}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600">{formatBytes(item.bytes)}</td>
                          <td className="p-3 text-slate-600">
                            {item.width && item.height ? `${item.width} × ${item.height}` : '—'}
                          </td>
                          <td className="p-3 text-slate-600">
                            {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}
                          </td>
                          <td className="p-3 text-right" onClick={(event) => event.stopPropagation()}>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => copyUrl(item)}
                                className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                {copiedId === item._id ? 'Copied' : 'Copy URL'}
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === item._id}
                                onClick={() => deleteSingle(item)}
                                className="rounded bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && items.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm text-slate-600">
                <span>Showing {items.length} of {total} media items</span>
                {page < pages && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => loadMedia({ requestedPage: page + 1, append: true })}
                    className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {loadingMore ? 'Loading…' : 'Load more'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {activeItem && !bulkMode && (
          <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Attachment details">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Attachment Details</h2>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close attachment details"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mb-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              <img
                src={imageThumbnailUrl(activeItem.secureUrl, 600)}
                alt={activeItem.altText || activeItem.displayName || activeItem.originalFilename}
                className="max-h-60 w-full object-contain"
              />
            </div>

            <dl className="mb-4 space-y-1 text-xs text-slate-600">
              <div><dt className="inline font-semibold text-slate-800">File name: </dt><dd className="inline break-all">{activeItem.originalFilename}</dd></div>
              <div><dt className="inline font-semibold text-slate-800">File type: </dt><dd className="inline uppercase">{activeItem.format || 'image'}</dd></div>
              <div><dt className="inline font-semibold text-slate-800">File size: </dt><dd className="inline">{formatBytes(activeItem.bytes)}</dd></div>
              <div><dt className="inline font-semibold text-slate-800">Dimensions: </dt><dd className="inline">{activeItem.width && activeItem.height ? `${activeItem.width} by ${activeItem.height} pixels` : '—'}</dd></div>
              <div><dt className="inline font-semibold text-slate-800">Status: </dt><dd className="inline">{activeItem.attached ? 'Attached to equipment' : 'Unattached'}</dd></div>
            </dl>

            <div className="mb-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">File URL</label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={activeItem.secureUrl || ''}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => copyUrl(activeItem)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {copiedId === activeItem._id ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === activeItem._id ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <form onSubmit={saveDetails} className="space-y-3 border-t border-slate-200 pt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Title / Display name
                <input
                  value={editDisplayName}
                  onChange={(event) => setEditDisplayName(event.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Alternative Text (Alt)
                <textarea
                  rows={3}
                  value={editAltText}
                  onChange={(event) => setEditAltText(event.target.value)}
                  placeholder="Describe the purpose of the image for SEO and accessibility"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-900"
                />
              </label>
              <button
                type="submit"
                disabled={savingDetails}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {savingDetails ? 'Saving…' : 'Save details'}
              </button>
            </form>

            <div className="mt-4 border-t border-slate-200 pt-3">
              <button
                type="button"
                disabled={deletingId === activeItem._id}
                onClick={() => deleteSingle(activeItem)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {deletingId === activeItem._id ? 'Deleting…' : 'Delete permanently'}
              </button>
            </div>
          </aside>
        )}
      </div>
    </>
  );
}