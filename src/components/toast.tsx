"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

type Toast = { id: number; text: string };
const listeners = new Set<(toast: Toast) => void>();
let nextId = 1;

/** Short confirmation after an action succeeds. Errors stay inline next to the control instead. */
export function toast(text: string) {
  const item = { id: nextId++, text };
  listeners.forEach((listener) => listener(item));
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    const add = (item: Toast) => {
      setItems((current) => [...current.slice(-2), item]);
      window.setTimeout(() => setItems((current) => current.filter((t) => t.id !== item.id)), 3200);
    };
    listeners.add(add);
    return () => {
      listeners.delete(add);
    };
  }, []);
  return (
    <div className="toaster" role="status" aria-live="polite">
      {items.map((item) => (
        <div className="toast" key={item.id}>
          <CheckCircle2 size={17} aria-hidden="true" />
          {item.text}
        </div>
      ))}
    </div>
  );
}
