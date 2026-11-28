'use client';

import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

const EMPTY = { name: '', email: '', phone: '', company: '', equipment: '', message: '' };

export default function SellForm() {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');

  const change = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setStatus('sending');
    setFeedback('');
    try {
      const response = await fetch(`${API}/contact/sell`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send your request.');
      setStatus('done');
      setFeedback(data.message || 'Thank you — our team will contact you shortly.');
      setValues(EMPTY);
    } catch (error) {
      setStatus('error');
      setFeedback(error.message);
    }
  };

  const field = (label, name, type = 'text') => (
    <label className="block text-sm font-semibold text-white/80" key={name}>
      {label}
      <span className="text-[#ffb716]"> *</span>
      <input
        type={type}
        required
        value={values[name]}
        onChange={change(name)}
        className="mt-2 w-full rounded border border-white/15 bg-[#1a1a1a] px-4 py-3 text-base text-white outline-none focus:border-[#ffb716]"
      />
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-5 rounded-lg border border-white/10 bg-[#141414] p-6 md:p-8">
      <h2 className="text-2xl font-bold text-white">Equipment Submission Form</h2>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {field('Full Name', 'name')}
        {field('Email Address', 'email', 'email')}
        {field('Phone Number', 'phone', 'tel')}
        {field('Company Name', 'company')}
      </div>
      {field('Equipment Model / Manufacturer', 'equipment')}
      <label className="block text-sm font-semibold text-white/80">
        Condition &amp; Equipment Details<span className="text-[#ffb716]"> *</span>
        <textarea
          required
          rows={5}
          placeholder="Please describe year of manufacture, condition, location, and asking price (if any)..."
          value={values.message}
          onChange={change('message')}
          className="mt-2 w-full rounded border border-white/15 bg-[#1a1a1a] px-4 py-3 text-base text-white outline-none focus:border-[#ffb716]"
        />
      </label>
      <button
        type="submit"
        disabled={status === 'sending'}
        className="inline-flex min-h-12 w-full items-center justify-center bg-[#ffb716] px-8 py-3 text-base font-semibold uppercase text-white transition-all duration-300 ease-out hover:scale-105 hover:bg-white hover:text-[#046BD2] disabled:opacity-60"
      >
        {status === 'sending' ? 'Submitting…' : 'Submit Equipment for Evaluation'}
      </button>
      {feedback && (
        <p role="status" className={`text-base font-medium ${status === 'error' ? 'text-red-400' : 'text-emerald-400'}`}>
          {feedback}
        </p>
      )}
    </form>
  );
}