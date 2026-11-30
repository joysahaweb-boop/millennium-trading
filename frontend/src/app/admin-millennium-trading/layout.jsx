'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { FileText, FolderKanban, Users, LogOut, ExternalLink, Settings, Inbox, Mail, PanelsTopLeft, Wrench, ListChecks, Home } from 'lucide-react';
import MediaLibraryProvider from '../../components/admin/MediaLibraryProvider';

export default function AdminSidebar({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = localStorage.getItem('millennium_admin_token');
    if (!token && pathname !== '/admin-millennium-trading/login') {
      router.push('/admin-millennium-trading/login');
    }
  }, [pathname, router]);

  const handleLogout = () => {
    localStorage.removeItem('millennium_admin_token');
    localStorage.removeItem('millennium_admin_email');
    router.push('/admin-millennium-trading/login');
  };

  if (pathname === '/admin-millennium-trading/login') {
    return <>{children}</>;
  }

  const navGroups = [
    {
      name: 'Post',
      items: [
        { name: 'All Posts', href: '/admin-millennium-trading/posts', icon: FileText },
        { name: 'Categories', href: '/admin-millennium-trading/categories', icon: FolderKanban },
      ],
    },
    {
      name: 'Pages',
      items: [
        { name: 'Home Page Settings', href: '/admin-millennium-trading/home-settings', icon: Home },
        { name: 'About Page Settings', href: '/admin-millennium-trading/about-settings', icon: PanelsTopLeft },
        { name: 'Stock List', href: '/admin-millennium-trading/stock-list', icon: ListChecks },
        { name: 'Spare Parts', href: '/admin-millennium-trading/spare-parts', icon: Wrench },
      ],
    },
    {
      name: 'Forms',
      items: [
        { name: 'All Forms', href: '/admin-millennium-trading/forms', icon: Inbox },
        { name: 'SMTP Settings', href: '/admin-millennium-trading/smtp', icon: Mail },
      ],
    },
    {
      name: 'General Settings',
      items: [
        { name: 'Site Settings', href: '/admin-millennium-trading/settings', icon: Settings },
        { name: 'Admin Users', href: '/admin-millennium-trading/users', icon: Users },
      ],
    },
  ];

  return (
    <MediaLibraryProvider><div className="min-h-screen flex bg-slate-100 text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold tracking-tight">Millennium Admin</h2>
          <p className="text-xs text-slate-400 mt-1">WordPress-Style Control Center</p>
        </div>

        <nav className="admin-sidebar-nav flex-1 p-4">
          {navGroups.map((group) => (
            <div className="admin-sidebar-group" key={group.name}>
              <h3 className="admin-sidebar-heading">{group.name}</h3>
              <div className="admin-sidebar-group-links">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-base transition ${
                        isActive ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            <ExternalLink className="w-4 h-4" /> View Live Site
          </a>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-950/50 hover:text-red-300 transition"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="p-8 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div></MediaLibraryProvider>
  );
}
