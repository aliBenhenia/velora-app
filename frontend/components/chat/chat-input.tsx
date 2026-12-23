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
      <div className="absolut bottom-0 left-0 right-0 md:relative md:bottom-auto p-4 border-t border-white/20 backdrop-blur-lg z-30">
        <div className="container mx-auto max-w-7xl">
          <div className="flex w-full items-center p-4 bg-muted/50 text-muted-foreground justify-center text-sm rounded-md border border-white/10 text-white/70">
            You can&apos;t message each other anymore.
          </div>
        </div>
      </div>
    );
  }

  const iconButton =
    'h-11 w-11 shrink-0 flex items-center justify-center rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40';

  return (
    <div className="absolut bottom-0 left-0 right-0 md:relative md:bottom-auto p-3 sm:p-4 border-t border-white/20 backdrop-blur-lg z-30">
      <div className="container mx-auto max-w-7xl">
        {recording ? (
          <div className="flex gap-2 items-center">
            <button onClick={() => finish(true)} aria-label="Delete recording" className={iconButton}>
              <Trash2 className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 h-11 bg-white/10 border border-white/20 rounded-lg text-white overflow-hidden">
              <span className="w-2.5 h-2.5 shrink-0 rounded-full bg-red-500 animate-pulse" />
              <span className="tabular-nums shrink-0">{formatSeconds(seconds)}</span>
              <span className="text-white/50 text-sm truncate min-w-0">
                <span className="sm:hidden">Recording…</span>
                <span className="hidden sm:inline">Recording… tap send when you&apos;re done</span>
              </span>
            </div>
            <motion.button
              aria-label="Send voice message"
              onClick={() => finish(false)}
              whileTap={{ scale: 0.95 }}
              className="h-11 w-12 sm:w-auto sm:px-5 shrink-0 justify-center bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg flex items-center shadow-lg"
            >
              <Send className="w-4 h-4" />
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
                  className="absolute bottom-14 left-0 z-40 w-72 max-w-[calc(100vw-2rem)] p-2 grid grid-cols-8 gap-1 rounded-xl bg-neutral-900/95 border border-white/15 shadow-2xl backdrop-blur-md"
                >
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => insertEmoji(emoji)}
                      className="h-8 w-8 text-xl rounded-md hover:bg-white/10"
                      aria-label={`Insert ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              onClick={() => setShowEmojis((v) => !v)}
              aria-label="Emojis"
              className={iconButton}
              disabled={disabled && !sending}
            >
              <Smile className="w-5 h-5" />
            </button>

            <textarea
              ref={textareaRef}
              placeholder={uploading ? 'Sending…' : 'Message…'}
              value={value}
              maxLength={2000}
              aria-label="Message"
              onChange={(e) => {
                onChange(e.target.value);
                onTyping(true);
              }}
              onKeyDown={onKeyDown}
              onBlur={() => onTyping(false)}
              rows={1}
              className="flex-1 min-w-0 px-3 sm:px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent resize-none min-h-[44px] max-h-[120px] backdrop-blur-sm"
              disabled={disabled && !sending}
            />

            {value.trim() || !onSendVoice ? (
              <motion.button
                aria-label="Send message"
                onClick={onSend}
                disabled={!value.trim() || disabled || sending}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-12 sm:w-auto sm:px-5 py-3 shrink-0 justify-center bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 shadow-lg min-h-[44px]"
              >
                <Send className="w-4 h-4" />
              </motion.button>
            ) : (
              <motion.button
                aria-label="Record a voice message"
                onClick={startRecording}
                disabled={disabled || uploading}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-12 sm:w-auto sm:px-5 py-3 shrink-0 justify-center bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-lg disabled:opacity-50 flex items-center shadow-lg min-h-[44px]"
              >
                <Mic className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        )}
        {micError ? (
          <div className="text-xs text-red-300 mt-2 text-center">{micError}</div>
        ) : (
          <div className="hidden sm:block text-xs text-white/40 mt-2 text-center">
            Enter to send · Shift+Enter for a new line · tap the mic for a voice message
          </div>
        )}
      </div>
    </div>
  );
};
