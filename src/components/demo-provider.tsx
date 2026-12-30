"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { companies, initialState, type DemoState, type Deal, type Listing, type Requirement } from "@/lib/demo";

type DataMode = "demo" | "database" | "error";
type DemoContextValue = {
  state: DemoState;
  ready: boolean;
  dataMode: DataMode;
  apiError: string;
  company: (typeof companies)[number];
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

    const payload = await response.json().catch(() => null) as { state?: DemoState; error?: string } | null;
    if (response.status === 503 && payload?.error === "Database belum dikonfigurasi.") return { state: null };
    if (!response.ok || !payload?.state) return { state: null, error: payload?.error ?? "Data workspace gagal dimuat dari API." };
    return { state: payload.state };
  } catch {
    return { state: null, error: "Server API tidak dapat dijangkau." };
  }
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(initialState);
  const [ready, setReady] = useState(false);
  const [dataMode, setDataMode] = useState<DataMode>("demo");
  const [apiError, setApiError] = useState("");
  const sessionVersion = useRef(0);
  const switchedTo = useRef<string | null>(null);

  const requestId = useRef(0);
  const foreground = useRef(false);

  async function reloadWorkspace(background = false) {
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
      setState(current => current.deals.some(old =>
        incoming.deals.some(next => next.id === old.id && next.termsVersion < old.termsVersion)
      ) ? current : incoming);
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
    let cancelled = false;
    async function initialize() {
      try {
        const result = await fetchWorkspace();
        if (cancelled) return;
        if (result.error) throw new Error(result.error);
        if (result.state) {
          setState(result.state);
          setDataMode("database");
          return;
        }
        // Only the explicitly unconfigured demo may restore synthetic local data.
        const response = await fetch("/api/demo-context", { cache: "no-store" });
        if (!response.ok) throw new Error("Akun demo tidak tersedia.");
        const { id } = await response.json();
        if (!companies.some(company => company.id === id)) throw new Error("Akun demo tidak dikenal.");
        let restored = initialState;
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
          if (Array.isArray(saved?.requirements) && Array.isArray(saved.listings) && Array.isArray(saved.deals)) restored = saved;
        } catch {
          // An unreadable local cache can be ignored in synthetic mode.
        }
        if (!cancelled) setState({ ...restored, companyId: id });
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
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (ready && dataMode === "demo") localStorage.setItem(storageKey, JSON.stringify(state));
  }, [state, ready, dataMode]);

  if (!ready) return <p role="status">Memuat workspace...</p>;
  if (dataMode === "error") return <div role="alert">{apiError} <button className="button button-outline" onClick={() => window.location.reload()}>Coba lagi</button></div>;
  const company = companies.find((item) => item.id === state.companyId) ?? companies[0];
  // Synthetic mode stores all parties in one browser. Keep other buyers' deals out of UI totals.
  const visibleDeals = company.role === "producer" ? state.deals : state.deals.filter(deal =>
    state.requirements.some(item => item.id === deal.requirementId && item.companyId === company.id)
  );
  return <DemoContext.Provider value={{
    state: { ...state, deals: visibleDeals },
    ready,
    dataMode,
    apiError,
    company,
    switchCompany: (id) => {
      sessionVersion.current += 1;
      foreground.current = false;
      switchedTo.current = id;
      setReady(false);
      setState((current) => dataMode === "database"
        ? { companyId: id, requirements: [], listings: [], deals: [] }
        : { ...current, companyId: id });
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
    addRequirement: (item) => setState((current) => ({ ...current, requirements: [item, ...current.requirements] })),
    updateRequirement: (item) => setState((current) => ({ ...current, requirements: current.requirements.map((value) => value.id === item.id ? item : value) })),
    addListing: (item) => setState((current) => ({ ...current, listings: [item, ...current.listings] })),
    updateListing: (item) => setState((current) => ({ ...current, listings: current.listings.map((value) => value.id === item.id ? item : value) })),
    addDeal: (item) => setState((current) => ({ ...current, deals: [item, ...current.deals] })),
    updateDeal: (item) => setState((current) => ({ ...current, deals: current.deals.map((value) => value.id === item.id ? item : value) })),
    reset: () => {
      if (dataMode === "database") {
        void reloadWorkspace();
        return;
      }
      setState({ ...initialState, companyId: state.companyId });
    },
  }}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("DemoProvider is missing");
  return value;
}
