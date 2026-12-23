"use client"

import { Loader2 } from 'lucide-react';
import { useChat } from '@/contexts/ChatContext';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { ChatLayout } from '@/components/chat.components';
import { ChatHeader, ChatEmptyState, ChatMessages, ChatSidebar, ChatInput } from '@/components/chat/exports';
import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { ChatService } from '@/services/chat.services';

export default function ChatPage() {
  const {
    state,
    selectUser,
    sendMessage,
    loadMoreMessages,
    handleTyping,
    toggleSound,
    toggleSidebar,
    setSearchTerm,
    setNewMessage,
    refs,
  } = useChat();

  const { isConnected } = useWebSocket();
  const searchParams = useSearchParams();

  const selectedUser = state.users.find(user => user.id === state.selectedUserId);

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

  if (state.loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
          <div className="text-white text-xl">Loading your conversations…</div>
        </div>
      </div>
    );
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <ChatLayout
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
          onCloseSidebar={toggleSidebar}
          onSearchChange={setSearchTerm}
          conversationMeta={state.conversationMeta}
        />
      }
      content={
        selectedUser ? (
          <>
            <ChatHeader
              user={selectedUser || null}
              isConnected={isConnected}
              totalMessages={state.totalMessages}
              typingUsers={state.typingUsers}
              isMobile={state.isMobile}
              soundEnabled={state.soundEnabled}
              onToggleSound={toggleSound}
              onToggleSidebar={toggleSidebar}
            />
            <ChatMessages
              messages={state.messages}
              currentUserId={state.currentUserId}
              loadingMore={state.loadingMore}
              hasMoreMessages={state.hasMoreMessages}
              onLoadMore={loadMoreMessages}
              loadMoreTriggerRef={refs.loadMoreTriggerRef}
              messagesEndRef={refs.messagesEndRef}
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
          <ChatEmptyState
            isMobile={state.isMobile}
            sidebarOpen={state.sidebarOpen}
            onOpenSidebar={toggleSidebar}
          />
        )
      }
      isMobile={state.isMobile}
      sidebarOpen={state.sidebarOpen}
      onToggleSidebar={toggleSidebar}
    />
  );
}
