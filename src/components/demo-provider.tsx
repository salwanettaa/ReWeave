"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { companies, initialState, type DemoState, type Deal, type Listing, type Requirement } from "@/lib/demo";

type DataMode = "demo" | "database" | "error";
type DemoContextValue = {
  state: DemoState;
  ready: boolean;
  dataMode: DataMode;
  apiError: string;
  company: (typeof companies)[number];
  switchCompany: (id: string) => void;
  refresh: () => Promise<boolean>;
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
    if (response.status === 503) return { state: null };
    const payload = await response.json().catch(() => null) as { state?: DemoState; error?: string } | null;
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

  async function reloadWorkspace() {
    const result = await fetchWorkspace();
    if (result.state) {
      setState(result.state);
      setDataMode("database");
      setApiError("");
      return true;
    }
    if (result.error) {
      setState((current) => ({ companyId: current.companyId, requirements: [], listings: [], deals: [] }));
      setDataMode("error");
      setApiError(result.error);
      return false;
    }
    setDataMode("demo");
    setApiError("");
    return false;
  }

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      let restored = initialState;
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as DemoState;
          if (parsed.requirements && parsed.listings && parsed.deals) restored = parsed;
        }
      } catch {
        restored = initialState;
      }
      if (cancelled) return;
      setState(restored);
      try {
        await syncDemoCookie(restored.companyId);
        const result = await fetchWorkspace();
        if (cancelled) return;
        if (result.state) {
          setState(result.state);
          setDataMode("database");
        } else if (result.error) {
          setState({ companyId: restored.companyId, requirements: [], listings: [], deals: [] });
          setDataMode("error");
          setApiError(result.error);
        }
      } catch (error) {
        if (!cancelled) {
          setState({ companyId: restored.companyId, requirements: [], listings: [], deals: [] });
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

  const company = companies.find((item) => item.id === state.companyId) ?? companies[0];
  return <DemoContext.Provider value={{
    state,
    ready,
    dataMode,
    apiError,
    company,
    switchCompany: (id) => {
      setState((current) => dataMode === "database"
        ? { companyId: id, requirements: [], listings: [], deals: [] }
        : { ...current, companyId: id });
      void (async () => {
        try {
          await syncDemoCookie(id);
          const result = await fetchWorkspace();
          if (result.state) {
            setState(result.state);
            setDataMode("database");
            setApiError("");
          } else if (result.error) {
            setDataMode("error");
            setApiError(result.error);
          } else {
            setDataMode("demo");
            setApiError("");
          }
        } catch (error) {
          setDataMode("error");
          setApiError(error instanceof Error ? error.message : "API gagal dimuat.");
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
      setState(initialState);
      void syncDemoCookie(initialState.companyId).catch(() => {});
    },
  }}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("DemoProvider is missing");
  return value;
}
