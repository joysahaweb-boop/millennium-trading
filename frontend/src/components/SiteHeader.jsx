"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Menu, Phone, Search, X } from "lucide-react";
import SocialIcon from "./SocialIcon";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";
const ORIGIN = API.replace(/\/api\/?$/, "");

const DEFAULT_SETTINGS = {
  phone: "+1 (248) 626-7261",
  email: "info@millennium-trading.com",
  stockListUrl: "/stock-list",
  logoUrl: "",
  whatsappUrl: "",
  messengerUrl: "",
  viberUrl: "",
};

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Stock List", href: "/stock-list" },
  { label: "Spare Parts", href: "/spare-parts" },
  { label: "Sell", href: "/sell" },
  { label: "Contact", href: "/contact" },
];

const isExternal = (href) => /^https?:\/\//i.test(href || "");

const resolveLogo = (url) =>
  !url ? "" : isExternal(url) ? url : `${ORIGIN}${url}`;

export default function SiteHeader({ initialSettings = DEFAULT_SETTINGS }) {
  const pathname = usePathname();
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...initialSettings,
  }));
  const [menuState, setMenuState] = useState({ pathname, open: false });
  const [searchState, setSearchState] = useState({ pathname, open: false });
  const menuOpen = menuState.pathname === pathname && menuState.open;
  const searchOpen = searchState.pathname === pathname && searchState.open;
  const navRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/settings`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("settings"))))
      .then((data) => setSettings((old) => ({ ...old, ...data })))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const setMenuOpen = useCallback(
    (open) => setMenuState({ pathname, open }),
    [pathname],
  );
  const setSearchOpen = useCallback(
    (open) => setSearchState({ pathname, open }),
    [pathname],
  );

  // menu: Esc ba bairey click korle bondho
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    const onPointer = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [menuOpen, setMenuOpen]);

  // search: Esc close, scroll lock, input focus
  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e) => e.key === "Escape" && setSearchOpen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    const focusTimer = setTimeout(() => searchInputRef.current?.focus(), 50);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      clearTimeout(focusTimer);
    };
  }, [searchOpen, setSearchOpen]);

  const phone = settings.phone || DEFAULT_SETTINGS.phone;
  const email = settings.email || DEFAULT_SETTINGS.email;
  const logo = resolveLogo(settings.logoUrl);

  const socials = [
    { name: "whatsapp", url: settings.whatsappUrl, color: "#20cf68" },
    { name: "messenger", url: settings.messengerUrl, color: "#087cff" },
    { name: "viber", url: settings.viberUrl, color: "#6754ad" },
  ].filter((s) => s.url);

  const isActive = (href) =>
    !isExternal(href) &&
    href !== "#" &&
    (href === "/" ? pathname === "/" : pathname?.startsWith(href));

  return (
    <>
      {/* MAIN BG BLUR BACKDROP (phone only) */}
      <div
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
        className={[
          "fixed inset-0 z-30 bg-black/40 backdrop-blur-sm transition-opacity duration-300 md:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none invisible opacity-0",
        ].join(" ")}
      />

      <header className="mt-header relative z-40">
        {/* TOP BAR */}
        <div className="mt-topbar">
          <div className="mx-auto flex w-full max-w-[1180px] items-center gap-5 p-5 max-md:flex-col max-md:px-[14px] max-md:py-6">
            <Link
              href="/"
              aria-label="Millennium Trading home"
              className="flex h-[130px] w-1/5 shrink-0 items-center justify-start max-md:h-20 max-md:w-full max-md:justify-center"
            >
              {logo && (
                <img
                  src={logo}
                  alt="Millennium Trading Co LLC"
                  className="h-full w-full object-contain object-left max-md:object-center"
                />
              )}
            </Link>

            <div className="flex w-full flex-col items-end justify-center gap-7 max-md:w-full max-md:items-center max-md:gap-5">
              <div className="flex w-full items-center justify-center gap-8 md:justify-end">
                <div className="hidden flex-col gap-3 md:flex">
                  <a
                    href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                    className="flex items-center gap-4 text-[15px] text-white"
                  >
                    <Phone
                      className="h-6 w-6 shrink-0 text-[#ffb716]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{phone}</span>
                  </a>
                  <a
                    href={`mailto:${email}`}
                    className="flex items-center gap-4 text-[15px] text-white"
                  >
                    <Mail
                      className="h-6 w-6 shrink-0 text-[#ffb716]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{email}</span>
                  </a>
                </div>

                <a
                  href="/stock-list"
                  className="inline-flex min-h-12 w-full items-center justify-center bg-[#ffb716] px-[30px] py-[15px] text-base font-semibold uppercase leading-none text-white transition-all duration-300 ease-out hover:scale-105 hover:bg-white hover:text-[#046BD2] md:max-w-[200px]"
                >
                  Stock List
                </a>
              </div>

              {socials.length > 0 && (
                <div className="flex w-full items-center justify-end gap-5 max-md:justify-center">
                  {socials.map(({ name, url, color }) => (
                    <a
                      key={name}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={name}
                      className="flex h-[50px] w-[50px] items-center justify-center rounded-lg text-white transition-opacity hover:opacity-80"
                      style={{ backgroundColor: color }}
                    >
                      <span className="h-7 w-7 [&>svg]:h-full [&>svg]:w-full">
                        <SocialIcon type={name} />
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* STICKY NAV */}
        <nav
          ref={navRef}
          className="mt-nav sticky top-0 z-40 bg-[#0b1324]/95 shadow-sm backdrop-blur-md"
          aria-label="Main menu"
        >
          <div className="mx-auto flex w-full max-w-[1180px] items-center px-[14px] py-3 md:gap-5 md:p-5">
            {/* hamburger (phone only) */}
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center bg-[#ffb716] text-white md:hidden"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="main-menu-list"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={26} /> : <Menu size={26} />}
            </button>

            {/* phone: smooth scale-y dropdown, desktop: inline */}
            <ul
              id="main-menu-list"
              className={[
                "absolute left-0 top-full z-40 flex w-full origin-top flex-col bg-white py-2 shadow-lg",
                "transition-[transform,opacity,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none",
                "md:static md:w-auto md:flex-row md:flex-wrap md:bg-transparent md:p-0 md:shadow-none",
                "md:[&>li:first-child>a]:pl-0 md:[&>li:last-child>a]:pr-0",
                menuOpen
                  ? ""
                  : "max-md:invisible max-md:scale-y-0 max-md:opacity-0",
              ].join(" ")}
            >
              {NAV_ITEMS.map(({ label, href }) => {
                const to = href;
                const external = isExternal(to);
                const active = isActive(to);
                return (
                  <li key={label}>
                    <Link
                      href={to || "#"}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noreferrer" : undefined}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={[
                        "block px-3.5 py-2 text-[18px] uppercase transition-colors hover:text-[#ffb716] md:px-5 md:py-0 md:font-medium",
                        active
                          ? "text-[#ffb716]"
                          : "text-[#2b2d33] md:text-white",
                      ].join(" ")}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            {/* divider + search icon */}
            <div className="ml-auto flex items-center border-l border-[#1d2a4a] pl-4 md:ml-0 md:border-0 md:pl-0">
              <button
                type="button"
                className="w-12 h-12 max-w-12 max-h-12 mt-search-button flex items-center justify-center bg-[#222] text-white"
                aria-label="Open search"
                onClick={() => setSearchOpen(true)}
              >
                <Search />
              </button>
            </div>
          </div>
        </nav>

        {/* SEARCH POPUP */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search"
          aria-hidden={!searchOpen}
          onClick={() => setSearchOpen(false)}
          className={[
            "fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[18vh] backdrop-blur-md",
            "transition-opacity duration-300 motion-reduce:transition-none",
            searchOpen
              ? "opacity-100"
              : "pointer-events-none invisible opacity-0",
          ].join(" ")}
        >
          <button
            type="button"
            aria-label="Close search"
            className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center text-white transition-colors hover:text-[#ffb716]"
            onClick={() => setSearchOpen(false)}
          >
            <X size={32} />
          </button>

          <form
            action="/"
            className="flex w-full max-w-[640px] flex-col gap-3 sm:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              ref={searchInputRef}
              name="s"
              type="search"
              placeholder="Search articles"
              className="min-h-[50px] w-full flex-1 bg-white px-5 text-lg text-black outline-none focus:ring-2 focus:ring-[#ffb716]"
            />
            <button
              type="submit"
              className="h-[50px] bg-[#ffb716] px-8 text-base font-semibold uppercase text-white transition-colors hover:bg-white hover:text-[#046BD2]"
            >
              Search
            </button>
          </form>
        </div>
      </header>
    </>
  );
}
