import React from 'react';
import Link from 'next/link';

export default function Header() {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-900 text-white rounded-lg flex items-center justify-center font-bold text-xl">M</div>
          <div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">Millennium Blog</span>
            <p className="text-xs text-slate-500">Expert Insights & Articles</p>
          </div>
        </Link>
        <nav className="flex items-center gap-6">
          <Link href="/" className="text-base font-medium text-slate-700 hover:text-slate-900">Home</Link>
          <Link href="/admin-millennium-trading/login" className="text-base font-medium bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition">Admin Login</Link>
        </nav>
      </div>
    </header>
  );
}
