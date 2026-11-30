'use client';

import { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

const EMPTY = { name: '', company: '', country: '', email: '', phone: '', message: '' };

export default function ContactForm() {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');

  const change = (field) => (e) =>
    setValues((prev) => ({ ...prev, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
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
    } catch (err) {
      setStatus('error');
      setFeedback(err.message);
    }
  };

  return (
    <form onSubmit={submit} className="w-full" aria-label="Contact form">
      {/* Row 1: Name & Company */}
      <div className="mb-4 grid grid-cols-1 gap-x-5 gap-y-4 min-[481px]:grid-cols-2">
        <div>
          <label className="block text-white text-[15px] font-bold mb-1.5 font-['Roboto',sans-serif]">
            Name <span className="text-[#f00] text-xs font-semibold ml-1">*Required</span>
          </label>
          <input
            type="text"
            required
            value={values.name}
            onChange={change('name')}
            className="w-full bg-white text-[#111] px-3.5 py-2.5 rounded-[2px] border border-[#b9c0cb] focus:border-[#046bd2] focus:outline-none focus:ring-1 focus:ring-[#046bd2] text-[15px] min-h-[39px]"
          />
        </div>
        <div>
          <label className="block text-white text-[15px] font-bold mb-1.5 font-['Roboto',sans-serif]">
            Company
          </label>
          <input
            type="text"
            value={values.company}
            onChange={change('company')}
            className="w-full bg-white text-[#111] px-3.5 py-2.5 rounded-[2px] border border-[#b9c0cb] focus:border-[#046bd2] focus:outline-none focus:ring-1 focus:ring-[#046bd2] text-[15px] min-h-[39px]"
          />
        </div>
      </div>

      {/* Row 2: Country & Email */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4 mb-4">
        <div>
          <label className="block text-white text-[15px] font-bold mb-1.5 font-['Roboto',sans-serif]">
            Country
          </label>
          <input
            type="text"
            value={values.country}
            onChange={change('country')}
            className="w-full bg-white text-[#111] px-3.5 py-2.5 rounded-[2px] border border-[#b9c0cb] focus:border-[#046bd2] focus:outline-none focus:ring-1 focus:ring-[#046bd2] text-[15px] min-h-[39px]"
          />
        </div>
        <div>
          <label className="block text-white text-[15px] font-bold mb-1.5 font-['Roboto',sans-serif]">
            Email <span className="text-[#f00] text-xs font-semibold ml-1">*Required</span>
          </label>
          <input
            type="email"
            required
            value={values.email}
            onChange={change('email')}
            className="w-full bg-white text-[#111] px-3.5 py-2.5 rounded-[2px] border border-[#b9c0cb] focus:border-[#046bd2] focus:outline-none focus:ring-1 focus:ring-[#046bd2] text-[15px] min-h-[39px]"
          />
        </div>
      </div>

      {/* Row 3: Phone Number */}
      <div className="mb-4">
        <label className="block text-white text-[15px] font-bold mb-1.5 font-['Roboto',sans-serif]">
          Phone Number <span className="text-[#f00] text-xs font-semibold ml-1">*Required</span>
        </label>
        <input
          type="tel"
          required
          value={values.phone}
          onChange={change('phone')}
          className="w-full bg-white text-[#111] px-3.5 py-2.5 rounded-[2px] border border-[#b9c0cb] focus:border-[#046bd2] focus:outline-none focus:ring-1 focus:ring-[#046bd2] text-[15px] min-h-[39px]"
        />
      </div>

      {/* Row 4: Message */}
      <div className="mb-6">
        <label className="block text-white text-[15px] font-bold mb-1.5 font-['Roboto',sans-serif]">
          Message <span className="text-[#f00] text-xs font-semibold ml-1">*Required</span>
        </label>
        <textarea
          required
          rows={7}
          value={values.message}
          onChange={change('message')}
          className="w-full bg-white text-[#111] px-3.5 py-2.5 rounded-[2px] border border-[#b9c0cb] focus:border-[#046bd2] focus:outline-none focus:ring-1 focus:ring-[#046bd2] text-[15px] min-h-[145px] resize-y"
        />
      </div>

      {/* Submit button */}
      <div>
        <button
          type="submit"
          disabled={status === 'sending'}
          className="inline-flex items-center justify-center gap-2.5 min-w-[115px] min-h-[42px] bg-white text-[#111] font-['Oswald',sans-serif] font-semibold text-[15px] uppercase tracking-wider px-6 py-2.5 rounded-[2px] border-0 hover:bg-[#ffb716] hover:text-black transition-colors duration-200 cursor-pointer shadow disabled:opacity-60 disabled:cursor-wait"
        >
          <span>{status === 'sending' ? 'Sending...' : 'SUBMIT'}</span>
          <svg
            aria-hidden="true"
            className="w-3.5 h-3.5 fill-current inline-block"
            viewBox="0 0 448 512"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M190.5 66.9l22.2-22.2c9.4-9.4 24.6-9.4 33.9 0L441 239c9.4 9.4 9.4 24.6 0 33.9L246.6 467.3c-9.4 9.4-24.6 9.4-33.9 0l-22.2-22.2c-9.5-9.5-9.3-25 .4-34.3L311.4 296H24c-13.3 0-24-10.7-24-24v-32c0-13.3 10.7-24 24-24h287.4L190.9 101.2c-9.8-9.3-10-24.8-.4-34.3z" />
          </svg>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mt-4 p-3.5 rounded text-sm ${
            status === 'error'
              ? 'bg-red-950/80 border border-red-500 text-red-200'
              : 'bg-emerald-950/80 border border-emerald-500 text-emerald-200'
          }`}
        >
          {feedback}
        </div>
      )}
    </form>
  );
}