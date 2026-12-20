"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  {
    href: "/",
    label: "Overview",
    icon: <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />,
  },
  {
    href: "/transactions",
    label: "Transactions",
    icon: <path d="M4 6h16M4 12h16M4 18h10" strokeWidth="2" strokeLinecap="round" stroke="currentColor" fill="none" />,
  },
];

function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-semibold tracking-tight text-fg">
      <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-fg">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="M3 12h4l3-8 4 16 3-8h4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      Pulse
    </span>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  // Keep the selected date range when switching pages.
  const range = params.get("range");
  const suffix = range ? `?range=${range}` : "";

  return (
    <ul className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = pathname === item.href;
        return (
          <li key={item.href}>
            <Link
              href={item.href + suffix}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                active ? "bg-muted text-fg" : "text-fg-muted hover:bg-muted hover:text-fg"
              }`}
            >
              <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden="true">
                {item.icon}
              </svg>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Account() {
  return (
    <div className="flex items-center gap-3 border-t border-line pt-4">
      <span className="grid size-9 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-fg" aria-hidden="true">
        OP
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-fg">Ojas Patharkar</p>
        <p className="truncate text-xs text-fg-muted">Admin · Acme Inc.</p>
      </div>
      <ThemeToggle />
    </div>
  );
}

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = drawer.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          className="grid size-9 place-items-center rounded-lg text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      {/* Mobile drawer: a native modal dialog, so focus is trapped and Escape closes it */}
      <dialog
        ref={drawer}
        aria-label="Navigation"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === drawer.current && setOpen(false)}
        className="m-0 h-full max-h-none w-72 max-w-[85vw] border-r border-line bg-surface p-0 backdrop:bg-black/40 lg:hidden"
      >
        <div className="flex h-full flex-col gap-6 p-4">
          <div className="flex items-center justify-between">
            <Logo />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
              className="grid size-9 place-items-center rounded-lg text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:outline-accent"
            >
              <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <nav aria-label="Main" className="flex-1">
            <NavLinks onNavigate={() => setOpen(false)} />
          </nav>
          <Account />
        </div>
      </dialog>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-8 border-r border-line bg-surface p-4 lg:flex">
        <div className="px-2 pt-1">
          <Logo />
        </div>
        <nav aria-label="Main" className="flex-1">
          <NavLinks />
        </nav>
        <Account />
      </aside>
    </>
  );
}
