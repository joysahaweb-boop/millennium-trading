'use client';

import { getApiUrl } from '../../../lib/apiUrl';

import { useCallback, useEffect, useState } from 'react';

const API = getApiUrl();

const TABS = [
  { key: 'contact', label: 'Contact Form' },
  { key: 'sell', label: 'Sell Form' },
];

export default function AdminFormsPage() {
  const [tab, setTab] = useState('contact');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async (type) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API}/contact?type=${type}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load submissions.');
      setRows(data);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        setSelected(null);
        load(tab);
      }
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [tab, load]);

  const updateStatus = async (id, status) => {
    try {
      const response = await fetch(`${API}/contact/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update status.');
      setRows((current) => current.map((row) => (row._id === id ? data : row)));
      setSelected((current) => (current && current._id === id ? data : current));
    } catch (updateError) {
      setError(updateError.message);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this submission permanently?')) return;
    try {
      const response = await fetch(`${API}/contact/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('millennium_admin_token')}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not delete submission.');
      setRows((current) => current.filter((row) => row._id !== id));
      setSelected(null);
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">All Forms</h1>
      <p className="mb-6 text-slate-600">Website form submissions (Contact &amp; Equipment Sell requests).</p>

      <div className="mb-6 flex gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-lg px-5 py-2.5 text-base font-semibold transition ${
              tab === item.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mb-4 rounded bg-red-100 p-4 text-red-900">{error}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="wp-card overflow-x-auto">
          {loading ? (
            <p className="text-slate-600">Loading…</p>
          ) : rows.length === 0 ? (
            <p className="text-slate-600">No submissions yet.</p>
          ) : (
            <table className="w-full text-left text-base">
              <thead className="border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row._id}
                    className={`cursor-pointer border-b border-slate-100 ${selected?._id === row._id ? 'bg-slate-100' : ''}`}
                    onClick={() => setSelected(row)}
                  >
                    <td className="py-3 pr-4 font-semibold">{row.name}</td>
                    <td className="py-3 pr-4">{row.email}</td>
                    <td className="py-3 pr-4">{new Date(row.createdAt).toLocaleDateString()}</td>
                    <td className="py-3">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="wp-card">
          {selected ? (
            <div className="space-y-3 text-base">
              <h2 className="text-xl font-bold">{selected.name}</h2>
              <p><a className="text-blue-700 underline" href={`mailto:${selected.email}`}>{selected.email}</a></p>
              {selected.phone && <p>Phone: {selected.phone}</p>}
              {selected.company && <p>Company: {selected.company}</p>}
              {selected.country && <p>Country: {selected.country}</p>}
              {selected.equipment && <p>Equipment: {selected.equipment}</p>}
              <p className="whitespace-pre-line rounded bg-slate-50 p-3">{selected.message || '—'}</p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {['New', 'Read', 'Closed'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => updateStatus(selected._id, status)}
                    className={`rounded border px-3 py-1.5 ${selected.status === status ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-300'}`}
                  >
                    {status}
                  </button>
                ))}
                <button type="button" onClick={() => remove(selected._id)} className="ml-auto text-red-700 underline">
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <p className="text-slate-600">Select a submission to read it.</p>
          )}
        </div>
      </div>
    </>
  );
}
