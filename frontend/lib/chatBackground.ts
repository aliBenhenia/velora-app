/**
 * Chat wallpapers, saved on this device only (like WhatsApp). A chat can have its own picture,
 * otherwise the default one is used.
 */
export type ChatBackground =
  | { kind: "preset"; id: string }
  | { kind: "photo"; data: string; dim: number };

export const PRESETS: { id: string; name: string; css: string }[] = [
  { id: "ember", name: "Ember", css: "radial-gradient(120% 80% at 50% 0%, rgba(255,77,61,0.16), transparent 60%), #070707" },
  { id: "night", name: "Night", css: "radial-gradient(90% 60% at 80% 10%, rgba(64,92,255,0.18), transparent 60%), radial-gradient(70% 50% at 10% 90%, rgba(255,143,26,0.10), transparent 60%), #06070b" },
  { id: "dots", name: "Dots", css: "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1.5px) 0 0/22px 22px, #0b0b0c" },
  { id: "sunset", name: "Sunset", css: "linear-gradient(160deg, #2a0f0a 0%, #120708 45%, #07070a 100%)" },
  { id: "forest", name: "Forest", css: "linear-gradient(170deg, #0b1a14 0%, #070c0a 60%, #050505 100%)" },
  { id: "plain", name: "Plain", css: "#000" },
];

const KEY = "velora:chat-bg";
type Store = { default?: ChatBackground; chats?: Record<string, ChatBackground> };

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Store;
  } catch {
    return {};
  }
}

export function getBackground(chatId?: string | null): ChatBackground {
  const s = read();
  return (chatId && s.chats?.[chatId]) || s.default || { kind: "preset", id: "ember" };
}

export function hasOwnBackground(chatId: string): boolean {
  return Boolean(read().chats?.[chatId]);
}

/** Returns false when the browser has no room left to save the picture. */
export function saveBackground(bg: ChatBackground | null, chatId: string | null): boolean {
  const s = read();
  if (chatId) {
    s.chats = { ...(s.chats || {}) };
    if (bg) s.chats[chatId] = bg;
    else delete s.chats[chatId];
  } else {
    s.default = bg || undefined;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event("velora:chat-bg"));
    return true;
  } catch {
    return false;
  }
}

export function backgroundStyle(bg: ChatBackground): React.CSSProperties {
  if (bg.kind === "photo") {
    const d = Math.min(Math.max(bg.dim, 0), 0.85);
    return {
      backgroundImage: `linear-gradient(rgba(0,0,0,${d}), rgba(0,0,0,${d})), url(${bg.data})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  const preset = PRESETS.find((p) => p.id === bg.id) || PRESETS[0];
  return { background: preset.css };
}

/** Shrinks a picked photo so it fits in the browser's storage (about 200-400 KB). */
export async function photoToWallpaper(file: File, max = 1400): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(url);
  }
}
