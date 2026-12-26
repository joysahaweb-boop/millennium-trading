"use client";

import { getApiUrl } from "../lib/apiUrl";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Menu, Phone, Search, X } from "lucide-react";
import SocialIcon from "./SocialIcon";

const API = getApiUrl();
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

  const drawerRef = useRef(null);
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

  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    const prevOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, setMenuOpen]);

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
      <header className="mt-header z-40 bg-black">
        {/* PHONE SINGLE-ROW HEADER */}
        <div className="mt-topbar md:hidden">
          <div className="mx-auto flex w-full items-center justify-between gap-3 px-[14px] py-3 border-b border-white/20">
            <button
              type="button"
              className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#ffb716] text-white"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-side-drawer"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <Link
              href="/"
              aria-label="Millennium Trading home"
              className="flex h-12 flex-1 items-center justify-center px-2"
            >
              {logo ? (
                <img
                  src={logo}
                  alt="Millennium Trading Co LLC"
                  className="h-full max-h-12 w-auto object-contain"
                />
              ) : (
                <span className="text-sm font-bold uppercase tracking-wider text-white">
                  Millennium Trading
                </span>
              )}
            </Link>

            <button
              type="button"
              className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#ffb716] text-white"
              aria-label="Open search"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={22} />
            </button>
          </div>
        </div>

        {/* DESKTOP TOP BAR */}
        <div className="mt-topbar hidden md:block">
          <div className="mx-auto flex w-full max-w-[1180px] items-center gap-5 px-4 py-5 md:px-8">
            <Link
              href="/"
              aria-label="Millennium Trading home"
              className="flex h-[95px] w-1/5 shrink-0 items-center justify-start"
            >
              {logo ? (
                <img
                  src={logo}
                  alt="Millennium Trading Co LLC"
                  className="h-full w-full object-contain object-left"
                />
              ) : (
                <span className="text-lg font-bold uppercase tracking-wide text-white">
                  Millennium Trading
                </span>
              )}
            </Link>

            <div className="flex w-full flex-col items-end justify-center gap-5">
              <div className="flex w-full items-center justify-end gap-8">
                <div className="flex flex-col gap-2.5">
                  <a
                    href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                    className="flex items-center gap-4 text-[15px] text-white"
                  >
                    <Phone
                      className="h-5 w-5 shrink-0 text-[#ffb716]"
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
                      className="h-5 w-5 shrink-0 text-[#ffb716]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{email}</span>
                  </a>
                </div>

                <Link
                  href={settings.stockListUrl || "/stock-list"}
                  className="inline-flex min-h-12 w-full max-w-[200px] items-center justify-center bg-[#ffb716] px-[30px] py-[15px] text-base font-semibold uppercase leading-none text-white transition-all duration-300 ease-out hover:scale-105 hover:bg-white hover:text-[#046BD2]"
                >
                  Stock List
                </Link>
              </div>

              {socials.length > 0 && (
                <div className="flex w-full items-center justify-end gap-4">
                  {socials.map(({ name, url, color }) => (
                    <a
                      key={name}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={name}
                      className="flex h-[44px] w-[44px] items-center justify-center rounded-lg text-white transition-opacity hover:opacity-80"
                      style={{ backgroundColor: color }}
                    >
                      <span className="h-6 w-6 [&>svg]:h-full [&>svg]:w-full">
                        <SocialIcon type={name} />
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* DESKTOP MAIN NAV - STICKY */}
      <nav
        className="mt-nav sticky top-0 z-50 hidden border-t border-white/10 bg-black md:block"
        aria-label="Main menu"
      >
        <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-5 px-4 py-2 md:px-8">
          <ul className="flex w-auto flex-row flex-wrap [&>li:first-child>a]:pl-0 [&>li:last-child>a]:pr-0">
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
                    className={[
                      "block px-5 py-1 text-[17px] font-medium uppercase transition-colors hover:text-[#ffb716]",
                      active ? "text-[#ffb716]" : "text-white",
                    ].join(" ")}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center">
            <button
              type="button"
              className="mt-search-button flex h-8 w-8 items-center justify-center bg-[#222] text-white transition-colors hover:text-[#ffb716]"
              aria-label="Open search"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={20} />
            </button>
          </div>
        </div>
      </nav>

      {/* PHONE FULL-HEIGHT SIDE DRAWER BACKDROP */}
      <div
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
        className={[
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none invisible opacity-0",
        ].join(" ")}
      />

      {/* PHONE FULL-HEIGHT SIDE DRAWER */}
      <aside
        id="mobile-side-drawer"
        ref={drawerRef}
        aria-hidden={!menuOpen}
        className={[
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-[80vw] max-w-full flex-col bg-[#222] text-white shadow-2xl",
          "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden",
          menuOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link
            href="/"
            aria-label="Millennium Trading home"
            onClick={() => setMenuOpen(false)}
            className="flex h-12 items-center"
          >
            {logo ? (
              <img
                src={logo}
                alt="Millennium Trading Co LLC"
                className="h-full w-auto object-contain"
              />
            ) : (
              <span className="text-sm font-bold uppercase tracking-wider text-white">
                Millennium Trading
              </span>
            )}
          </Link>

          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="flex h-10 w-10 items-center justify-center rounded-md bg-white/10 text-white transition-colors hover:bg-[#ffb716]"
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-5 overflow-y-auto px-5 py-6">
          <nav aria-label="Mobile menu">
            <ul className="flex flex-col divide-y divide-white/10">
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
                        "block py-3.5 text-[17px] font-medium uppercase tracking-wide transition-colors hover:text-[#ffb716]",
                        active ? "text-[#ffb716]" : "text-white",
                      ].join(" ")}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex flex-col py-4">
            <div className="border-t border-white/10 pt-6">
              <h3 className="mb-[13px] text-[25px] font-bold uppercase leading-tight tracking-wide text-white">
                CONTACT US
              </h3>

              <p className="text-[15px] leading-[1.4] text-[#f2f2f2]">
                Phone :{" "}
                <a
                  href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                  className="transition-colors hover:text-[#ffb716]"
                >
                  {phone}
                </a>
                <br />
                Email :{" "}
                <a
                  href={`mailto:${email}`}
                  className="transition-colors hover:text-[#ffb716]"
                >
                  {email}
                </a>
              </p>
            </div>

            {socials.length > 0 && (
              <div className="mt-6 border-t border-white/10 pt-6">
                <h3 className="mb-3.5 text-[25px] font-bold uppercase leading-tight tracking-wide text-white">
                  FOLLOW US
                </h3>

                <div className="flex items-center gap-4">
                  {socials.map(({ name, url, color }) => (
                    <a
                      key={name}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={name}
                      className="flex h-11 w-11 items-center justify-center rounded-lg text-white transition-opacity hover:opacity-80"
                      style={{ backgroundColor: color }}
                    >
                      <span className="h-6 w-6 [&>svg]:h-full [&>svg]:w-full">
                        <SocialIcon type={name} />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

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
          className="absolute top-3 right-3 z-10 grid h-12 w-12 max-[700px]:h-10 max-[700px]:w-10 cursor-pointer place-items-center rounded-full border border-[#ffffff40] bg-[#1e1e1ed9] text-white transition-colors hover:text-[#ffb716]"
          onClick={() => setSearchOpen(false)}
        >
          <X size={22} />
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
            placeholder="Search equipment"
            className="min-h-[50px] w-full flex-1 bg-white px-2.5 md:px-5 text-md md:text-lg text-black outline-none focus:ring-2 focus:ring-[#ffb716]"
          />

          <button
            type="submit"
            className="h-[50px] bg-[#ffb716] px-8 text-base font-semibold uppercase text-white transition-colors hover:bg-white hover:text-[#046BD2]"
          >
            Search
          </button>
        </form>
      </div>
    </>
  );
}
