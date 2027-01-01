"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { companies, type DemoState, type Role } from "@/lib/demo";

type Item = { key: string; href: string; title: string; body: string; action: boolean };

// Events are derived from the deals the workspace already has, so the bell never claims
// anything the Deal Room does not show. The key changes whenever the deal moves on.
export function dealEvents(state: DemoState, role: Role): Item[] {
  return state.deals
    .map((deal): Item | null => {
      const listing = state.listings.find((item) => item.id === deal.listingId);
      const requirement = state.requirements.find((item) => item.id === deal.requirementId);
      const buyer = companies.find((item) => item.id === requirement?.companyId);
      const other = role === "producer" ? buyer?.name ?? "Buyer" : "PT Tekstil Maju Jaya";
      const title = listing?.title ?? "Deal room";
      const mine = role === "producer" ? deal.approvedProducer : deal.approvedBuyer;
      const theirs = role === "producer" ? deal.approvedBuyer : deal.approvedProducer;
      const base = { href: `/deals/${deal.id}`, title };
      const key = `${deal.id}:${deal.status}:${deal.termsVersion}:${deal.approvedProducer ? 1 : 0}${deal.approvedBuyer ? 1 : 0}`;
      switch (deal.status) {
        case "MATCHED":
          return deal.entries.length === 0 ? { ...base, key, body: "Deal room siap. Jalankan negosiasi agen.", action: true } : null;
        case "PENDING_APPROVAL":
          if (mine) return { ...base, key, body: `Persetujuan Anda tersimpan. Menunggu ${other}.`, action: false };
          return { ...base, key, body: theirs ? `${other} sudah menyetujui. Tinggal persetujuan Anda.` : `Syarat versi ${deal.termsVersion} siap disetujui.`, action: true };
        case "NEEDS_HUMAN":
          return { ...base, key, body: "Agen tidak menemukan harga yang cocok. Perlu keputusan harga Anda.", action: true };
        case "NEEDS_INFORMATION":
          return { ...base, key, body: deal.reason || "Perlu informasi tambahan.", action: true };
        case "EXECUTED":
          return { ...base, key, body: `Deal selesai. Kedua perusahaan menyetujui syarat versi ${deal.termsVersion}.`, action: false };
        case "REJECTED":
          return { ...base, key, body: deal.reason || "Deal ditolak.", action: false };
        case "FAILED":
          return { ...base, key, body: deal.reason || "Negosiasi berhenti tanpa kesepakatan.", action: false };
        default:
          return null;
      }
    })
    .filter((item): item is Item => item !== null)
    .sort((a, b) => Number(b.action) - Number(a.action));
}

const seenKey = (role: Role) => `reweave-seen:v1:${role}`;

function readSeen(role: Role): string[] {
  try {
    return JSON.parse(localStorage.getItem(seenKey(role)) || "[]");
  } catch {
    return [];
  }
}

export function NotificationBell({ state, role, ready }: { state: DemoState; role: Role; ready: boolean }) {
  const [open, setOpen] = useState(false);
  // Only what is rendered depends on items, which stay empty until the workspace is ready, so reading storage here cannot cause a hydration mismatch.
  const [seen, setSeen] = useState<string[]>(() => (typeof window === "undefined" ? [] : readSeen(role)));
  const wrapRef = useRef<HTMLDivElement>(null);
  const items = ready ? dealEvents(state, role) : [];
  const unread = items.filter((item) => !seen.includes(item.key)).length;

  useEffect(() => {
    if (!open) return;
    function onDown(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      const keys = items.map((item) => item.key);
      setSeen(keys);
      try {
        localStorage.setItem(seenKey(role), JSON.stringify(keys));
      } catch {
        // Without storage the dot simply returns on the next visit.
      }
    }
  }

  return (
    <div className="bell-wrap" ref={wrapRef}>
      <button
        className="icon-button bell-button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unread > 0 ? `Notifikasi, ${unread} baru` : "Notifikasi"}
        disabled={!ready}
      >
        <Bell size={18} />
        {unread > 0 && <i />}
      </button>
      {open && (
        <div className="bell-panel">
          <div className="bell-head">
            <strong>Notifikasi</strong>
            <Link href="/deals" onClick={() => setOpen(false)}>
              Semua deal
            </Link>
          </div>
          {items.length === 0 ? (
            <p className="bell-empty">Belum ada kabar. Kejadian di deal room Anda akan muncul di sini.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} onClick={() => setOpen(false)} className={item.action ? "needs-action" : ""}>
                    <span className="bell-dot" aria-hidden="true" />
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.body}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
