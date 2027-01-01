"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import {
  CircleHelp,
  ChevronDown,
  Handshake,
  LayoutDashboard,
  LogOut,
  PackageOpen,
  RotateCcw,
  Search,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { useState } from "react";
import type { DemoAccountId } from "@/lib/demo-accounts";
import { DemoProvider, useDemo } from "@/components/demo-provider";
import { LoginScreen } from "@/components/login-screen";
import { RouteLoading } from "@/components/route-loading";
import { OnboardingTour, type TourKey } from "@/components/onboarding-tour";
import { Toaster } from "@/components/toast";
import { NotificationBell } from "@/components/notification-bell";

function tourFor(pathname: string, role: "buyer" | "producer"): TourKey | null {
  if (pathname === "/") return "dashboard";
  if (pathname === "/requirements") return role === "buyer" ? "requirements" : null;
  if (pathname === "/listings") return role === "producer" ? "listings" : null;
  if (pathname.startsWith("/deals/")) return "deal";
  return null;
}

const nav = [
  { href: "/", label: "Dashboard", short: "Beranda", icon: LayoutDashboard },
  { href: "/requirements", label: "Kebutuhan Material", short: "Kebutuhan", icon: Search },
  { href: "/listings", label: "Material Sisa", short: "Material", icon: PackageOpen },
  { href: "/deals", label: "Deal Room", short: "Deal", icon: Handshake },
];

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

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
  const [accountOpen, setAccountOpen] = useState(false);
  const [tourSignal, setTourSignal] = useState(0);

  // The landing page renders without the workspace frame, signed in or not.
  if (pathname === "/welcome") {
    return <>{children}</>;
  }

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
      <aside className="sidebar">
        <div className="brand-row">
          <Link href="/" className="brand">
            <BrandMark size={36} />
            <span>
              re<span className="brand-accent">weave</span>
            </span>
          </Link>
        </div>
        <nav className="nav-list" aria-label="Navigasi utama">
          {nav.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={`nav-link ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
                data-tour={`nav-${href === "/" ? "dashboard" : href.slice(1)}`}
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
          <span className={`avatar ${company.role}`}>{company.initials}</span>
          <span className="sidebar-role">{company.role === "buyer" ? "Workspace Buyer" : "Workspace Producer"}</span>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <Link href="/" className="mobile-brand" aria-label="ReWeave, ke dashboard">
            <BrandMark size={32} />
            <span>
              re<span className="brand-accent">weave</span>
            </span>
          </Link>
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{current}</strong>
          </div>
          <div className="topbar-actions">
            {tourFor(pathname, company.role) && (
              <button
                className="icon-button"
                data-tour="help"
                title="Panduan halaman ini"
                aria-label="Buka panduan halaman ini"
                disabled={!ready}
                onClick={() => setTourSignal((value) => value + 1)}
              >
                <CircleHelp size={19} />
              </button>
            )}
            <NotificationBell key={company.id} state={state} role={company.role} ready={ready} />
            <button
              className="icon-button top-icon"
              title={dataMode === "database" ? "Muat ulang data" : "Reset data lokal"}
              aria-label={dataMode === "database" ? "Muat ulang data" : "Reset data lokal"}
              disabled={!ready}
              onClick={() => {
                // A database reload is harmless; only the local reset discards work, so only it asks first.
                if (dataMode === "database" || window.confirm("Reset data lokal ke kondisi awal?")) reset();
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
        <main className="content-area">
          {ready ? (
            // Keyed by path so each navigation replays a short entrance and the move between pages reads clearly.
            <div className="page-enter" key={pathname}>
              {children}
            </div>
          ) : (
            <RouteLoading label="Memuat data workspace..." />
          )}
        </main>
        <footer className="app-footer">
          <span>© 2026 ReWeave</span>
          <span>Nama perusahaan dan transaksi dalam demo ini fiktif.</span>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Navigasi utama (mobile)">
        {nav.map(({ href, short, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link key={href} href={href} className={`bottom-nav-link ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} data-tour={`nav-${href === "/" ? "dashboard" : href.slice(1)}`}>
              <span className="bottom-nav-icon">
                <Icon size={21} strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" />
                {href === "/deals" && pending > 0 && <i aria-label={`${pending} menunggu persetujuan`} />}
              </span>
              <span>{short}</span>
              <NavPending />
            </Link>
          );
        })}
      </nav>
      <Toaster />
      {ready && (
        <OnboardingTour
          key={pathname}
          tourKey={tourFor(pathname, company.role)}
          role={company.role}
          company={company.name}
          openSignal={tourSignal}
        />
      )}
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
