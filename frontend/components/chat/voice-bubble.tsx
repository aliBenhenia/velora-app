"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatSeconds } from "@/lib/voice";

/** A small player. Recorded webm files often have no length inside, so the length comes from the message. */
export function VoiceBubble({ url, seconds, mine }: { url: string; seconds: number; mine: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = async () => {
    if (!audio.current) {
      const a = new Audio(url);
      a.preload = "auto";
      a.ontimeupdate = () => setPosition(a.currentTime);
      a.onended = () => { setPlaying(false); setPosition(0); };
      a.onerror = () => { setFailed(true); setPlaying(false); };
      audio.current = a;
    }
    const a = audio.current;
    if (playing) { a.pause(); setPlaying(false); return; }
    try { await a.play(); setPlaying(true); } catch { setFailed(true); }
  };

  const progress = Math.min(100, (position / Math.max(seconds, 1)) * 100);
  // Fixed bar heights, so the "waveform" looks the same on every render.
  const bars = [6, 10, 14, 9, 16, 12, 7, 13, 17, 10, 6, 12, 15, 9, 11, 14, 8, 12, 16, 7, 10, 13];

  return (
    <div className="flex items-center gap-3 w-[min(220px,62vw)]">
      <button
        onClick={toggle}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${mine ? "bg-white/25 hover:bg-white/35" : "bg-white/15 hover:bg-white/25"}`}
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>
      <div className="flex items-center gap-[3px] h-6 flex-1 min-w-0 overflow-hidden" aria-hidden>
        {bars.map((h, i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full ${(i / bars.length) * 100 < progress ? "bg-white" : "bg-white/40"}`}
            style={{ height: h }}
          />
        ))}
      </div>
      <span className="text-xs tabular-nums opacity-80 shrink-0">
        {failed ? "Can't play" : formatSeconds(playing || position ? position : seconds)}
      </span>
    </div>
  );
}
