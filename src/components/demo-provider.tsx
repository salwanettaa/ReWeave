"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { companies, initialState, type DemoState, type Deal, type Listing, type Requirement } from "@/lib/demo";

type DemoContextValue = {
  state: DemoState; ready: boolean; company: (typeof companies)[number];
  switchCompany: (id: string) => void; addRequirement: (item: Requirement) => void;
  updateRequirement: (item: Requirement) => void;
  addListing: (item: Listing) => void; updateListing: (item: Listing) => void;
  addDeal: (item: Deal) => void; updateDeal: (item: Deal) => void; reset: () => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);
const storageKey = "reweave-demo-v1";
function syncDemoCookie(companyId: string) {
  void fetch("/api/demo-context", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyId }) }).catch(() => {});
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(initialState);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as DemoState;
          if (parsed.requirements && parsed.listings && parsed.deals) {
            setState(parsed);
            syncDemoCookie(parsed.companyId);
          } else syncDemoCookie(initialState.companyId);
        } else syncDemoCookie(initialState.companyId);
      } catch { syncDemoCookie(initialState.companyId); }
      setReady(true);
    });
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(storageKey, JSON.stringify(state)); }, [state, ready]);
  const company = companies.find((item) => item.id === state.companyId) ?? companies[0];
  return <DemoContext.Provider value={{
    state, ready, company,
    switchCompany: (id) => { setState((current) => ({ ...current, companyId: id })); syncDemoCookie(id); },
    addRequirement: (item) => setState((current) => ({ ...current, requirements: [item, ...current.requirements] })),
    updateRequirement: (item) => setState((current) => ({ ...current, requirements: current.requirements.map((value) => value.id === item.id && value.companyId === current.companyId ? item : value) })),
    addListing: (item) => setState((current) => ({ ...current, listings: [item, ...current.listings] })),
    updateListing: (item) => setState((current) => ({ ...current, listings: current.listings.map((value) => value.id === item.id ? item : value) })),
    addDeal: (item) => setState((current) => ({ ...current, deals: [item, ...current.deals] })),
    updateDeal: (item) => setState((current) => ({ ...current, deals: current.deals.map((value) => value.id === item.id ? item : value) })),
    reset: () => { setState(initialState); syncDemoCookie(initialState.companyId); },
  }}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("DemoProvider is missing");
  return value;
}
