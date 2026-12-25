"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  FileText,
  SearchCheck,
  FolderKanban,
  Users,
  LogOut,
  ExternalLink,
  Settings,
  Inbox,
  Mail,
  PanelsTopLeft,
  Wrench,
  ListChecks,
  Home,
  Menu,
  X,
  Image as ImageIcon,
} from "lucide-react";
import MediaLibraryProvider from "../../components/admin/MediaLibraryProvider";

export default function AdminSidebar({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("millennium_admin_token");
    if (!token && pathname !== "/admin-millennium-trading/login") {
      router.push("/admin-millennium-trading/login");
    }
  }, [pathname, router]);

  // Esc press korle phone-e sidebar close
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  const handleLogout = () => {
    localStorage.removeItem("millennium_admin_token");
    localStorage.removeItem("millennium_admin_email");
    setSidebarOpen(false);
    router.push("/admin-millennium-trading/login");
  };

  if (pathname === "/admin-millennium-trading/login") {
    return <>{children}</>;
  }

  const navGroups = [
    {
      name: "Equipment",
      items: [
        {
          name: "All Equipments",
          href: "/admin-millennium-trading/equipments",
          icon: FileText,
        },
        {
          name: "AI SEO",
          href: "/admin-millennium-trading/equipment-seo",
          icon: SearchCheck,
        },
        {
          name: "Categories",
          href: "/admin-millennium-trading/categories",
          icon: FolderKanban,
        },
        {
          name: "Media",
          href: "/admin-millennium-trading/media",
          icon: ImageIcon,
        },
      ],
    },
    {
      name: "Pages",
      items: [
        {
          name: "Home Page Settings",
          href: "/admin-millennium-trading/home-settings",
          icon: Home,
        },
        {
          name: "About Page Settings",
          href: "/admin-millennium-trading/about-settings",
          icon: PanelsTopLeft,
        },
        {
          name: "Stock List",
          href: "/admin-millennium-trading/stock-list",
          icon: ListChecks,
        },
        {
          name: "Spare Parts",
          href: "/admin-millennium-trading/spare-parts",
          icon: Wrench,
        },
      ],
    },
    {
      name: "Forms",
      items: [
        {
          name: "All Forms",
          href: "/admin-millennium-trading/forms",
          icon: Inbox,
        },
        {
          name: "SMTP Settings",
          href: "/admin-millennium-trading/smtp",
          icon: Mail,
        },
      ],
    },
    {
      name: "General Settings",
      items: [
        {
          name: "Site Settings",
          href: "/admin-millennium-trading/settings",
          icon: Settings,
        },
        {
          name: "Admin Users",
          href: "/admin-millennium-trading/users",
          icon: Users,
        },
      ],
    },
  ];

  return (
    <MediaLibraryProvider>
      <div className="min-h-screen flex flex-col md:flex-row bg-slate-100 text-slate-900">
        {/* Phone Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between bg-slate-900 px-4 py-3 text-white border-b border-slate-800 md:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? "Close menu" : "Open menu"}
              aria-expanded={sidebarOpen}
              aria-controls="admin-sidebar"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-white hover:bg-slate-700 transition"
            >
              {sidebarOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
            <span className="font-bold tracking-tight text-base">
              Millennium Admin
            </span>
          </div>
        </header>

        {/* Phone Backdrop */}
        {sidebarOpen && (
          <div
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] md:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          id="admin-sidebar"
          className={[
            "fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white flex flex-col shrink-0 transition-transform duration-300 ease-out",
            "md:static md:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
          ].join(" ")}
        >
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Millennium Admin
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                WordPress-Style Control Center
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="admin-sidebar-nav flex-1 p-4 overflow-y-auto">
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
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-base transition ${
                          isActive
                            ? "bg-emerald-600 text-white"
                            : "text-slate-300 hover:bg-slate-800 hover:text-white"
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
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-950/50 hover:text-red-300 transition"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <div className="p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
            {children}
          </div>
        </main>
      </div>
    </MediaLibraryProvider>
  );
}
