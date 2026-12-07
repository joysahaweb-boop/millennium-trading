'use client';

import { getApiUrl } from '../../../lib/apiUrl';

import { useEffect, useState } from 'react';

const API = getApiUrl();

const EMPTY = {
  smtpHost: '',
  smtpPort: 587,
  smtpEncryption: 'tls',
  smtpUsername: '',
  smtpPassword: '',
  smtpFromEmail: '',
  smtpFromName: 'Millennium Trading',
  smtpRecipientEmail: 'info@millennium-trading.com',
};

export default function SmtpSettingsPage() {
  const [values, setValues] = useState(EMPTY);
  const [configured, setConfigured] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}`,
  });

  useEffect(() => {
    fetch(`${API}/settings/smtp`, { headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` } })
      .then((response) => response.json())
      .then((data) => {
        setValues((current) => ({ ...current, ...data, smtpPassword: '' }));
        setConfigured(Boolean(data.configured));
      })
      .catch(() => setError('Could not load SMTP settings.'));
  }, []);

  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/settings/smtp`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(values) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save SMTP settings.');
      setConfigured(true);
      setValues((current) => ({ ...current, smtpPassword: '' }));
      setMessage(data.message || 'SMTP settings saved.');
    } catch (saveError) { setError(saveError.message); }
    finally { setBusy(false); }
  };

  const sendTest = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${API}/settings/smtp/test`, { method: 'POST', headers: authHeaders() });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Test email failed.');
      setMessage(data.message || 'Test email sent.');
    } catch (testError) { setError(testError.message); }
    finally { setBusy(false); }
  };

  const field = (label, name, type = 'text') => (
    <label className="block font-semibold mb-4" key={name}>
      {label}
      <input
        type={type}
        value={values[name]}
        onChange={change(name)}
        required={name !== 'smtpPassword'}
        className="block w-full border border-slate-300 rounded-lg p-3 mt-2 font-normal"
      />
    </label>
  );

  return (
    <>
      <h1 className="text-3xl font-bold mb-2">SMTP Settings</h1>
      <p className="text-slate-600 mb-6">
        Fill in your mail provider details. The password is stored encrypted and is never shown again.
      </p>
      {error && <p role="alert" className="bg-red-100 text-red-900 p-4 rounded mb-4">{error}</p>}
      {message && <p role="status" className="bg-emerald-100 text-emerald-900 p-4 rounded mb-4">{message}</p>}

      <form onSubmit={save} className="max-w-3xl">
        <section className="wp-card">
          <h2 className="text-xl font-bold mb-4">Outgoing mail server</h2>
          <div className="grid grid-cols-1 gap-x-6 md:grid-cols-2">
            {field('SMTP host', 'smtpHost')}
            {field('SMTP port', 'smtpPort', 'number')}
          </div>
          <label className="block font-semibold mb-4">
            Encryption
            <select value={values.smtpEncryption} onChange={change('smtpEncryption')} className="block w-full border border-slate-300 rounded-lg p-3 mt-2 font-normal">
              <option value="tls">STARTTLS (recommended)</option>
              <option value="ssl">SSL/TLS</option>
              <option value="none">None</option>
            </select>
          </label>
          {field('SMTP username', 'smtpUsername')}
          <label className="block font-semibold mb-4">
            SMTP password {configured && <span className="font-normal text-slate-500">(leave blank to keep current)</span>}
            <input
              type="password"
              value={values.smtpPassword}
              onChange={change('smtpPassword')}
              autoComplete="new-password"
              className="block w-full border border-slate-300 rounded-lg p-3 mt-2 font-normal"
            />
          </label>
        </section>

        <section className="wp-card">
          <h2 className="text-xl font-bold mb-4">Sender &amp; recipient</h2>
          {field('From email', 'smtpFromEmail', 'email')}
          {field('From name', 'smtpFromName')}
          {field('Send form submissions to', 'smtpRecipientEmail', 'email')}
          <p className="text-slate-600 mb-4">
            Website form submissions are emailed to this address and also appear under All Forms.
          </p>
          <div className="flex flex-wrap gap-3">
            <button disabled={busy} className="bg-slate-900 text-white rounded-lg px-6 py-3 font-bold disabled:opacity-60">
              {busy ? 'Working…' : 'Save SMTP settings'}
            </button>
            <button type="button" disabled={busy || !configured} onClick={sendTest} className="border border-slate-300 rounded-lg px-6 py-3 font-bold disabled:opacity-60">
              Send test email to me
            </button>
          </div>
        </section>
      </form>
    </>
  );
}
