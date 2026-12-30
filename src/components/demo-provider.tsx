"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { companies, initialState, type DemoState, type Deal, type Listing, type Requirement } from "@/lib/demo";
import type { DemoAccountId } from "@/lib/demo-accounts";

type DataMode = "demo" | "database" | "error";
type DemoContextValue = {
  state: DemoState;
  ready: boolean;
  authenticated: boolean;
  dataMode: DataMode;
  apiError: string;
  company: (typeof companies)[number];
  login: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchCompany: (id: string) => void;
  refresh: (background?: boolean) => Promise<boolean>;
  addRequirement: (item: Requirement) => void;
  updateRequirement: (item: Requirement) => void;
  addListing: (item: Listing) => void;
  updateListing: (item: Listing) => void;
  addDeal: (item: Deal) => void;
  updateDeal: (item: Deal) => void;
  reset: () => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);
const storageKey = "reweave-demo-v1";

async function syncDemoCookie(companyId: string) {
  const response = await fetch("/api/demo-context", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ companyId }),
  });
  if (!response.ok) throw new Error("Akun demo tidak dapat disinkronkan ke server.");
}

async function fetchWorkspace(): Promise<{ state: DemoState | null; error?: string }> {
  try {
    const response = await fetch("/api/workspace", { cache: "no-store" });
    const payload = (await response.json().catch(() => null)) as { state?: DemoState; error?: string } | null;
    if (response.status === 503 && payload?.error === "Database belum dikonfigurasi.") return { state: null };
    if (!response.ok || !payload?.state) return { state: null, error: payload?.error ?? "Data workspace gagal dimuat dari API." };
    return { state: payload.state };
  } catch {
    return { state: null, error: "Server API tidak dapat dijangkau." };
  }
}

