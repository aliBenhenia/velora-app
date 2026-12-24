"use client";

import React, { useRef, useState } from "react";
import { Camera, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { useGlobal } from "@/contexts/globalcontext";
import { getImageUrl } from "@/lib/utils";
import PhotoEditor from "@/components/photo/PhotoEditor";

interface Photo {
  id: string | number;
  photo_url: string;
  is_profile_picture: boolean;
}

interface ProfilePictureUploaderProps {
  photos: Photo[];
  size?: number;
  onUpdated?: () => void;
  editable?: boolean;
}

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** The round profile photo. On your own profile, the camera badge changes it. */
const ProfilePictureUploader: React.FC<ProfilePictureUploaderProps> = ({ photos, size = 192, onUpdated, editable = true }) => {
  const { fetchProfile } = useGlobal();
  const [editing, setEditing] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const main = photos.find((p) => p.is_profile_picture);

  const pick = (f?: File) => {
    if (!f) return;
    if (!ALLOWED.includes(f.type)) return toast("Pick a JPG, PNG, WEBP or GIF photo.");
    if (f.size > 20 * 1024 * 1024) return toast("That photo is over 20 MB. Try a smaller one.");
    setEditing(f);
  };

  const save = async (file: File) => {
    const form = new FormData();
    form.append("profilePicture", file);
    setBusy(true);
    try {
      await api.put("profile/update-profile-picture", form);
      await fetchProfile();
      onUpdated?.();
      setEditing(null);
      toast("Profile photo updated");
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } } };
      toast(e?.response?.data?.error || "That photo couldn't be saved. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="h-full w-full rounded-full p-[3px] bg-gradient-to-br from-purple-500 to-pink-500 shadow-[0_10px_40px_-10px_rgba(255,77,61,0.55)]">
        <div className="h-full w-full rounded-full overflow-hidden bg-neutral-900 ring-4 ring-black">
          {main ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={getImageUrl(main.photo_url)} alt="Profile photo" className="h-full w-full object-cover" />
          ) : (
            <button
              type="button"
              disabled={!editable}
              onClick={() => input.current?.click()}
              className="h-full w-full flex flex-col items-center justify-center gap-1 text-white/45"
            >
              <User style={{ width: size * 0.32, height: size * 0.32 }} />
              {editable && <span className="text-[12px] font-medium">Add a photo</span>}
            </button>
          )}
          {busy && (
            <div className="absolute inset-0 rounded-full flex items-center justify-center bg-black/50">
              <Loader2 className="h-7 w-7 animate-spin text-white" />
            </div>
          )}
        </div>
      </div>

      {editable && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label="Change profile photo"
          className="absolute bottom-[6%] right-[6%] h-11 w-11 rounded-full bg-white text-black flex items-center justify-center shadow-lg ring-4 ring-black hover:scale-105 transition"
        >
          <Camera className="h-5 w-5" />
        </button>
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
        aspect={1}
        round
        title="Profile photo"
        onCancel={() => setEditing(null)}
        onSave={save}
      />
    </div>
  );
};

export default ProfilePictureUploader;
