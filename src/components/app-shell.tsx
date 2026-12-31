"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageOpen,
  Recycle,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { useState } from "react";
import type { DemoAccountId } from "@/lib/demo-accounts";
import { DemoProvider, useDemo } from "@/components/demo-provider";
import { LoginScreen } from "@/components/login-screen";
import { RouteLoading } from "@/components/route-loading";

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/requirements", label: "Kebutuhan Material", icon: Search },
  { href: "/listings", label: "Material Sisa", icon: PackageOpen },
  { href: "/deals", label: "Deal Room", icon: Handshake },
];

// Rendered inside each nav Link: while that link's navigation is pending it shows a
// fixed progress bar across the top of the viewport and marks the link as busy.
function NavPending() {
  const { pending } = useLinkStatus();
  return (
    <>
      <span className={`nav-pending ${pending ? "is-pending" : ""}`} aria-hidden="true" />
      {pending && <span className="route-progress" role="progressbar" aria-label="Memuat halaman" />}
    </>
  );
}

function ShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { authenticated, ready, login, logout, company, state, reset, dataMode } = useDemo();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  if (!authenticated) {
    return <LoginScreen onLogin={login} />;
  }

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const pending = ready ? state.deals.filter((deal) => deal.status === "PENDING_APPROVAL").length : 0;
  const current = nav.find((item) => item.href === pathname)?.label ?? "Deal Room";
  return (
    <div className="app-frame">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <Link href="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark">
              <Recycle size={22} strokeWidth={2.4} />
            </span>
            <span>
              re<span className="brand-accent">weave</span>
            </span>
          </Link>
          <button className="mobile-close icon-button" aria-label="Tutup menu" onClick={() => setMenuOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <nav className="nav-list" aria-label="Navigasi utama">
          {nav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                className={`nav-link ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                <span>{label}</span>
                {href === "/deals" && pending > 0 && (
                  <span className="nav-count" aria-label={`${pending} menunggu persetujuan`}>
                    {pending}
                  </span>
                )}
                <NavPending />
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-bottom">
          <span>Data sintetis</span>
          <span>v1.0</span>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Buka menu" onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{current}</strong>
          </div>
          <div className="topbar-actions">
            {ready && (
              <span className="synthetic-chip">
                {dataMode === "database" ? "Data sintetis · database" : dataMode === "error" ? "API bermasalah" : "Data sintetis · lokal"}
              </span>
            )}
            <Link className="icon-button top-icon" href="/deals" aria-label={pending > 0 ? `${pending} deal menunggu persetujuan` : "Deal room"}>
              <Bell size={18} />
              {pending > 0 && <i />}
            </Link>
            <button
              className="icon-button top-icon"
              title={dataMode === "database" ? "Muat ulang data dari database" : "Reset data sintetis lokal"}
              aria-label={dataMode === "database" ? "Muat ulang data dari database" : "Reset data sintetis lokal"}
              disabled={!ready}
              onClick={() => {
                // A database reload is harmless; only the local reset discards work, so only it asks first.
                if (dataMode === "database" || window.confirm("Reset data sintetis lokal ke kondisi awal?")) reset();
              }}
            >
              <RotateCcw size={17} />
            </button>
            <div className="account-wrap">
              <button
                className="account-button"
                onClick={() => setAccountOpen(!accountOpen)}
                onKeyDown={(event) => event.key === "Escape" && setAccountOpen(false)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
              >
                <span className={`avatar ${company.role}`}>{company.initials}</span>
                <span className="account-copy">
                  <strong>{company.name}</strong>
                  <small>
                    {company.role === "buyer" ? "Buyer" : "Producer"} · {company.city}
                  </small>
                </span>
                <ChevronDown size={16} />
              </button>
              {accountOpen && (
                <div className="account-menu" role="menu" onKeyDown={(event) => event.key === "Escape" && setAccountOpen(false)}>
                  <button
                    role="menuitem"
                    className="logout-menu-button"
                    onClick={() => {
                      setAccountOpen(false);
                      void logout();
                    }}
                  >
                    <LogOut size={15} />
                    <span>Keluar</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="content-area">{ready ? children : <RouteLoading label="Memuat data workspace..." />}</main>
        <footer className="app-footer">
          <span>© 2026 ReWeave · Seluruh perusahaan dan transaksi adalah data sintetis</span>
        </footer>
      </div>
      {menuOpen && <button className="mobile-overlay" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} />}
    </div>
  );
}

export function AppShell({
  userId,
  children,
  initialAuthenticated = false,
  initialAccountId = "buyer-nusantara",
}: {
  children: React.ReactNode;
  userId: string;
  initialAuthenticated?: boolean;
  initialAccountId?: DemoAccountId;
}) {
  return (
    <DemoProvider userId={userId} initialAuthenticated={initialAuthenticated} initialAccountId={initialAccountId}>
      <ShellContent>{children}</ShellContent>
    </DemoProvider>
  );
}
