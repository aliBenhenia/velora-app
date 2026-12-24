import { describeMessage } from '@/lib/voice';
import { listTime } from '@/lib/chatTime';
import { ConversationMeta, User } from "@/types/chat.types";
import { useUserStatus } from "@/contexts/WebSocketContext";
import { HeartHandshake } from "lucide-react";
import Link from "next/link";
import { memo } from "react";

const displayName = (u: User) => u.first_name || u.username;

export const Avatar = ({ user, size = 52, online = false, ring = false }: { user: User; size?: number; online?: boolean; ring?: boolean }) => (
  <div className="relative shrink-0" style={{ width: size, height: size }}>
    <div className={`w-full h-full rounded-full ${ring ? 'p-[2.5px] bg-gradient-to-tr from-purple-500 via-pink-500 to-amber-300' : ''}`}>
      <div className={`w-full h-full rounded-full overflow-hidden bg-neutral-800 flex items-center justify-center text-white font-semibold ${ring ? 'border-[2.5px] border-black' : ''}`}>
        {user.profile_photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.profile_photo} alt="" className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <span style={{ fontSize: size * 0.38 }}>{displayName(user).charAt(0).toUpperCase()}</span>
        )}
      </div>
    </div>
    {online && (
      <span aria-label="Online" className="absolute bottom-[2px] right-[2px] rounded-full bg-emerald-500 border-[2.5px] border-black" style={{ width: size * 0.27, height: size * 0.27 }} />
    )}
  </div>
);

const MatchBubble = ({ user, onSelect }: { user: User; onSelect: () => void }) => {
  const { isOnline } = useUserStatus(user.id);
  return (
    <button onClick={onSelect} className="flex flex-col items-center gap-1.5 w-[72px] shrink-0" aria-label={`Message ${displayName(user)}`}>
      <Avatar user={user} size={64} online={isOnline} ring />
      <span className="text-xs text-white/85 truncate w-full text-center">{displayName(user)}</span>
    </button>
  );
};

export const UserItem = memo(({ user, isSelected, onSelect, meta, currentUserId }: {
  user: User; isSelected: boolean; onSelect: () => void; meta?: ConversationMeta; currentUserId?: string;
}) => {
  const { isOnline } = useUserStatus(user.id);
  const last = meta?.lastMessage;
  const unread = meta?.unreadCount || 0;
  return (
    <button
      onClick={onSelect}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-left transition-colors ${isSelected ? 'bg-white/[0.09]' : 'hover:bg-white/[0.05] active:bg-white/[0.08]'}`}
    >
      <Avatar user={user} online={isOnline} />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className={`truncate text-[15px] ${unread ? 'font-bold text-white' : 'font-semibold text-white/95'}`}>{displayName(user)}</h3>
          <span className={`shrink-0 text-xs ${unread ? 'text-purple-300 font-semibold' : 'text-white/40'}`}>{listTime(last?.timestamp)}</span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className={`truncate text-sm ${unread ? 'text-white font-medium' : 'text-white/55'}`}>
            {last ? `${last.senderId === currentUserId ? 'You: ' : ''}${describeMessage(last.content)}` : 'New match · say hello 👋'}
          </p>
          {unread > 0 && (
            <span className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[11px] font-bold flex items-center justify-center">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </div>
      </div>
    </button>
  );
});
UserItem.displayName = 'UserItem';

interface UserListProps {
  users: User[];
  selectedUserId: string | null;
  searchTerm: string;
  onSelectUser: (userId: string) => void;
  conversationMeta: Record<string, ConversationMeta>;
  currentUserId: string;
  compact?: boolean;
}

/** New matches as a row of round photos on top, then conversations, newest first. */
export const UserList: React.FC<UserListProps> = ({ users, selectedUserId, searchTerm, onSelectUser, conversationMeta, currentUserId, compact }) => {
  const q = searchTerm.trim().toLowerCase();
  const filtered = users.filter((u) => `${u.username} ${u.first_name ?? ''} ${u.last_name ?? ''}`.toLowerCase().includes(q));
  const lastAt = (u: User) => new Date(conversationMeta[u.id]?.lastMessage?.timestamp || 0).getTime();
  const fresh = filtered.filter((u) => !conversationMeta[u.id]?.lastMessage);
  const talking = filtered.filter((u) => conversationMeta[u.id]?.lastMessage).sort((a, b) => lastAt(b) - lastAt(a));

  if (users.length === 0) {
    return (
      <div className="px-8 py-16 text-center text-white/70">
        <div className="mx-auto mb-5 w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
          <HeartHandshake className="w-8 h-8 text-purple-300" />
        </div>
        <p className="font-semibold text-white">No connections yet</p>
        <p className="text-sm mt-1">When you and another student both tap Connect, you can chat here.</p>
        <Link href="/discover" className="inline-block mt-5 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-sm font-semibold text-white">
          Start discovering
        </Link>
      </div>
    );
  }
  if (filtered.length === 0) return <p className="px-6 py-10 text-center text-white/50 text-sm">No one called &ldquo;{searchTerm}&rdquo;</p>;

  return (
    <div className={compact ? 'pb-4' : 'px-2 pb-4'}>
      {fresh.length > 0 && !q && (
        <div className="pb-2">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-white/45">New connections</p>
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-2 pb-1">
            {fresh.map((u) => <MatchBubble key={u.id} user={u} onSelect={() => onSelectUser(u.id)} />)}
          </div>
        </div>
      )}
      {talking.length > 0 && <p className="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider text-white/45">Messages</p>}
      {(q ? filtered : talking).map((u) => (
        <UserItem key={u.id} user={u} isSelected={selectedUserId === u.id} onSelect={() => onSelectUser(u.id)} meta={conversationMeta[u.id]} currentUserId={currentUserId} />
      ))}
      {!q && talking.length === 0 && (
        <p className="px-6 py-8 text-center text-sm text-white/50">Tap a new connection above to send the first message.</p>
      )}
    </div>
  );
};
