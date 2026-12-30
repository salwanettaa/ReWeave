"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  CircleHelp,
  Handshake,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  PackageOpen,
  Recycle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { companies } from "@/lib/demo";
import type { DemoAccountId } from "@/lib/demo-accounts";
import { DemoProvider, useDemo } from "@/components/demo-provider";
import { LoginScreen } from "@/components/login-screen";

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/requirements", label: "Kebutuhan Material", icon: Search },
  { href: "/listings", label: "Material Sisa", icon: PackageOpen },
  { href: "/deals", label: "Deal Room", icon: Handshake },
];

function ShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { authenticated, login, logout, company, switchCompany, state, reset, dataMode, apiError } = useDemo();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  if (!authenticated) {
    return (
      <LoginScreen
        onLogin={async (identifier, password) => {
          const res = await login(identifier, password);
          if (res.ok && pathname === "/login") router.replace("/");
          return res;
        }}
      />
    );
  }

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const pending = state.deals.filter((deal) => deal.status === "PENDING_APPROVAL").length;
  return (
    <div className="app-frame">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <Link href="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark">
              <Recycle size={23} strokeWidth={2.4} />
            </span>
            <span>
              re<span className="brand-accent">weave</span>
              <small>circular exchange</small>
            </span>
          </Link>
          <button className="mobile-close icon-button" aria-label="Tutup menu" onClick={() => setMenuOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Navigasi utama">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-link ${pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)) ? "active" : ""}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={19} strokeWidth={1.9} />
              <span>{label}</span>
              {href === "/deals" && pending > 0 && <span className="nav-count">{pending}</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <span className="note-icon">
            <Sparkles size={17} />
          </span>
          <strong>From waste to worth.</strong>
          <p>Temukan nilai baru dari setiap material sisa produksi.</p>
          <Link href="/listings">
            Jelajahi peluang <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="sidebar-bottom">
          <span className="live-dot" /> DATA SINTETIS <span>v1.0</span>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Buka menu" onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{nav.find((item) => item.href === pathname)?.label ?? "Deal Room"}</strong>
          </div>
          <div className="topbar-actions">
            <span className="synthetic-chip">
              <span className="live-dot" /> {dataMode === "database" ? "Data Sintetis · Database API" : dataMode === "error" ? "API bermasalah" : "Data Sintetis · Lokal"}
            </span>
            <Link className="icon-button top-icon" href="/deals" aria-label="Deal yang menunggu persetujuan">
              <Bell size={18} />
              {pending > 0 && <i />}
            </Link>
            <button
              className="icon-button top-icon"
              title={dataMode === "database" ? "Muat ulang data database" : "Reset data sintetis lokal"}
              aria-label="Reset atau muat ulang data"
              onClick={() => {
                if (
                  window.confirm(
                    dataMode === "database" ? "Muat ulang data workspace dari database?" : "Reset data sintetis lokal ke kondisi awal?"
                  )
                ) {
                  reset();
                }
              }}
            >
              <CircleHelp size={18} />
            </button>
            <div className="account-wrap">
              <button className="account-button" onClick={() => setAccountOpen(!accountOpen)} aria-expanded={accountOpen}>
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
                <div className="account-menu">
                  <div className="account-menu-heading">Ganti perusahaan (Data sintetis)</div>
                  {companies.map((item) => (
                    <button
                      key={item.id}
                      className={item.id === company.id ? "selected" : ""}
                      onClick={() => {
                        switchCompany(item.id);
                        setAccountOpen(false);
                      }}
                    >
                      <span className={`avatar ${item.role}`}>{item.initials}</span>
                      <span>
                        <strong>{item.name}</strong>
                        <small>
                          {item.role === "buyer" ? "Buyer" : "Producer"} · {item.city}
                        </small>
                      </span>
                      {item.id === company.id && <span className="selected-dot" />}
                    </button>
                  ))}
                  <div className="account-menu-divider" />
                  <button
                    className="logout-menu-button"
                    onClick={() => {
                      setAccountOpen(false);
                      void logout();
                    }}
                  >
                    <LogOut size={15} />
                    <span>Keluar (Logout)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        {dataMode === "error" && (
          <p className="form-error" role="alert">
            API database gagal dimuat: {apiError}. Data lokal tidak ditampilkan agar data perusahaan lain tidak tertukar.
          </p>
        )}
        <main className="content-area">{children}</main>
        <footer className="app-footer">
          <span>© 2026 ReWeave · Dataset 100% sintetis</span>
          <span>
            <Leaf size={14} /> Merajut kembali nilai material industri
          </span>
        </footer>
      </div>
      {menuOpen && <button className="mobile-overlay" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} />}
    </div>
  );
}

export function AppShell({
  children,
  initialAuthenticated = false,
  initialAccountId = "buyer-nusantara",
}: {
  children: React.ReactNode;
  initialAuthenticated?: boolean;
  initialAccountId?: DemoAccountId;
}) {
  return (
    <DemoProvider initialAuthenticated={initialAuthenticated} initialAccountId={initialAccountId}>
      <ShellContent>{children}</ShellContent>
    </DemoProvider>
  );
}
