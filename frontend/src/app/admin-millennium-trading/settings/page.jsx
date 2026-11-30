'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const initial = { phone: '', email: '', stockListUrl: '', logoUrl: '', faviconUrl: '', whatsappUrl: '', messengerUrl: '', viberUrl: '', copyrightText: '' };
const backendOrigin = API.replace(/\/api\/?$/, '');

export default function SiteSettingsPage() {
  const [settings, setSettings] = useState(initial);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${API}/settings`).then((response) => response.json()).then((data) => setSettings({ ...initial, ...data })).catch(() => setError('Could not load settings.'));
  }, []);

  const change = (field, value) => setSettings((current) => ({ ...current, [field]: value }));
  const uploadImage = async (field, file) => {
    if (!file) return;
    setError(''); setMessage('Uploading image…');
    const form = new FormData(); form.append('image', file); if (field === 'faviconUrl') form.append('imageType', 'favicon');
    try {
      const response = await fetch(`${API}/settings/upload`, { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` }, body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Image upload failed.');
      change(field, data.url); setMessage('Image uploaded. Save settings to publish it.');
    } catch (uploadError) { setError(uploadError.message); setMessage(''); }
  };
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` }, body: JSON.stringify(settings) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not save settings.');
      setSettings({ ...initial, ...data }); setMessage('Website settings saved successfully.');
    } catch (saveError) { setError(saveError.message); }
    finally { setSaving(false); }
  };
  const input = (label, field, placeholder = '') => <label className="block font-semibold mb-4">{label}<input value={settings[field]} onChange={(event) => change(field, event.target.value)} placeholder={placeholder} className="block w-full border border-slate-300 rounded-lg p-3 mt-2 font-normal"/></label>;
  const imageField = (label, field, accept) => <div className="mb-6"><label className="block font-semibold mb-2">{label}</label><input type="file" accept={accept} onChange={(event) => uploadImage(field, event.target.files?.[0])} className="block w-full border border-slate-300 rounded-lg p-3"/>{settings[field] && <div className="mt-3 flex items-center gap-4"><img src={settings[field].startsWith('http') ? settings[field] : `${backendOrigin}${settings[field]}`} alt={`${label} preview`} className={field === 'faviconUrl' ? 'w-12 h-12 object-contain' : 'w-48 h-24 object-contain bg-slate-900 rounded p-2'}/><button type="button" onClick={() => change(field, '')} className="text-red-700 underline">Remove image</button></div>}</div>;

  return <><h1 className="text-3xl font-bold mb-2">Website Header &amp; Footer</h1><p className="text-slate-600 mb-6">Update contact information, social links, logo and favicon shown on your public website.</p>{error && <p role="alert" className="bg-red-100 text-red-900 p-4 rounded mb-4">{error}</p>}{message && <p role="status" className="bg-emerald-100 text-emerald-900 p-4 rounded mb-4">{message}</p>}<form onSubmit={save} className="max-w-4xl"><section className="wp-card"><h2 className="text-xl font-bold mb-4">Branding</h2>{imageField('Website logo', 'logoUrl', 'image/png,image/jpeg,image/webp,image/svg+xml')}{imageField('Favicon / site icon', 'faviconUrl', 'image/png,image/jpeg,image/webp,image/x-icon,image/vnd.microsoft.icon')}</section><section className="wp-card"><h2 className="text-xl font-bold mb-4">Header Contact Details</h2>{input('Phone number', 'phone', '+1 (248) 626-7261')}{input('Email address', 'email', 'info@example.com')}{input('Stock list button URL', 'stockListUrl', 'https://…')}</section><section className="wp-card"><h2 className="text-xl font-bold mb-2">Social &amp; Messaging Links</h2><p className="text-slate-600 mb-4">Paste each service’s full link, such as wa.me, m.me or viber://chat?number=…</p>{input('WhatsApp link', 'whatsappUrl', 'https://wa.me/…')}{input('Messenger link', 'messengerUrl', 'https://m.me/…')}{input('Viber link', 'viberUrl', 'viber://chat?number=…')}</section><section className="wp-card">{input('Footer copyright text', 'copyrightText', 'millenniumtrading 2011 All Rights Reserved')}<button disabled={saving} className="bg-slate-900 text-white rounded-lg px-6 py-3 font-bold disabled:opacity-60">{saving ? 'Saving…' : 'Save website settings'}</button></section></form></>;
}