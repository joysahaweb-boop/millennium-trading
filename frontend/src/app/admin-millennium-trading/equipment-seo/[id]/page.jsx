'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ExternalLink, MessageSquare, Send, Sparkles, Trash2, X } from 'lucide-react';
import { getApiUrl } from '../../../../lib/apiUrl';

const API = getApiUrl();
const EMPTY_DRAFT = {
  focusKeyword: '',
  title: '',
  metaDescription: '',
  description: '',
  imageAlt: '',
  canonicalUrl: '',
  robotsIndex: 'index',
  schemaMarkup: '',
};

function validateSchemaJson(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return { status: 'empty', message: 'Optional JSON-LD structured data' };
  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object') {
      return { status: 'invalid', message: 'Schema must be a JSON object.' };
    }
    return { status: 'valid', message: 'Valid JSON-LD' };
  } catch {
    return { status: 'invalid', message: 'Invalid JSON syntax' };
  }
}

async function readApiResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API returned ${response.status} (${contentType || 'unknown content type'}), not JSON. Check that the backend is running and the API URL is correct.`);
  }
  return response.json();
}

function seoBadgeClass(score) {
  if (score === 'Good') return 'bg-emerald-100 text-emerald-800';
  if (score === 'Needs Improvement') return 'bg-amber-100 text-amber-900';
  return 'bg-red-100 text-red-800';
}

function countWords(text) {
  const trimmed = String(text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export default function PostAiSeoPage() {
  const params = useParams();
  const postId = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [equipment, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const chatEndRef = useRef(null);

  const getAuthHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` });

  const loadPost = useCallback(async () => {
    if (!postId) return;
    setError('');
    try {
      const response = await fetch(`${API}/equipments/${postId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || 'Could not load equipment.');
      setPost(data);
    } catch (loadError) {
      setError(loadError.message || 'Could not load equipment.');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    const timer = setTimeout(loadPost, 0);
    return () => clearTimeout(timer);
  }, [loadPost]);

  useEffect(() => {
    if (!chatOpen) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setChatOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chatOpen]);

  useEffect(() => {
    if (chatOpen) chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatOpen, chatSending]);

  const generate = async () => {
    if (!postId) return;
    setGenerating(true);
    setError('');
    setMessage(chatMessages.length
      ? 'Generating an SEO draft using your equipment facts and chat context…'
      : 'Generating a factual SEO draft with AI…');
    try {
      const response = await fetch(`${API}/equipments/${postId}/seo/generate`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatHistory: chatMessages }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || 'Could not generate an SEO draft.');
      setDraft({ ...EMPTY_DRAFT, ...data });
      setChatOpen(false);
      setMessage(chatMessages.length
        ? 'Draft ready using your chat context. Compare it with the current SEO, edit if needed, then approve to save.'
        : 'Draft ready. Compare it with the current SEO on the left, edit if needed, then approve to save.');
    } catch (generateError) {
      setError(generateError.message || 'Could not generate an SEO draft.');
      setMessage('');
    } finally {
      setGenerating(false);
    }
  };

  const sendChatMessage = async () => {
    const trimmed = chatInput.trim();
    if (!postId || !trimmed || chatSending) return;
    const historyBeforeSend = chatMessages;
    setChatMessages((current) => [...current, { role: 'user', text: trimmed }]);
    setChatInput('');
    setChatSending(true);
    setChatError('');
    try {
      const response = await fetch(`${API}/equipments/${postId}/seo/chat`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, history: historyBeforeSend }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || 'Could not send message.');
      setChatMessages((current) => [...current, { role: 'assistant', text: data.reply }]);
    } catch (sendError) {
      setChatError(sendError.message || 'Could not send message.');
    } finally {
      setChatSending(false);
    }
  };

  const handleChatKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendChatMessage();
    }
  };

  const approve = async () => {
    if (!postId || !draft) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`${API}/equipments/${postId}/seo/approve`, {
        method: 'PUT',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || 'Could not save approved SEO.');
      if (data.equipment) {
        setPost((current) => (current ? { ...current, ...data.equipment } : current));
      } else {
        await loadPost();
      }
      setDraft(null);
      setMessage('Approved SEO saved successfully.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save approved SEO.');
    } finally {
      setSaving(false);
    }
  };

  const updateDraft = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const schemaCheck = draft ? validateSchemaJson(draft.schemaMarkup) : null;

  return (
    <div className="max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin-millennium-trading/equipment-seo"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to AI SEO list
        </Link>
        {equipment && (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/admin-millennium-trading/equipments/${equipment._id}`}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Edit full equipment
            </Link>
            {equipment.status === 'Published' && (
              <a
                href={`/equipment/${equipment.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                View live page
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="wp-card">
          <p role="status" className="text-slate-600">Loading equipment…</p>
        </div>
      ) : !equipment ? (
        <div className="wp-card">
          <p role="alert" className="text-red-800">{error || 'Equipment not found.'}</p>
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-start">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className={`rounded px-2.5 py-1 text-xs font-semibold ${equipment.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {equipment.status}
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${seoBadgeClass(equipment.seoScore)}`}>
                  SEO: {equipment.seoScore || 'Poor'}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{equipment.title}</h1>
              <p className="mt-1 text-sm text-slate-500">/{equipment.slug}</p>
            </div>
            <button
              type="button"
              disabled={generating || saving}
              onClick={generate}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              {generating ? 'Generating draft…' : draft ? 'Regenerate draft' : 'Generate draft'}
            </button>
          </div>

          {chatMessages.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
              <span>
                <strong>Chat context active:</strong> Generating a draft will include your conversation ({chatMessages.length} message{chatMessages.length === 1 ? '' : 's'}).
              </span>
              <button type="button" onClick={() => setChatOpen(true)} className="font-semibold underline hover:text-sky-950">
                Open chat
              </button>
            </div>
          )}

          {error && <p role="alert" className="mb-4 rounded-lg bg-red-100 p-4 text-red-900">{error}</p>}
          {message && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-4 text-emerald-900">{message}</p>}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="wp-card mb-0" aria-labelledby="current-seo-title">
              <h2 id="current-seo-title" className="mb-4 text-xl font-bold text-slate-900">Current SEO</h2>
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Focus keyword</p>
                  <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-800">{equipment.focusKeyword || <span className="text-slate-400">Not set</span>}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Meta title <span className="font-normal text-slate-500">({(equipment.metaTitle || '').length}/60)</span></p>
                  <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-800">{equipment.metaTitle || <span className="text-slate-400">Not set</span>}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Meta description <span className="font-normal text-slate-500">({(equipment.metaDescription || '').length}/160)</span></p>
                  <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-800">{equipment.metaDescription || <span className="text-slate-400">Not set</span>}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Equipment description / excerpt <span className="font-normal text-slate-500">({countWords(equipment.excerpt)} words)</span></p>
                  <p className="mt-1 whitespace-pre-line rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-800">{equipment.excerpt || <span className="text-slate-400">Not set</span>}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Image alt text</p>
                  <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-800">{equipment.imageAlt || <span className="text-slate-400">Not set</span>}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Canonical URL</p>
                  <p className="mt-1 break-all rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">{equipment.canonicalUrl || <span className="text-slate-400">Default (/equipment/{equipment.slug})</span>}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Search engine indexing</p>
                  <p className="mt-1">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${equipment.robotsIndex === 'noindex' ? 'bg-slate-200 text-slate-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {equipment.robotsIndex === 'noindex' ? 'noindex, follow (Hidden from Google)' : 'index, follow (Indexed by Google)'}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">Schema (JSON-LD)</p>
                  {equipment.schemaMarkup ? (
                    <pre className="mt-1 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800">{equipment.schemaMarkup}</pre>
                  ) : (
                    <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-400">Not set</p>
                  )}
                </div>
                {Array.isArray(equipment.seoSuggestions) && equipment.seoSuggestions.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p className="mb-2 text-sm font-bold text-amber-900">Current SEO suggestions</p>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-amber-900">
                      {equipment.seoSuggestions.map((suggestion) => (
                        <li key={suggestion}>{suggestion}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>

            <section className="wp-card mb-0" aria-labelledby="ai-draft-title">
              <h2 id="ai-draft-title" className="mb-4 text-xl font-bold text-slate-900">AI SEO Draft</h2>
              {!draft ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <p className="mb-4 text-slate-600">Click <strong>Generate draft</strong> to create factual SEO suggestions based only on this listing&apos;s existing content. Nothing is saved until you approve it.</p>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={generate}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {generating ? 'Generating draft…' : 'Generate draft'}
                  </button>
                </div>
              ) : (
                <div>
                  <p className="mb-4 text-sm text-slate-600">Check every field against the real listing details before saving.</p>
                  <label className="mb-4 block font-semibold text-slate-800">
                    Focus keyword
                    <input
                      maxLength={120}
                      value={draft.focusKeyword}
                      onChange={(event) => updateDraft('focusKeyword', event.target.value)}
                      placeholder="e.g. used Heidelberg offset press"
                      className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal text-slate-900"
                    />
                  </label>
                  <label className="mb-4 block font-semibold text-slate-800">
                    Meta title <span className="text-sm font-normal text-slate-500">({draft.title.length}/60)</span>
                    <input
                      maxLength={60}
                      value={draft.title}
                      onChange={(event) => updateDraft('title', event.target.value)}
                      className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal text-slate-900"
                    />
                  </label>
                  <label className="mb-4 block font-semibold text-slate-800">
                    Meta description <span className="text-sm font-normal text-slate-500">({draft.metaDescription.length}/160)</span>
                    <textarea
                      maxLength={160}
                      rows={3}
                      value={draft.metaDescription}
                      onChange={(event) => updateDraft('metaDescription', event.target.value)}
                      className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal text-slate-900"
                    />
                  </label>
                  <label className="mb-4 block font-semibold text-slate-800">
                    Equipment description / excerpt <span className="text-sm font-normal text-slate-500">({countWords(draft.description)} words)</span>
                    <textarea
                      rows={7}
                      value={draft.description}
                      onChange={(event) => updateDraft('description', event.target.value)}
                      className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal text-slate-900"
                    />
                  </label>
                  <label className="mb-4 block font-semibold text-slate-800">
                    Image alt text
                    <input
                      value={draft.imageAlt}
                      onChange={(event) => updateDraft('imageAlt', event.target.value)}
                      className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal text-slate-900"
                    />
                  </label>
                  <label className="mb-4 block font-semibold text-slate-800">
                    Canonical URL
                    <input
                      type="text"
                      value={draft.canonicalUrl}
                      onChange={(event) => updateDraft('canonicalUrl', event.target.value)}
                      placeholder={`https://www.millennium-trading.com/equipment/${equipment.slug}`}
                      className="mt-2 block w-full rounded-lg border border-slate-300 p-3 text-sm font-normal text-slate-900"
                    />
                  </label>
                  <label className="mb-4 block font-semibold text-slate-800">
                    Index / Noindex
                    <select
                      value={draft.robotsIndex}
                      onChange={(event) => updateDraft('robotsIndex', event.target.value)}
                      className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3 font-normal text-slate-900"
                    >
                      <option value="index">index, follow — Allow Google to index this page</option>
                      <option value="noindex">noindex, follow — Hide this page from Google search</option>
                    </select>
                  </label>
                  <label className="mb-6 block font-semibold text-slate-800">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span>Schema (JSON-LD structured data)</span>
                      {schemaCheck && (
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          schemaCheck.status === 'valid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : schemaCheck.status === 'invalid'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}>
                          {schemaCheck.message}
                        </span>
                      )}
                    </span>
                    <textarea
                      rows={8}
                      spellCheck={false}
                      value={draft.schemaMarkup}
                      onChange={(event) => updateDraft('schemaMarkup', event.target.value)}
                      placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "Product",\n  "name": "..."\n}'}
                      className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-mono text-xs font-normal text-slate-900"
                    />
                  </label>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={saving || generating || schemaCheck?.status === 'invalid'}
                      onClick={approve}
                      className="rounded-lg bg-emerald-700 px-5 py-3 font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                    >
                      {saving ? 'Saving…' : 'Approve and save'}
                    </button>
                    <button
                      type="button"
                      disabled={saving || generating}
                      onClick={() => setDraft(null)}
                      className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      Discard draft
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Floating bottom-right AI chat widget */}
          <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
            {chatOpen && (
              <div
                role="dialog"
                aria-labelledby="ai-seo-chat-title"
                className="mb-3 flex h-[460px] max-h-[calc(100vh-7rem)] w-[350px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3 bg-slate-900 px-4 py-3.5 text-white">
                  <div className="min-w-0">
                    <h2 id="ai-seo-chat-title" className="text-sm font-bold leading-tight">AI SEO Assistant</h2>
                    <p className="mt-0.5 truncate text-xs text-slate-300">{equipment.title}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {chatMessages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => { setChatMessages([]); setChatError(''); }}
                        aria-label="Clear chat"
                        title="Clear chat"
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setChatOpen(false)}
                      aria-label="Close chat"
                      className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 overflow-y-auto bg-slate-50 p-4">
                  {chatMessages.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
                      <p className="font-bold text-slate-900">Hi! How can I help with this listing&apos;s SEO?</p>
                      <p className="mt-1.5 text-xs text-slate-600">Share verified specs, target keywords, canonical/indexing notes, or tone instructions:</p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600">
                        <li>&ldquo;Focus keyword: Heidelberg spare parts&rdquo;</li>
                        <li>&ldquo;Year 2012, ready for export shipping&rdquo;</li>
                        <li>&ldquo;Set this page to noindex&rdquo;</li>
                      </ul>
                    </div>
                  ) : (
                    chatMessages.map((entry, index) => (
                      <div key={`${entry.role}-${index}`} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                          entry.role === 'user'
                            ? 'bg-emerald-700 text-white'
                            : 'border border-slate-200 bg-white text-slate-800'
                        }`}>
                          {entry.text}
                        </div>
                      </div>
                    ))
                  )}
                  {chatSending && (
                    <div className="flex justify-start">
                      <div role="status" className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                        AI is thinking…
                      </div>
                    </div>
                  )}
                  {chatError && (
                    <p role="alert" className="rounded-lg bg-red-100 p-2.5 text-xs text-red-900">{chatError}</p>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="border-t border-slate-200 bg-white p-3">
                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      value={chatInput}
                      onChange={(event) => setChatInput(event.target.value)}
                      onKeyDown={handleChatKeyDown}
                      placeholder="Add context or keywords… (Enter to send)"
                      aria-label="Message AI SEO assistant"
                      className="flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={chatSending || !chatInput.trim()}
                      onClick={sendChatMessage}
                      aria-label="Send message"
                      className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 px-3 text-white transition hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={generating || saving || chatSending}
                    onClick={generate}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {generating ? 'Generating…' : 'Generate draft from chat'}
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setChatOpen((open) => !open)}
              aria-label={chatOpen ? 'Close AI SEO chat' : 'Open AI SEO chat'}
              aria-expanded={chatOpen}
              className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg transition hover:scale-105 hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
            >
              {chatOpen ? (
                <X className="h-6 w-6" aria-hidden="true" />
              ) : (
                <MessageSquare className="h-6 w-6" aria-hidden="true" />
              )}
              {!chatOpen && chatMessages.length > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-slate-900 px-1 text-[11px] font-bold text-white">
                  {chatMessages.length}
                </span>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}