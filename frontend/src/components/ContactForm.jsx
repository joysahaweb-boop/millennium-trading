'use client';

import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

const EMPTY = { name: '', email: '', phone: '', company: '', message: '' };

export default function ContactForm() {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');

  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setStatus('sending');
    setFeedback('');
    try {
      const response = await fetch(`${API}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send your message.');
      setStatus('done');
      setFeedback(data.message || 'Thank you — your submission has been received.');
      setValues(EMPTY);
    } catch (error) {
      setStatus('error');
      setFeedback(error.message);
    }
  };

  const field = (label, name, type = 'text', required = true) => (
    <label className="block text-sm font-semibold text-white/80" key={name}>
      {label}
      {required && <span className="text-[#ffb716]"> *</span>}
      <input
        type={type}
        required={required}
        value={values[name]}
        onChange={change(name)}
        className="mt-2 w-full rounded border border-white/15 bg-[#1a1a1a] px-4 py-3 text-base text-white outline-none focus:border-[#ffb716]"
      />
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {field('First Name', 'name')}
        {field('Last Name', 'company')}
        {field('Email Address', 'email', 'email')}
        {field('Phone Number', 'phone', 'tel')}
      </div>
      <label className="block text-sm font-semibold text-white/80">
        Message<span className="text-[#ffb716]"> *</span>
        <textarea
          required
          rows={6}
          value={values.message}
          onChange={change('message')}
          className="mt-2 w-full rounded border border-white/15 bg-[#1a1a1a] px-4 py-3 text-base text-white outline-none focus:border-[#ffb716]"
        />
      </label>
      <button
        type="submit"
        disabled={status === 'sending'}
        className="bg-[#ffb716] px-8 py-3 text-base font-semibold uppercase text-white transition-colors hover:bg-white hover:text-[#046BD2] disabled:opacity-60"
      >
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      {feedback && (
        <p role="status" className={status === 'error' ? 'text-red-400' : 'text-emerald-400'}>
          {feedback}
        </p>
      )}
    </form>
  );
}