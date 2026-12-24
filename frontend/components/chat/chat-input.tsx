import { AnimatePresence, motion } from 'framer-motion';
import { Mic, Send, Smile, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatSeconds } from '@/lib/voice';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onSendVoice?: (recording: Blob, seconds: number) => Promise<void>;
  onTyping: (isTyping: boolean) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  disabled: boolean;
  sending: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  is_blocked?: boolean;
}

const EMOJIS = [
  '😀', '😂', '🥲', '😊', '😍', '🥰', '😘', '😉', '😎', '🤗', '🤔', '😅',
  '😏', '🙈', '😴', '🥺', '😢', '😭', '😡', '🤯', '🥳', '😇', '🤭', '🫶',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔', '💕', '🔥', '✨', '🌹',
  '👍', '👎', '👏', '🙏', '💪', '👋', '🤝', '👀', '💯', '🎉', '☕', '🍕',
];

const MAX_SECONDS = 120;

function pickMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const type of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export const ChatInput: React.FC<ChatInputProps> = ({
  value,
  onChange,
  onSend,
  onSendVoice,
  onTyping,
  onKeyDown,
  disabled,
  sending,
  textareaRef,
  is_blocked,
}) => {
  const [showEmojis, setShowEmojis] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [micError, setMicError] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const cancelled = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const emojiBox = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showEmojis) return;
    const close = (e: MouseEvent) => {
      if (emojiBox.current && !emojiBox.current.contains(e.target as Node)) setShowEmojis(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [showEmojis]);

  // Back to one line after a message is sent.
  useEffect(() => {
    if (!value && textareaRef.current) textareaRef.current.style.height = '';
  }, [value, textareaRef]);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
    recorder.current?.stream.getTracks().forEach((t) => t.stop());
  }, []);

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + emoji + value.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const stopTracks = () => recorder.current?.stream.getTracks().forEach((t) => t.stop());

  const startRecording = async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Voice messages are not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime();
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunks.current = [];
      cancelled.current = false;
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = async () => {
        stopTracks();
        if (timer.current) clearInterval(timer.current);
        setRecording(false);
        const length = (Date.now() - startedAt.current) / 1000;
        if (cancelled.current || length < 1 || !onSendVoice) return;
        setUploading(true);
        try {
          await onSendVoice(new Blob(chunks.current, { type: rec.mimeType || 'audio/webm' }), Math.min(length, MAX_SECONDS));
        } catch {
          setMicError('Could not send the voice message. Try again.');
        } finally {
          setUploading(false);
        }
      };
      recorder.current = rec;
      startedAt.current = Date.now();
      setSeconds(0);
      rec.start();
      setRecording(true);
      timer.current = setInterval(() => {
        const s = Math.floor((Date.now() - startedAt.current) / 1000);
        setSeconds(s);
        if (s >= MAX_SECONDS) rec.stop();
      }, 250);
    } catch {
      setMicError('Allow the microphone to record a voice message.');
    }
  };

  const finish = (cancel: boolean) => {
    cancelled.current = cancel;
    if (recorder.current?.state === 'recording') recorder.current.stop();
  };

  if (is_blocked) {
    return (
      <div className="shrink-0 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-black/70 backdrop-blur-xl border-t border-white/10 text-center text-sm text-white/60">
        You can&apos;t message each other anymore.
      </div>
    );
  }

  const round = 'h-11 w-11 shrink-0 rounded-full flex items-center justify-center transition-colors disabled:opacity-40';
  const hasText = Boolean(value.trim());

  return (
    <div className="shrink-0 px-2 sm:px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-black/80 to-black/40 backdrop-blur-xl border-t border-white/10">
      {recording ? (
        <div className="flex gap-2 items-center">
          <button onClick={() => finish(true)} aria-label="Delete recording" className={`${round} text-white/70 hover:text-red-400 hover:bg-white/10`}>
            <Trash2 className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0 flex items-center gap-3 px-4 h-11 rounded-full bg-white/10 text-white">
            <span className="w-2.5 h-2.5 shrink-0 rounded-full bg-red-500 animate-pulse" />
            <span className="tabular-nums shrink-0">{formatSeconds(seconds)}</span>
            <span className="text-white/50 text-sm truncate">Recording…</span>
          </div>
          <motion.button
            aria-label="Send voice message"
            onClick={() => finish(false)}
            whileTap={{ scale: 0.92 }}
            className={`${round} bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg`}
          >
            <Send className="w-5 h-5 -ml-0.5" />
          </motion.button>
        </div>
      ) : (
        <div className="flex gap-2 items-end relative" ref={emojiBox}>
          <AnimatePresence>
            {showEmojis && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute bottom-14 left-0 z-40 w-[296px] max-w-[calc(100vw-1rem)] p-2 grid grid-cols-8 gap-0.5 rounded-2xl bg-neutral-900/97 border border-white/10 shadow-2xl backdrop-blur-md"
              >
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertEmoji(emoji)}
                    className="h-9 w-9 text-[22px] rounded-lg hover:bg-white/10"
                    aria-label={`Insert ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex-1 min-w-0 flex items-end rounded-[22px] bg-white/[0.09] border border-white/10 focus-within:border-white/25 transition-colors">
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShowEmojis((v) => !v)}
              aria-label="Emojis"
              className="h-11 w-11 shrink-0 flex items-center justify-center text-white/60 hover:text-white"
              disabled={disabled && !sending}
            >
              <Smile className="w-[22px] h-[22px]" />
            </button>
            <textarea
              ref={textareaRef}
              placeholder={uploading ? 'Sending voice note…' : 'Message'}
              value={value}
              maxLength={2000}
              aria-label="Message"
              enterKeyHint="send"
              onChange={(e) => {
                onChange(e.target.value);
                onTyping(true);
                const el = e.target;
                el.style.height = 'auto';
                el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
              }}
              onKeyDown={onKeyDown}
              onBlur={() => onTyping(false)}
              rows={1}
              className="flex-1 min-w-0 py-[11px] pr-4 bg-transparent text-[16px] leading-[22px] text-white placeholder:text-white/40 focus:outline-none resize-none max-h-[132px]"
              disabled={disabled && !sending}
            />
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {hasText || !onSendVoice ? (
              <motion.button
                key="send"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                aria-label="Send message"
                onMouseDown={(e) => e.preventDefault()}
                onClick={onSend}
                disabled={!hasText || disabled || sending}
                className={`${round} bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-900/40`}
              >
                <Send className="w-5 h-5 -ml-0.5" />
              </motion.button>
            ) : (
              <motion.button
                key="mic"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                aria-label="Record a voice message"
                onClick={startRecording}
                disabled={disabled || uploading}
                className={`${round} bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-900/40`}
              >
                <Mic className="w-5 h-5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
      {micError && <div className="text-xs text-red-300 mt-1.5 text-center">{micError}</div>}
    </div>
  );
};
