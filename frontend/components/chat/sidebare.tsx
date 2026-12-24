import React from 'react';
import { Search, X } from 'lucide-react';
import { ConversationMeta, User } from '@/types/chat.types';
import { UserList } from './user-list';

interface ChatSidebarProps {
  currentUserId: string;
  users: User[];
  selectedUserId: string | null;
  searchTerm: string;
  soundEnabled?: boolean;
  isMobile: boolean;
  onSelectUser: (userId: string) => void;
  onToggleSound?: () => void;
  onCloseSidebar?: () => void;
  onSearchChange: (term: string) => void;
  conversationMeta: Record<string, ConversationMeta>;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  currentUserId, users, selectedUserId, searchTerm, onSelectUser, onSearchChange, conversationMeta, isMobile,
}) => {
  const unread = Object.values(conversationMeta).reduce((n, m) => n + (m?.unreadCount || 0), 0);
  return (
    <>
      <div className={`${isMobile ? 'px-1 pt-3' : 'px-5 pt-5'} pb-3`}>
        <div className="flex items-end justify-between mb-3">
          <h1 className="text-[28px] leading-none font-bold text-white tracking-tight">Chats</h1>
          {unread > 0 && (
            <span className="text-xs font-semibold text-purple-300">{unread > 99 ? '99+' : unread} unread</span>
          )}
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 w-4 h-4" />
          <input
            type="search"
            placeholder="Search"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search chats"
            className="w-full h-10 pl-10 pr-9 rounded-full bg-white/[0.07] text-[15px] text-white placeholder:text-white/40 focus:outline-none focus:bg-white/10 focus:ring-1 focus:ring-white/20"
          />
          {searchTerm && (
            <button onClick={() => onSearchChange('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-white/50 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
        <UserList
          users={users}
          selectedUserId={selectedUserId}
          searchTerm={searchTerm}
          onSelectUser={onSelectUser}
          conversationMeta={conversationMeta}
          currentUserId={currentUserId}
          compact={isMobile}
        />
      </div>
    </>
  );
};
