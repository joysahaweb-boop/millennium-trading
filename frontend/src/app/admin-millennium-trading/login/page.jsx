'use client';

import { getApiUrl } from '../../../lib/apiUrl';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';

const API_URL = getApiUrl();

export default function AdminLoginPage() {
  const [initialResetToken] = useState(() => (typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('resetToken') || ''));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(Boolean(initialResetToken));
  const resetToken = initialResetToken;
  const [resetPassword, setResetPassword] = useState('');
  const [notice, setNotice] = useState(initialResetToken ? 'Choose a new password (at least 12 characters).' : '');
  const router = useRouter();

  useEffect(() => {
    if (resetToken) return;
    if (localStorage.getItem('millennium_admin_token')) {
      router.replace('/admin-millennium-trading/equipments');
    }
  }, [resetToken, router]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      localStorage.setItem('millennium_admin_token', data.token);
      localStorage.setItem('millennium_admin_email', data.admin.email);
      router.push('/admin-millennium-trading/equipments');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const requestReset = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not request password reset.');
      setNotice(data.message);
    } catch (resetError) {
      setError(resetError.message);
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, password: resetPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not reset password.');
      setResetMode(false);
      setPassword('');
      setNotice(data.message);
      window.history.replaceState({}, '', window.location.pathname);
    } catch (resetError) {
      setError(resetError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-md border border-slate-200 p-8">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center font-bold text-2xl mx-auto mb-4">
            M
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Portal</h1>
          <p className="text-slate-600 text-sm mt-1">Millennium Trading Dashboard</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}
        {notice && <div role="status" className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

        {resetMode ? (
          <form onSubmit={submitReset} className="space-y-6">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">New password</label>
              <input type="password" required minLength={12} autoComplete="new-password" value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-black" />
              <p className="mt-1 text-xs text-slate-500">Use at least 12 characters.</p>
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-slate-900 py-3 font-semibold text-white disabled:opacity-50">{loading ? 'Updating…' : 'Set new password'}</button>
            <button type="button" onClick={() => setResetMode(false)} className="w-full text-sm text-slate-600 underline">Back to sign in</button>
          </form>
        ) : (
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900 text-base text-black bg-white"
              placeholder="admin@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900 text-base text-black bg-white"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-600 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 rounded-r-lg"
              >
                {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white py-3 rounded-lg font-semibold hover:bg-slate-800 transition disabled:opacity-50 text-base"
          >
            {loading ? 'Logging in...' : 'Sign In to Dashboard'}
          </button>
          <button type="button" disabled={loading} onClick={requestReset} className="w-full text-sm font-medium text-slate-700 underline disabled:opacity-50">Forgot password? Send me a reset link</button>
        </form>
        )}

        <div className="mt-6 text-center">
          <Link href="/" className="text-sm text-slate-600 hover:text-slate-900 font-medium">
            &larr; Back to Public Blog
          </Link>
        </div>
      </div>
    </div>
  );
}
