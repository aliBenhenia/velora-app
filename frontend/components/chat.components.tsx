import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useVisualViewport } from '@/lib/useViewport';

interface ChatLayoutProps {
  sidebar: React.ReactNode;
  content: React.ReactNode;
  isMobile: boolean;
  hasConversation: boolean;
  /** Wallpaper for the open conversation */
  background?: React.CSSProperties;
}

/**
 * Desktop: chats on the left, the conversation on the right.
 * Phone: the list, or the open conversation full screen (like WhatsApp), sized to the space above
 * the keyboard so the message bar is always visible while typing.
 */
export const ChatLayout: React.FC<ChatLayoutProps> = ({ sidebar, content, isMobile, hasConversation, background }) => {
  const viewport = useVisualViewport();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (isMobile) {
    if (!hasConversation) {
      return <div className="h-full flex flex-col overflow-hidden">{sidebar}</div>;
    }
    if (!mounted) return null;
    // Rendered at the page root, above the app's top bar and tab bar.
    return createPortal(
      <div
        className="fixed inset-x-0 top-0 z-[60] flex flex-col bg-black overflow-hidden"
        style={{ height: viewport ? `${viewport.height}px` : '100dvh', transform: viewport ? `translateY(${viewport.top}px)` : undefined, ...background }}
      >
        {content}
      </div>,
      document.body
    );
  }

  return (
    <div className="h-full py-3">
      <div className="h-full flex overflow-hidden rounded-3xl border border-white/10 bg-neutral-950/80 backdrop-blur-xl shadow-2xl">
        <aside className="w-[340px] lg:w-[380px] shrink-0 border-r border-white/10 flex flex-col">{sidebar}</aside>
        <section className="flex-1 min-w-0 flex flex-col relative" style={hasConversation ? background : undefined}>
          {content}
        </section>
      </div>
    </div>
  );
};
