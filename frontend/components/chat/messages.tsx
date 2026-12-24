import { Message } from "@/types/chat.types";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CheckCheck, ChevronDown, Clock, Loader2 } from "lucide-react";
import { Fragment, memo, useState } from "react";
import { parseVoice } from "@/lib/voice";
import { dayLabel, timeOnly } from "@/lib/chatTime";
import { VoiceBubble } from "./voice-bubble";

interface MessageBubbleProps {
  message: Message;
  currentUserId: string;
  /** First and last of a run of messages from the same person, like WhatsApp */
  first: boolean;
  last: boolean;
}

/** One emoji on its own is shown big, without a bubble. */
const isBigEmoji = (s: string) => s.length <= 8 && /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\u200d|\ufe0f|\s)+$/u.test(s.trim()) && /\p{Extended_Pictographic}/u.test(s);

export const MessageBubble: React.FC<MessageBubbleProps> = memo(({ message, currentUserId, first, last }) => {
  const mine = message.senderId === currentUserId;
  const voice = parseVoice(message.content);
  const big = !voice && isBigEmoji(message.content);
  const ticks = mine && (
    message.isSending ? <Clock className="w-3 h-3" />
      : message.read ? <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
      : <Check className="w-3.5 h-3.5" />
  );

  const corner = mine
    ? `${first ? 'rounded-tr-2xl' : 'rounded-tr-md'} ${last ? 'rounded-br-md' : 'rounded-br-md'}`
    : `${first ? 'rounded-tl-2xl' : 'rounded-tl-md'} ${last ? 'rounded-bl-md' : 'rounded-bl-md'}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={`flex ${mine ? "justify-end" : "justify-start"} ${last ? "mb-2.5" : "mb-[3px]"}`}
    >
      {big ? (
        <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
          <span className="text-5xl leading-tight">{message.content}</span>
          <span className="flex items-center gap-1 text-[11px] text-white/55 px-1">{timeOnly(message.timestamp)}{ticks}</span>
        </div>
      ) : (
        <div
          className={`relative max-w-[78%] sm:max-w-[65%] rounded-2xl ${corner} shadow-sm ${
            mine ? "bg-gradient-to-br from-purple-500 to-pink-500 text-white" : "bg-neutral-800/95 text-white"
          } ${message.isSending ? "opacity-80" : ""} ${voice ? "px-2.5 py-2" : "px-3 pt-1.5 pb-1.5"}`}
        >
          {voice ? (
            <VoiceBubble url={voice.url} seconds={voice.seconds} mine={mine} />
          ) : (
            <p className="text-[15px] leading-snug whitespace-pre-wrap break-words">
              {message.content}
              {/* room for the time, so it never overlaps the last word */}
              <span className={`inline-block ${mine ? "w-[78px]" : "w-[60px]"}`} aria-hidden />
            </p>
          )}
          <span className={`absolute bottom-1 right-2 flex items-center gap-1 text-[11px] leading-none ${mine ? "text-white/75" : "text-white/45"}`}>
            {timeOnly(message.timestamp)}
            {ticks}
          </span>
        </div>
      )}
    </motion.div>
  );
});
MessageBubble.displayName = "MessageBubble";

interface ChatMessagesProps {
  messages: Message[];
  currentUserId: string;
  loadingMore: boolean;
  hasMoreMessages: boolean;
  onLoadMore: () => void;
  loadMoreTriggerRef: React.RefObject<HTMLDivElement | null>;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  emptyName?: string;
}

const day = (ts: string) => new Date(ts).toDateString();

export const ChatMessages: React.FC<ChatMessagesProps> = ({
  messages, currentUserId, loadingMore, hasMoreMessages, onLoadMore, loadMoreTriggerRef, messagesEndRef, emptyName,
}) => {
  const [away, setAway] = useState(false);
  return (
    <div className="relative flex-1 min-h-0">
      <div
        className="absolute inset-0 overflow-y-auto overscroll-contain px-3 sm:px-6 pt-3 no-scrollbar"
        onScroll={(e) => {
          const el = e.currentTarget;
          setAway(el.scrollHeight - el.scrollTop - el.clientHeight > 400);
        }}
      >
        {hasMoreMessages && (
          <div ref={loadMoreTriggerRef} className="flex justify-center py-3">
            {loadingMore ? (
              <Loader2 className="w-5 h-5 animate-spin text-white/60" />
            ) : (
              <button onClick={onLoadMore} className="px-4 py-1.5 rounded-full bg-black/50 backdrop-blur text-white/80 text-xs border border-white/10">
                Load earlier messages
              </button>
            )}
          </div>
        )}

        {messages.length === 0 && !hasMoreMessages && (
          <div className="flex flex-col items-center text-center mt-16 px-6">
            <div className="text-5xl mb-3">👋</div>
            <p className="text-white font-semibold">You&apos;re connected{emptyName ? ` with ${emptyName}` : ''}! Say hi 👋</p>
            <p className="text-white/60 text-sm mt-1">Say hi, ask about something on their profile, or send a voice note.</p>
          </div>
        )}

        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const newDay = !prev || day(prev.timestamp) !== day(m.timestamp);
          const first = newDay || prev.senderId !== m.senderId;
          const last = !next || next.senderId !== m.senderId || day(next.timestamp) !== day(m.timestamp);
          return (
            <Fragment key={m.id}>
              {newDay && (
                <div className="flex justify-center my-3 sticky top-1 z-10">
                  <span className="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-[11px] font-medium text-white/80 border border-white/10">
                    {dayLabel(m.timestamp)}
                  </span>
                </div>
              )}
              <MessageBubble message={m} currentUserId={currentUserId} first={first} last={last} />
            </Fragment>
          );
        })}
        <div ref={messagesEndRef} className="h-2" />
      </div>

      <AnimatePresence>
        {away && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
            aria-label="Scroll to the latest message"
            className="absolute right-4 bottom-3 h-10 w-10 rounded-full bg-neutral-900/95 border border-white/15 text-white flex items-center justify-center shadow-xl"
          >
            <ChevronDown className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
