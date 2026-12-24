"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCw, Loader2, Minus, Plus } from "lucide-react";

/** Looks a person can pick, like the ones on Instagram. Each is a CSS/canvas filter. */
export const LOOKS = [
  { name: "Original", filter: "" },
  { name: "Warm", filter: "sepia(0.25) saturate(1.25) brightness(1.04)" },
  { name: "Cool", filter: "hue-rotate(-12deg) saturate(1.1) brightness(1.03)" },
  { name: "Vivid", filter: "saturate(1.45) contrast(1.08)" },
  { name: "Soft", filter: "contrast(0.9) brightness(1.08) saturate(0.9)" },
  { name: "Mono", filter: "grayscale(1) contrast(1.1)" },
  { name: "Film", filter: "sepia(0.35) contrast(0.95) brightness(1.05) saturate(0.85)" },
] as const;

interface Props {
  file: File | null;
  /** Width / height of the result: 1 for the round avatar, 4/5 for gallery photos. */
  aspect: number;
  round?: boolean;
  title: string;
  saveLabel?: string;
  onCancel: () => void;
  onSave: (result: File) => Promise<void> | void;
}

const OUT_W = 1080;

export default function PhotoEditor({ file, aspect, round, title, saveLabel = "Save", onCancel, onSave }: Props) {
  const [src, setSrc] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [look, setLook] = useState(0);
  const [light, setLight] = useState(100);
  const [saving, setSaving] = useState(false);
  const [frame, setFrame] = useState({ w: 300, h: 300 });
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinch = useRef<{ d: number; z: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSrc(url);
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = url;
    setZoom(1); setRot(0); setPos({ x: 0, y: 0 }); setLook(0); setLight(100);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Size the crop frame to the screen.
  useEffect(() => {
    const fit = () => {
      const maxW = Math.min(window.innerWidth - 32, 460);
      const maxH = Math.max(window.innerHeight - 330, 220);
      let w = maxW, h = w / aspect;
      if (h > maxH) { h = maxH; w = h * aspect; }
      setFrame({ w: Math.round(w), h: Math.round(h) });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [aspect]);

  // Lock the page behind the editor.
  useEffect(() => {
    if (!file) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onCancel();
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [file, onCancel, saving]);

  // Size of the photo (after rotation) at zoom 1, so that it always covers the frame.
  const base = useCallback(() => {
    if (!img) return { w: 0, h: 0, iw: 0, ih: 0 };
    const sideways = rot % 180 !== 0;
    const iw = sideways ? img.naturalHeight : img.naturalWidth;
    const ih = sideways ? img.naturalWidth : img.naturalHeight;
    const s = Math.max(frame.w / iw, frame.h / ih);
    return { w: iw * s, h: ih * s, iw, ih };
  }, [img, rot, frame]);

  // Keep the photo covering the frame, never showing empty edges.
  const clamp = useCallback((p: { x: number; y: number }, z = zoom) => {
    const b = base();
    const mx = Math.max(0, (b.w * z - frame.w) / 2);
    const my = Math.max(0, (b.h * z - frame.h) / 2);
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
  }, [base, frame, zoom]);

  useEffect(() => { setPos((p) => clamp(p)); }, [zoom, rot, clamp]);

  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom };
      drag.current = null;
    } else {
      drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
    }
  };
  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      setZoom(Math.min(4, Math.max(1, pinch.current.z * (d / pinch.current.d))));
    } else if (drag.current) {
      setPos(clamp({ x: drag.current.px + e.clientX - drag.current.x, y: drag.current.py + e.clientY - drag.current.y }));
    }
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (!pointers.current.size) drag.current = null;
  };
  const onWheel = (e: React.WheelEvent) => setZoom((z) => Math.min(4, Math.max(1, z - e.deltaY * 0.0015)));

  const filter = `${LOOKS[look].filter} brightness(${light}%)`.trim();

  const save = async () => {
    if (!img || !file || saving) return;
    setSaving(true);
    try {
      const outW = OUT_W, outH = Math.round(OUT_W / aspect);
      const k = outW / frame.w; // screen px -> output px
      const canvas = document.createElement("canvas");
      canvas.width = outW; canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no canvas");
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, outW, outH);
      ctx.filter = filter || "none";
      const b = base();
      const scale = (b.w / b.iw) * zoom * k; // natural px -> output px
      ctx.translate(outW / 2 + pos.x * k, outH / 2 + pos.y * k);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.scale(scale, scale);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
      if (!blob) throw new Error("Could not save the photo");
      await onSave(new File([blob], "photo.jpg", { type: "image/jpeg" }));
    } finally {
      setSaving(false);
    }
  };

  if (!file || typeof document === "undefined") return null;
  const b = base();

  return createPortal(
    <div className="fixed inset-0 z-[130] flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label={title}>
      <header className="flex items-center justify-between px-3 h-14 shrink-0" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <button onClick={onCancel} disabled={saving} className="h-10 px-3 rounded-full text-[15px] text-white/80 hover:text-white disabled:opacity-40">
          Cancel
        </button>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        <button
          onClick={save}
          disabled={!img || saving}
          className="h-9 min-w-[72px] px-4 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-[14px] font-semibold flex items-center justify-center disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saveLabel}
        </button>
      </header>

      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div
          ref={frameRef}
          className="relative overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing bg-neutral-900"
          style={{ width: frame.w, height: frame.h, borderRadius: round ? "9999px" : 18 }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onWheel={onWheel}
        >
          {src && img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              draggable={false}
              className="absolute left-1/2 top-1/2 max-w-none pointer-events-none"
              style={{
                width: (rot % 180 ? b.h : b.w),
                height: (rot % 180 ? b.w : b.h),
                transform: `translate(-50%,-50%) translate(${pos.x}px,${pos.y}px) rotate(${rot}deg) scale(${zoom})`,
                filter,
              }}
            />
          )}
          {/* thirds grid, like a camera */}
          <div className="pointer-events-none absolute inset-0 opacity-30">
            <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/60" />
            <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/60" />
            <div className="absolute top-1/3 left-0 right-0 h-px bg-white/60" />
            <div className="absolute top-2/3 left-0 right-0 h-px bg-white/60" />
          </div>
          {!img && <Loader2 className="absolute left-1/2 top-1/2 -ml-3 -mt-3 w-6 h-6 animate-spin text-white/60" />}
        </div>
      </div>
      <p className="text-center text-[12px] text-white/45 mt-2">Drag to move · pinch or use the slider to zoom</p>

      <div className="shrink-0 px-4 pt-3 pb-4 space-y-4 max-w-lg w-full mx-auto" style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-3">
          <Minus className="w-4 h-4 text-white/50 shrink-0" />
          <input
            type="range" min={1} max={4} step={0.01} value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="flex-1 accent-[#ff6a2b]"
          />
          <Plus className="w-4 h-4 text-white/50 shrink-0" />
          <button
            onClick={() => setRot((r) => (r + 90) % 360)}
            aria-label="Rotate"
            className="ml-1 h-10 w-10 shrink-0 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center"
          >
            <RotateCw className="w-[18px] h-[18px]" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[12px] text-white/50 w-12 shrink-0">Light</span>
          <input
            type="range" min={70} max={130} step={1} value={light}
            onChange={(e) => setLight(Number(e.target.value))}
            aria-label="Brightness"
            className="flex-1 accent-[#ff6a2b]"
          />
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none]">
          {LOOKS.map((l, i) => (
            <button key={l.name} onClick={() => setLook(i)} aria-label={`Look ${l.name}`} className="shrink-0 flex flex-col items-center gap-1.5">
              <span className={`block h-16 w-16 rounded-xl overflow-hidden ring-2 transition ${look === i ? "ring-[#ff6a2b]" : "ring-transparent"}`}>
                {src && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" className="h-full w-full object-cover" style={{ filter: l.filter || undefined }} />
                )}
              </span>
              <span className={`text-[11px] ${look === i ? "text-white" : "text-white/55"}`}>{l.name}</span>
            </button>
          ))}
        </div>
      </div>

    </div>,
    document.body
  );
}
