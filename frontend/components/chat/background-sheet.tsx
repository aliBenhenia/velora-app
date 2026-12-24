"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ImagePlus, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import {
  ChatBackground, PRESETS, backgroundStyle, getBackground, hasOwnBackground, photoToWallpaper, saveBackground,
} from "@/lib/chatBackground";

interface Props {
  open: boolean;
  onClose: () => void;
  chatId: string;
  name: string;
}

/** Pick a wallpaper for one chat or for all of them. Saved on this device. */
export function BackgroundSheet({ open, onClose, chatId, name }: Props) {
  const [bg, setBg] = useState<ChatBackground>({ kind: "preset", id: "ember" });
  const [allChats, setAllChats] = useState(false);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setBg(getBackground(chatId));
    setAllChats(!hasOwnBackground(chatId));
  }, [open, chatId]);

  const pick = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast("Pick a photo (JPG, PNG or WEBP).");
    setBusy(true);
    try {
      setBg({ kind: "photo", data: await photoToWallpaper(f), dim: 0.45 });
    } catch {
      toast("That photo couldn't be opened. Try another one.");
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const ok = allChats
      ? saveBackground(bg, null) && saveBackground(null, chatId)
      : saveBackground(bg, chatId);
    if (!ok) return toast("Not enough space on this device for that photo. Try a smaller one.");
    toast(allChats ? "Wallpaper set for all chats" : `Wallpaper set for your chat with ${name}`);
    onClose();
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-label="Chat wallpaper"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-neutral-950 border border-white/10 text-white pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-neutral-950/95 backdrop-blur border-b border-white/10">
              <h2 className="text-lg font-semibold">Chat wallpaper</h2>
              <button onClick={onClose} aria-label="Close" className="p-2 -mr-2 rounded-full hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live preview */}
            <div className="px-5 pt-5">
              <div className="h-44 rounded-2xl overflow-hidden border border-white/10 p-4 flex flex-col justify-end gap-2" style={backgroundStyle(bg)}>
                <div className="self-start max-w-[70%] rounded-2xl rounded-bl-md bg-neutral-800/95 px-3 py-2 text-sm">Hey! How was your day? 😊</div>
                <div className="self-end max-w-[70%] rounded-2xl rounded-br-md bg-gradient-to-br from-purple-500 to-pink-500 px-3 py-2 text-sm">Great, tell you over coffee ☕</div>
              </div>
            </div>

            <div className="px-5 pt-5">
              <p className="text-xs uppercase tracking-wider text-white/50 mb-3">Choose</p>
              <div className="grid grid-cols-4 gap-3">
                <button
                  onClick={() => file.current?.click()}
                  className="aspect-[3/4] rounded-xl border border-dashed border-white/25 flex flex-col items-center justify-center gap-1 text-xs text-white/70 hover:bg-white/5"
                >
                  {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
                  Photo
                </button>
                {PRESETS.map((p) => {
                  const active = bg.kind === "preset" && bg.id === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setBg({ kind: "preset", id: p.id })}
                      aria-label={`Wallpaper ${p.name}`}
                      className={`relative aspect-[3/4] rounded-xl border overflow-hidden ${active ? "border-purple-400 ring-2 ring-purple-500/60" : "border-white/10"}`}
                      style={{ background: p.css }}
                    >
                      <span className="absolute bottom-1 inset-x-0 text-[10px] text-white/80">{p.name}</span>
                      {active && <Check className="absolute top-1 right-1 w-4 h-4 text-purple-300" />}
                    </button>
                  );
                })}
                {bg.kind === "photo" && (
                  <div className="relative aspect-[3/4] rounded-xl overflow-hidden border border-purple-400 ring-2 ring-purple-500/60" style={backgroundStyle(bg)}>
                    <Check className="absolute top-1 right-1 w-4 h-4 text-purple-300" />
                  </div>
                )}
              </div>
              <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
            </div>

            {bg.kind === "photo" && (
              <div className="px-5 pt-5">
                <label className="flex items-center justify-between text-sm text-white/80 mb-2">
                  <span>Darken for easier reading</span>
                  <span className="tabular-nums text-white/50">{Math.round(bg.dim * 100)}%</span>
                </label>
                <input
                  type="range" min={0} max={80} value={Math.round(bg.dim * 100)}
                  onChange={(e) => setBg({ ...bg, dim: Number(e.target.value) / 100 })}
                  className="w-full accent-[#ff4d3d]"
                  aria-label="Darken wallpaper"
                />
              </div>
            )}

            <div className="px-5 pt-5">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/5 border border-white/10 text-sm">
                <button onClick={() => setAllChats(false)} className={`py-2 rounded-xl ${!allChats ? "bg-white text-black font-semibold" : "text-white/70"}`}>
                  Only this chat
                </button>
                <button onClick={() => setAllChats(true)} className={`py-2 rounded-xl ${allChats ? "bg-white text-black font-semibold" : "text-white/70"}`}>
                  All chats
                </button>
              </div>
            </div>

            <div className="px-5 pt-5 flex gap-3">
              <button onClick={onClose} className="flex-1 h-12 rounded-2xl border border-white/15 hover:bg-white/5">Cancel</button>
              <button onClick={save} className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-500 font-semibold">Set wallpaper</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
