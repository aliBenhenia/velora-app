"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Loader2, Plus, Star, Trash2, X, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { useGlobal } from "@/contexts/globalcontext";
import api from "@/lib/api";
import { getImageUrl } from "@/lib/utils";
import PhotoEditor from "@/components/photo/PhotoEditor";

interface Photo {
  id: string | number;
  photo_url: string;
  is_profile_picture?: boolean;
}

interface PhotosGalleryProps {
  photos: Photo[];
  backendUrl: string;
  editable?: boolean;
}

const MAX_PHOTOS = 5;
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function errorText(err: unknown, fallback: string) {
  const e = err as { response?: { data?: { error?: string } } };
  return e?.response?.data?.error || fallback;
}

export default function PhotosGallery({ photos, editable = true }: PhotosGalleryProps) {
  const { fetchProfile } = useGlobal();
  const [editing, setEditing] = useState<File | null>(null);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [menuFor, setMenuFor] = useState<Photo | null>(null);
  const [viewer, setViewer] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Main photo first, then the rest in the order they were added.
  const list = [...photos].sort((a, b) => Number(!!b.is_profile_picture) - Number(!!a.is_profile_picture));
  const canAdd = editable && list.length < MAX_PHOTOS;

  const pick = (f?: File) => {
    if (!f) return;
    if (!ALLOWED.includes(f.type)) return toast("Pick a JPG, PNG, WEBP or GIF photo.");
    if (f.size > MAX_FILE_SIZE) return toast("That photo is over 20 MB. Try a smaller one.");
    setEditing(f);
  };

  const upload = useCallback(async (file: File) => {
    const form = new FormData();
    form.append("galleryPicture", file);
    try {
      await api.post("/profile/add-gallery-picture", form);
      await fetchProfile();
      setEditing(null);
      toast("Photo added");
    } catch (err) {
      toast(errorText(err, "That photo couldn't be added. Try again."));
    }
  }, [fetchProfile]);

  const makeMain = async (p: Photo) => {
    setMenuFor(null);
    setBusyId(p.id);
    try {
      await api.put(`/profile/set-profile-picture/${p.id}`);
      await fetchProfile();
      toast("Main photo updated");
    } catch (err) {
      toast(errorText(err, "Couldn't change your main photo."));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (p: Photo) => {
    setMenuFor(null);
    setBusyId(p.id);
    try {
      if (p.is_profile_picture) await api.delete("/profile/delete-profile-picture");
      else await api.delete(`/profile/delete-gallery-picture/${p.id}`);
      await fetchProfile();
      toast("Photo removed");
    } catch (err) {
      toast(errorText(err, "Couldn't remove that photo."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[15px] font-semibold text-white">Photos</h3>
        {editable && <span className="text-[12px] text-white/45">{list.length} of {MAX_PHOTOS}</span>}
      </div>

      {list.length === 0 && !editable ? (
        <p className="text-sm text-white/50 py-6 text-center">No photos yet.</p>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {list.map((p, i) => (
            <motion.div
              key={p.id}
              layout
              className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-neutral-900"
            >
              <button
                className="absolute inset-0"
                onClick={() => (editable ? setMenuFor(p) : setViewer(i))}
                aria-label={editable ? `Photo ${i + 1} options` : `Open photo ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getImageUrl(p.photo_url)}
                  alt={`Photo ${i + 1}`}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              </button>
              {p.is_profile_picture && (
                <span className="pointer-events-none absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/55 backdrop-blur px-2 py-0.5 text-[11px] font-medium text-white">
                  <Star className="h-3 w-3 fill-current text-amber-300" /> Main
                </span>
              )}
              {busyId === p.id && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <Loader2 className="h-6 w-6 animate-spin text-white" />
                </div>
              )}
            </motion.div>
          ))}

          {canAdd && (
            <button
              onClick={() => input.current?.click()}
              className="aspect-[4/5] rounded-2xl border-2 border-dashed border-white/15 hover:border-[#ff6a2b]/70 hover:bg-white/[0.03] transition flex flex-col items-center justify-center gap-2 text-white/60 hover:text-white"
              aria-label="Add a photo"
            >
              <span className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white shadow-lg">
                <Plus className="h-5 w-5" />
              </span>
              <span className="text-[12px] font-medium">Add photo</span>
            </button>
          )}
        </div>
      )}

      {editable && list.length < 3 && (
        <p className="flex items-center gap-2 text-[12px] text-white/45">
          <ImagePlus className="h-3.5 w-3.5" /> Profiles with 3 or more photos get noticed more. Show your face, a hobby, a place you love.
        </p>
      )}

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }}
      />

      <PhotoEditor
        file={editing}
        aspect={4 / 5}
        title="New photo"
        saveLabel="Add"
        onCancel={() => setEditing(null)}
        onSave={upload}
      />

      <PhotoMenu
        photo={menuFor}
        onClose={() => setMenuFor(null)}
        onView={() => { const i = list.findIndex((x) => x.id === menuFor?.id); setMenuFor(null); setViewer(i); }}
        onMain={() => menuFor && makeMain(menuFor)}
        onDelete={() => menuFor && remove(menuFor)}
      />

      <Viewer photos={list} index={viewer} onIndex={setViewer} />
    </div>
  );
}

function PhotoMenu({ photo, onClose, onView, onMain, onDelete }: {
  photo: Photo | null; onClose: () => void; onView: () => void; onMain: () => void; onDelete: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => setConfirm(false), [photo]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {photo && (
        <motion.div className="fixed inset-0 z-[125] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="w-full sm:w-[380px] rounded-t-3xl sm:rounded-3xl bg-neutral-900 border border-white/10 p-3 pb-[max(12px,env(safe-area-inset-bottom))]"
            initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} onClick={(e) => e.stopPropagation()}
            role="dialog" aria-label="Photo options"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-center gap-3 px-2 pb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={getImageUrl(photo.photo_url)} alt="" className="h-14 w-11 rounded-lg object-cover" />
              <p className="text-[14px] text-white/80">{photo.is_profile_picture ? "This is your main photo" : "What do you want to do?"}</p>
            </div>
            <MenuItem onClick={onView}>View photo</MenuItem>
            {!photo.is_profile_picture && <MenuItem onClick={onMain} icon={<Star className="h-4 w-4" />}>Make main photo</MenuItem>}
            {confirm ? (
              <MenuItem onClick={onDelete} danger icon={<Trash2 className="h-4 w-4" />}>Tap again to remove</MenuItem>
            ) : (
              <MenuItem onClick={() => setConfirm(true)} danger icon={<Trash2 className="h-4 w-4" />}>Remove photo</MenuItem>
            )}
            <button onClick={onClose} className="mt-2 w-full h-12 rounded-2xl bg-white/5 text-[15px] font-medium text-white/80 hover:bg-white/10">Cancel</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function MenuItem({ children, onClick, danger, icon }: { children: React.ReactNode; onClick: () => void; danger?: boolean; icon?: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`w-full h-12 px-4 rounded-2xl flex items-center gap-3 text-[15px] hover:bg-white/5 ${danger ? "text-red-400" : "text-white"}`}>
      {icon}{children}
    </button>
  );
}

function Viewer({ photos, index, onIndex }: { photos: Photo[]; index: number | null; onIndex: (i: number | null) => void }) {
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onIndex(null);
      if (e.key === "ArrowRight") onIndex(Math.min(photos.length - 1, index + 1));
      if (e.key === "ArrowLeft") onIndex(Math.max(0, index - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, photos.length, onIndex]);
  if (typeof document === "undefined") return null;
  const p = index !== null ? photos[index] : null;
  return createPortal(
    <AnimatePresence>
      {p && index !== null && (
        <motion.div className="fixed inset-0 z-[126] bg-black flex items-center justify-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-label="Photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={getImageUrl(p.photo_url)} alt="" className="max-h-full max-w-full object-contain" />
          <button onClick={() => onIndex(null)} aria-label="Close photo"
            className="absolute right-3 top-[max(12px,env(safe-area-inset-top))] h-10 w-10 rounded-full bg-white/10 flex items-center justify-center text-white">
            <X className="h-5 w-5" />
          </button>
          {index > 0 && (
            <button onClick={() => onIndex(index - 1)} aria-label="Previous photo" className="absolute left-2 h-11 w-11 rounded-full bg-white/10 flex items-center justify-center text-white">
              <ChevronLeft />
            </button>
          )}
          {index < photos.length - 1 && (
            <button onClick={() => onIndex(index + 1)} aria-label="Next photo" className="absolute right-2 h-11 w-11 rounded-full bg-white/10 flex items-center justify-center text-white">
              <ChevronRight />
            </button>
          )}
          <div className="absolute bottom-[max(16px,env(safe-area-inset-bottom))] flex gap-1.5">
            {photos.map((x, i) => <span key={x.id} className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-white" : "w-1.5 bg-white/40"}`} />)}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
