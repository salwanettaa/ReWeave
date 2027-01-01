"use client";

import { useEffect, useRef } from "react";

// A live plain weave. Every cell is a crossing of one warp (vertical, purple) and one weft
// (horizontal, green) thread; which one lies on top flips near the pointer and under a
// "shuttle" that sweeps across on its own, so the brand motif is something you can touch.
const CELL = 46;
const BAND = 32;
const WARP = ["#5d3391", "#6b3ea3", "#53297f", "#7447ad"];
const WEFT = ["#2f8b60", "#27744f", "#3a9a6c", "#c4f3a3", "#2f8b60", "#236b49"];

export function LoomCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cols = 0;
    let rows = 0;
    let state: Float32Array = new Float32Array(0);
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999 };
    let frame = 0;
    let visible = true;
    let start = performance.now();

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / CELL) + 1;
      rows = Math.ceil(height / CELL) + 1;
      state = new Float32Array(cols * rows);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) state[r * cols + c] = (r + c) % 2;
      start = performance.now();
    }

    function draw(time: number) {
      ctx!.clearRect(0, 0, width, height);
      const t = (time - start) / 1000;
      // The shuttle crosses the cloth every 7 seconds, one row band at a time.
      const shuttleX = ((t % 7) / 7) * (width + 400) - 200;
      const shuttleRow = Math.floor(t / 7) % Math.max(1, Math.floor(rows / 2));
      const inset = (CELL - BAND) / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const cx = c * CELL + CELL / 2;
          const cy = r * CELL + CELL / 2;
          const base = (r + c) % 2;
          let flip = 0;
          if (!reduce) {
            const d = Math.hypot(cx - pointer.x, cy - pointer.y);
            if (d < 140) flip = 1;
            if (Math.abs(cx - shuttleX) < 60 && Math.floor(r / 2) === shuttleRow) flip = 1;
          }
          const target = flip ? 1 - base : base;
          state[i] += (target - state[i]) * (reduce ? 1 : 0.14);
          const weftOver = state[i];
          const x = c * CELL;
          const y = r * CELL;
          const warp = WARP[c % WARP.length];
          const weft = WEFT[r % WEFT.length];
          const lift = Math.abs(weftOver - base) * 0.25;

          const drawWarp = () => {
            ctx!.fillStyle = warp;
            ctx!.fillRect(x + inset, y - 1, BAND, CELL + 2);
          };
          const drawWeft = () => {
            ctx!.fillStyle = weft;
            ctx!.fillRect(x - 1, y + inset, CELL + 2, BAND);
          };
          if (weftOver > 0.5) {
            drawWarp();
            drawWeft();
          } else {
            drawWeft();
            drawWarp();
          }
          // The thread on top catches light; a flipped crossing glows briefly as it moves.
          ctx!.fillStyle = `rgba(255,255,255,${0.05 + lift})`;
          if (weftOver > 0.5) ctx!.fillRect(x - 1, y + inset, CELL + 2, 4);
          else ctx!.fillRect(x + inset, y - 1, 4, CELL + 2);
        }
      }
    }

    function loop(time: number) {
      if (visible) draw(time);
      frame = requestAnimationFrame(loop);
    }

    function onMove(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    }
    function onLeave() {
      pointer.x = -9999;
      pointer.y = -9999;
    }

    resize();
    const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    observer.observe(canvas);
    window.addEventListener("resize", resize);
    if (reduce) {
      draw(performance.now());
    } else {
      window.addEventListener("pointermove", onMove);
      document.addEventListener("pointerleave", onLeave);
      frame = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