export function DemoProvider({
  children,
  initialAuthenticated = false,
  initialAccountId = "buyer-nusantara",
}: {
  children: React.ReactNode;
  initialAuthenticated?: boolean;
  initialAccountId?: DemoAccountId;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [state, setState] = useState<DemoState>({ ...initialState, companyId: initialAccountId });
  const [ready, setReady] = useState(!initialAuthenticated);
  const [dataMode, setDataMode] = useState<DataMode>("demo");
  const [apiError, setApiError] = useState("");
  const sessionVersion = useRef(0);
  const switchedTo = useRef<string | null>(null);
  const requestId = useRef(0);
  const foreground = useRef(false);

  async function hydrateWorkspace(targetCompanyId: string) {
    const result = await fetchWorkspace();
    if (result.error) throw new Error(result.error);
    if (result.state) {
      setState(result.state);
      setDataMode("database");
      setApiError("");
      return;
    }
    let restored = initialState;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (Array.isArray(saved?.requirements) && Array.isArray(saved?.listings) && Array.isArray(saved?.deals)) {
        restored = saved;
      }
    } catch {
      // An unreadable local cache can be ignored in synthetic mode.
    }
    setDataMode("demo");
    setApiError("");
    setState({ ...restored, companyId: targetCompanyId });
  }

  async function reloadWorkspace(background = false) {
    if (!authenticated) return false;
    if (background && foreground.current) return false;
    if (switchedTo.current && switchedTo.current !== state.companyId) return false;
    const version = sessionVersion.current;
    const request = ++requestId.current;
    foreground.current = !background;
    const result = await fetchWorkspace();
    if (version !== sessionVersion.current || request !== requestId.current) return false;
    foreground.current = false;
    if (background && !result.state) return false;
    if (result.state?.companyId === state.companyId) {
      const incoming = result.state;
      setState((current) =>
        current.deals.some((old) =>
          incoming.deals.some((next) => next.id === old.id && next.termsVersion < old.termsVersion)
        )
          ? current
          : incoming
      );
      setDataMode("database");
      setApiError("");
      return true;
    }
    setState((current) => ({ companyId: current.companyId, requirements: [], listings: [], deals: [] }));
    setDataMode("error");
    setApiError(result.error || "Workspace tidak tersedia.");
    return false;
  }

  useEffect(() => {
    if (!initialAuthenticated) return;
    let cancelled = false;
    async function initialize() {
      try {
        const result = await fetchWorkspace();
        if (cancelled) return;
        if (result.error) throw new Error(result.error);
        if (result.state) {
          setState(result.state);
          setDataMode("database");
          setApiError("");
          return;
        }
        const response = await fetch("/api/demo-context", { cache: "no-store" });
        if (!response.ok) throw new Error("Akun demo tidak tersedia.");
        const { id } = await response.json();
        if (!companies.some((company) => company.id === id)) throw new Error("Akun demo tidak dikenal.");
        let restored = initialState;
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
          if (Array.isArray(saved?.requirements) && Array.isArray(saved?.listings) && Array.isArray(saved?.deals)) {
            restored = saved;
          }
        } catch {
          // An unreadable local cache can be ignored in synthetic mode.
        }
        if (!cancelled) {
          setDataMode("demo");
          setApiError("");
          setState({ ...restored, companyId: id });
        }
      } catch (error) {
        if (!cancelled) {
          setDataMode("error");
          setApiError(error instanceof Error ? error.message : "API gagal dimuat.");
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    }
    void initialize();
    return () => {
      cancelled = true;
    };
  }, [initialAuthenticated]);

  useEffect(() => {
    if (authenticated && ready && dataMode === "demo") {
      localStorage.setItem(storageKey, JSON.stringify(state));
    }
  }, [authenticated, state, ready, dataMode]);

  async function login(identifier: string, password: string) {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        account?: { id: DemoAccountId };
      } | null;
      if (!response.ok || !payload?.account) {
        return { ok: false, error: payload?.error ?? "Email/ID atau password tidak sesuai." };
      }
      sessionVersion.current += 1;
      switchedTo.current = payload.account.id;
      setReady(false);
      setApiError("");
      setAuthenticated(true);
      try {
        await hydrateWorkspace(payload.account.id);
      } catch (error) {
        setDataMode("error");
        setApiError(error instanceof Error ? error.message : "API gagal dimuat.");
      } finally {
        setReady(true);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Server login tidak dapat dijangkau." };
    }
  }

  async function logout() {
    sessionVersion.current += 1;
    switchedTo.current = null;
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAuthenticated(false);
    setDataMode("demo");
    setApiError("");
    setState(initialState);
    setReady(true);
  }

  if (authenticated && !ready) return <p role="status">Memuat workspace...</p>;
  if (authenticated && dataMode === "error") {
    return (
      <div className="auth-error-box" role="alert">
        <p>{apiError}</p>
        <div className="auth-error-actions">
          <button className="button button-primary" onClick={() => window.location.reload()}>
            Coba lagi
          </button>
          <button className="button button-outline" onClick={() => void logout()}>
            Keluar ke halaman login
          </button>
        </div>
      </div>
    );
  }

  const company = companies.find((item) => item.id === state.companyId) ?? companies[0];
  const visibleDeals =
    company.role === "producer"
      ? state.deals
      : state.deals.filter((deal) =>
          state.requirements.some((item) => item.id === deal.requirementId && item.companyId === company.id)
        );

  return (
    <DemoContext.Provider
      value={{
        state: { ...state, deals: visibleDeals },
        ready,
        authenticated,
        dataMode,
        apiError,
        company,
        login,
        logout,
        switchCompany: (id) => {
          sessionVersion.current += 1;
          foreground.current = false;
          switchedTo.current = id;
          setReady(false);
          setState((current) =>
            dataMode === "database"
              ? { companyId: id, requirements: [], listings: [], deals: [] }
              : { ...current, companyId: id }
          );
          void (async () => {
            try {
              await syncDemoCookie(id);
              const result = await fetchWorkspace();
              if (result.state && result.state.companyId !== id) throw new Error("Akun workspace tidak sesuai.");
              if (result.state) {
                setState(result.state);
                setDataMode("database");
                setApiError("");
              } else if (result.error || dataMode === "database") {
                setDataMode("error");
                setApiError(result.error || "Workspace tidak tersedia.");
              } else {
                setDataMode("demo");
                setApiError("");
              }
            } catch (error) {
              setDataMode("error");
              setApiError(error instanceof Error ? error.message : "API gagal dimuat.");
            } finally {
              setReady(true);
            }
          })();
        },
        refresh: reloadWorkspace,
        addRequirement: (item) =>
          setState((current) => ({ ...current, requirements: [item, ...current.requirements] })),
        updateRequirement: (item) =>
          setState((current) => ({
            ...current,
            requirements: current.requirements.map((value) => (value.id === item.id ? item : value)),
          })),
        addListing: (item) => setState((current) => ({ ...current, listings: [item, ...current.listings] })),
        updateListing: (item) =>
          setState((current) => ({
            ...current,
            listings: current.listings.map((value) => (value.id === item.id ? item : value)),
          })),
        addDeal: (item) => setState((current) => ({ ...current, deals: [item, ...current.deals] })),
        updateDeal: (item) =>
          setState((current) => ({
            ...current,
            deals: current.deals.map((value) => (value.id === item.id ? item : value)),
          })),
        reset: () => {
          if (dataMode === "database") {
            void reloadWorkspace();
            return;
          }
          setState({ ...initialState, companyId: state.companyId });
        },
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("DemoProvider is missing");
  return value;
}
