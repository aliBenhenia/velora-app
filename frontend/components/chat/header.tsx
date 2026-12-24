import { User } from "@/types/chat.types";
import { ChevronLeft, Image as ImageIcon, MoreVertical, Phone, UserRound, Video } from "lucide-react";
import { useCall } from "@/components/call/CallProvider";
import { AnimatePresence, motion } from 'framer-motion';
import { useUserStatus } from "@/contexts/WebSocketContext";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { lastSeenLabel } from "@/lib/chatTime";
import { Avatar } from "./user-list";

interface ChatHeaderProps {
  user: User | null;
  isConnected?: boolean;
  totalMessages?: number;
  typingUsers: Set<string>;
  isMobile: boolean;
  onBack: () => void;
  onWallpaper: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onToggleSidebar?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({ user, typingUsers, isMobile, onBack, onWallpaper }) => {
  const { isOnline, lastSeen } = useUserStatus(user?.id || '');
  const router = useRouter();
  const { startCall, inCall } = useCall();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setMenu(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menu]);

  if (!user) return null;
  const name = user.first_name || user.username;
  const typing = typingUsers.has(user.id);
  const status = typing ? 'typing…' : isOnline ? 'online' : lastSeenLabel(lastSeen || user.last_seen);
  const peer = { id: user.id, name, photo: user.profile_photo };
  const btn = "h-10 w-10 flex items-center justify-center rounded-full text-white/85 hover:text-white hover:bg-white/10 disabled:opacity-35 transition-colors";

  return (
    <header className={`shrink-0 z-30 flex items-center gap-2 border-b border-white/10 bg-black/70 backdrop-blur-xl ${isMobile ? 'px-1.5 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]' : 'px-4 py-3'}`}>
      <button onClick={onBack} aria-label="Back to chats" className={`${btn} ${isMobile ? '' : 'md:hidden'}`}>
        <ChevronLeft className="w-6 h-6" />
      </button>
      <button onClick={() => router.push(`/profile/${user.username}`)} className="flex items-center gap-3 min-w-0 flex-1 text-left" aria-label={`Open ${name}'s profile`}>
        <Avatar user={user} size={isMobile ? 40 : 44} online={isOnline} />
        <div className="min-w-0">
          <h2 className="text-white font-semibold text-[16px] leading-tight truncate">{name}</h2>
          <AnimatePresence mode="wait">
            <motion.p
              key={status}
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`text-xs truncate ${typing || isOnline ? 'text-emerald-400' : 'text-white/50'}`}
            >
              {status || ' '}
            </motion.p>
          </AnimatePresence>
        </div>
      </button>

      {!user.is_blocked && (
        <>
          <button className={btn} onClick={() => startCall(peer, true)} disabled={inCall} aria-label={`Video call ${name}`} title="Video call">
            <Video className="w-[22px] h-[22px]" />
          </button>
          <button className={btn} onClick={() => startCall(peer, false)} disabled={inCall} aria-label={`Voice call ${name}`} title="Voice call">
            <Phone className="w-5 h-5" />
          </button>
        </>
      )}
      <div className="relative" ref={menuRef}>
        <button className={btn} onClick={() => setMenu((v) => !v)} aria-label="More options" aria-expanded={menu}>
          <MoreVertical className="w-5 h-5" />
        </button>
        <AnimatePresence>
          {menu && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute right-0 top-12 w-52 py-1.5 rounded-2xl bg-neutral-900 border border-white/10 shadow-2xl z-50 origin-top-right"
            >
              <button onClick={() => { setMenu(false); router.push(`/profile/${user.username}`); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white hover:bg-white/5">
                <UserRound className="w-4 h-4 text-white/60" /> View profile
              </button>
              <button onClick={() => { setMenu(false); onWallpaper(); }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white hover:bg-white/5">
                <ImageIcon className="w-4 h-4 text-white/60" /> Chat wallpaper
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
