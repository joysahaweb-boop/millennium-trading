'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const backendOrigin = API.replace(/\/api\/?$/, '');

const EMPTY = { aboutYoutubeUrl: '', aboutPaymentLogoUrl: '', aboutLogoSlides: [] };

export default function AboutSettingsPage() {
  const [values, setValues] = useState(EMPTY);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}`,
  });

  useEffect(() => {
    fetch(`${API}/settings`)
      .then((response) => response.json())
      .then((data) => setValues({ ...EMPTY, ...data, aboutLogoSlides: data.aboutLogoSlides || [] }))
      .catch(() => setError('Could not load about page settings.'));
  }, []);

  const upload = async (file, field) => {
    if (!file) return;
    setBusy(true); setError(''); setMessage('Uploading image…');
    const form = new FormData();
    form.append('image', file);
    try {
      const response = await fetch(`${API}/settings/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
        body: form,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Upload failed.');
      setValues((current) => ({ ...current, [field]: data.url }));
      setMessage('Image uploaded. Save changes to publish it.');
    } catch (uploadError) { setError(uploadError.message); setMessage(''); }
    finally { setBusy(false); }
  };

  const addSlide = async (file) => {
    if (!file) return;
    setBusy(true); setError(''); setMessage('Uploading logo…');
    const form = new FormData();
    form.append('image', file);
    try {
      const response = await fetch(`${API}/settings/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
        body: form,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Upload failed.');
      setValues((current) => ({
        ...current,
        aboutLogoSlides: [...current.aboutLogoSlides, { url: data.url, alt: '' }].slice(0, 20),
      }));
      setMessage('Logo added. Save changes to publish it.');
    } catch (slideError) { setError(slideError.message); setMessage(''); }
    finally { setBusy(false); }
  };

  const updateSlide = (index, key, value) =>
    setValues((current) => ({
      ...current,
      aboutLogoSlides: current.aboutLogoSlides.map((slide, i) => (i === index ? { ...slide, [key]: value } : slide)),
    }));

  const removeSlide = (index) =>
    setValues((current) => ({ ...current, aboutLogoSlides: current.aboutLogoSlides.filter((_, i) => i !== index) }));

  const save = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/settings`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(values) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save settings.');
      setValues({ ...EMPTY, ...data, aboutLogoSlides: data.aboutLogoSlides || [] });
      setMessage('About page settings saved successfully.');
    } catch (saveError) { setError(saveError.message); }
    finally { setBusy(false); }
  };

  const preview = (url) => (url ? (url.startsWith('http') ? url : `${backendOrigin}${url}`) : '');

  return (
    <>
      <h1 className="text-3xl font-bold mb-2">About Page Settings</h1>
      <p className="text-slate-600 mb-6">Control the YouTube video, payment methods strip, and partner logo carousel on the About page.</p>
      {error && <p role="alert" className="bg-red-100 text-red-900 p-4 rounded mb-4">{error}</p>}
      {message && <p role="status" className="bg-emerald-100 text-emerald-900 p-4 rounded mb-4">{message}</p>}

      <form onSubmit={save} className="max-w-4xl">
        <section className="wp-card">
          <h2 className="text-xl font-bold mb-4">YouTube Video</h2>
          <label className="block font-semibold mb-2">
            YouTube Video URL
            <input
              value={values.aboutYoutubeUrl}
              onChange={(event) => setValues((current) => ({ ...current, aboutYoutubeUrl: event.target.value }))}
              placeholder="https://www.youtube.com/watch?v=…"
              className="block w-full border border-slate-300 rounded-lg p-3 mt-2 font-normal"
            />
          </label>
          <p className="text-sm text-slate-500">Paste standard YouTube video link; the responsive embed player is generated automatically.</p>
        </section>

        <section className="wp-card">
          <h2 className="text-xl font-bold mb-4">Payment Methods Strip Image</h2>
          <p className="text-sm text-slate-500 mb-3">Upload an image showing accepted payment logos (Visa, Mastercard, Wire transfer, etc.).</p>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(event) => upload(event.target.files?.[0], 'aboutPaymentLogoUrl')}
            className="block w-full border border-slate-300 rounded-lg p-3"
          />
          {values.aboutPaymentLogoUrl && (
            <div className="mt-4 flex items-center gap-4 rounded-lg bg-slate-900 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview(values.aboutPaymentLogoUrl)} alt="Payment logos preview" className="h-14 w-auto object-contain" />
              <button type="button" onClick={() => setValues((current) => ({ ...current, aboutPaymentLogoUrl: '' }))} className="text-red-400 underline hover:text-red-300">
                Remove
              </button>
            </div>
          )}
        </section>

        <section className="wp-card">
          <h2 className="text-xl font-bold mb-2">Partner &amp; Brand Logo Slider</h2>
          <p className="text-sm text-slate-500 mb-4">Upload partner manufacturer logos (Heidelberg, Komori, KBA, etc.) shown in the continuous slider.</p>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(event) => addSlide(event.target.files?.[0])}
            className="block w-full border border-slate-300 rounded-lg p-3"
          />
          <div className="mt-5 space-y-3">
            {values.aboutLogoSlides.map((slide, index) => (
              <div key={`${slide.url}-${index}`} className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview(slide.url)} alt={slide.alt || `Logo ${index + 1}`} className="h-12 w-28 object-contain bg-white rounded p-1 border" />
                <input
                  value={slide.alt}
                  onChange={(event) => updateSlide(index, 'alt', event.target.value)}
                  placeholder="Brand / Partner name (e.g. Heidelberg)"
                  className="flex-1 border border-slate-300 rounded-lg p-2.5 text-base"
                />
                <button type="button" onClick={() => removeSlide(index)} className="text-red-700 underline font-medium">
                  Remove
                </button>
              </div>
            ))}
            {values.aboutLogoSlides.length === 0 && <p className="text-slate-400 italic">No brand logos added yet.</p>}
          </div>
        </section>

        <section className="wp-card">
          <button disabled={busy} className="bg-slate-900 text-white rounded-lg px-8 py-3.5 font-bold hover:bg-slate-800 transition disabled:opacity-60 text-base">
            {busy ? 'Saving Changes…' : 'Save About Page Settings'}
          </button>
        </section>
      </form>
    </>
  );
}