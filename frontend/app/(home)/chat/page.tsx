"use client"

import { Loader2 } from 'lucide-react';
import { useChat } from '@/contexts/ChatContext';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { ChatLayout } from '@/components/chat.components';
import { ChatHeader, ChatEmptyState, ChatMessages, ChatSidebar, ChatInput } from '@/components/chat/exports';
import { BackgroundSheet } from '@/components/chat/background-sheet';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ChatService } from '@/services/chat.services';
import { backgroundStyle, getBackground } from '@/lib/chatBackground';

export default function ChatPage() {
  const {
    state,
    selectUser,
    sendMessage,
    loadMoreMessages,
    handleTyping,
    toggleSound,
    closeConversation,
    setSearchTerm,
    setNewMessage,
    refs,
  } = useChat();

  const { isConnected } = useWebSocket();
  const searchParams = useSearchParams();
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [wallpaper, setWallpaper] = useState<React.CSSProperties | undefined>(undefined);

  const selectedUser = state.users.find(user => user.id === state.selectedUserId);

  // Wallpaper for the open chat (saved on this device), updated when it changes.
  useEffect(() => {
    const load = () => setWallpaper(backgroundStyle(getBackground(state.selectedUserId)));
    load();
    window.addEventListener('velora:chat-bg', load);
    return () => window.removeEventListener('velora:chat-bg', load);
  }, [state.selectedUserId]);

  // The phone's back button closes the chat instead of leaving the page.
  const pushed = useRef(false);
  useEffect(() => {
    if (!state.isMobile || !state.selectedUserId) return;
    if (!pushed.current) {
      window.history.pushState({ ...window.history.state, veloraChat: true }, '');
      pushed.current = true;
    }
    const onPop = () => {
      pushed.current = false;
      closeConversation();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [state.isMobile, state.selectedUserId, closeConversation]);

  // The on-screen back button closes the chat right away; the extra history entry is
  // swapped back so the phone's own back button still leaves the page as usual.
  const goBack = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.replaceState({ ...window.history.state, veloraChat: false }, '');
    }
    closeConversation();
  }, [closeConversation]);

  // The saved message comes back through the live connection, like any other message.
  const sendVoice = useCallback(async (recording: Blob, seconds: number) => {
    if (!state.selectedUserId) return;
    try {
      await ChatService.getInstance().sendVoice(state.selectedUserId, recording, seconds);
    } catch (error: any) {
      toast(error?.response?.data?.error || 'Could not send the voice message.');
      throw error;
    }
  }, [state.selectedUserId]);

  useEffect(() => {
    const userId = searchParams?.get('id');
    if (userId && !state.selectedUserId) {
      selectUser(userId);
    }
  }, [searchParams, state.selectedUserId, selectUser]);

  if (state.loading && !state.users.length) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-white/70">
          <Loader2 className="w-7 h-7 text-white animate-spin" />
          Loading your chats…
        </div>
      </div>
    );
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // On phones Enter adds a new line; the send button sends (like WhatsApp).
    if (e.key === 'Enter' && !e.shiftKey && !state.isMobile) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      <ChatLayout
        isMobile={state.isMobile}
        hasConversation={Boolean(selectedUser)}
        background={wallpaper}
        sidebar={
          <ChatSidebar
            currentUserId={state.currentUserId}
            users={state.users}
            selectedUserId={state.selectedUserId}
            searchTerm={state.searchTerm}
            soundEnabled={state.soundEnabled}
            isMobile={state.isMobile}
            onSelectUser={selectUser}
            onToggleSound={toggleSound}
            onSearchChange={setSearchTerm}
            conversationMeta={state.conversationMeta}
          />
        }
        content={
          selectedUser ? (
            <>
              <ChatHeader
                user={selectedUser}
                isConnected={isConnected}
                totalMessages={state.totalMessages}
                typingUsers={state.typingUsers}
                isMobile={state.isMobile}
                onBack={goBack}
                onWallpaper={() => setWallpaperOpen(true)}
              />
              <ChatMessages
                messages={state.messages}
                currentUserId={state.currentUserId}
                loadingMore={state.loadingMore}
                hasMoreMessages={state.hasMoreMessages}
                onLoadMore={loadMoreMessages}
                loadMoreTriggerRef={refs.loadMoreTriggerRef}
                messagesEndRef={refs.messagesEndRef}
                emptyName={selectedUser.first_name || selectedUser.username}
              />
              <ChatInput
                value={state.newMessage}
                onChange={setNewMessage}
                onSend={sendMessage}
                onSendVoice={sendVoice}
                onTyping={handleTyping}
                onKeyDown={handleKeyDown}
                disabled={!selectedUser || state.sending}
                sending={state.sending}
                textareaRef={refs.textareaRef}
                is_blocked={selectedUser?.is_blocked}
              />
            </>
          ) : (
            <ChatEmptyState />
          )
        }
      />
      {selectedUser && (
        <BackgroundSheet
          open={wallpaperOpen}
          onClose={() => setWallpaperOpen(false)}
          chatId={selectedUser.id}
          name={selectedUser.first_name || selectedUser.username}
        />
      )}
    </>
  );
}
