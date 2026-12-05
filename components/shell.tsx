"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LabProvider, useLab } from "./lab-context";
import { Mark } from "./mark";

function current(path: string, href: string) {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { locale, setLocale, theme, setTheme, dirty, t } = useLab();
  const links = [
    { href: "/", label: t.nav.library },
    { href: "/compare", label: t.nav.compare },
    { href: "/schema", label: t.nav.schema },
    { href: "/settings", label: t.nav.settings },
  ];

  function guard(event: React.MouseEvent) {
    if (!dirty) return;
    if (!window.confirm(t.confirmLeave)) event.preventDefault();
  }

  return (
    <>
      <a className="skip" href="#content">
        Skip
      </a>
      <header className="topbar">
        <Link href="/" className="brand" onClick={guard}>
          <Mark />
          <span className="brand-lockup">
            <span className="brand-en">
              <span>xBloom</span> Recipe Lab
            </span>
            <span className="brand-zh">{locale === "zh" ? "配方实验室" : "Recipe Lab"}</span>
          </span>
        </Link>
        <nav className="nav" aria-label="Primary">
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={current(path, link.href) ? "page" : undefined} onClick={guard}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="tools">
          <div className="seg" aria-label="Language">
            <button type="button" aria-pressed={locale === "zh"} onClick={() => setLocale("zh")}>
              中
            </button>
            <button type="button" aria-pressed={locale === "en"} onClick={() => setLocale("en")}>
              EN
            </button>
          </div>
          <div className="seg" aria-label="Theme">
            <button type="button" aria-pressed={theme === "light"} onClick={() => setTheme("light")}>
              {t.themeLight}
            </button>
            <button type="button" aria-pressed={theme === "night"} onClick={() => setTheme("night")}>
              {t.themeNight}
            </button>
          </div>
        </div>
      </header>
      <div id="content">{children}</div>
      <footer className="footer">{t.footer}</footer>
    </>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <LabProvider>
      <Frame>{children}</Frame>
    </LabProvider>
  );
}
