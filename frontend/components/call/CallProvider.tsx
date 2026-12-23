"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Mic, MicOff, Phone, PhoneOff } from "lucide-react";
import Image from "next/image";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useChat } from "@/contexts/ChatContext";
import { useWebSocket } from "@/contexts/WebSocketContext";
import { formatSeconds } from "@/lib/voice";

/**
 * One-to-one voice calls between two matches. Audio goes browser to browser (WebRTC);
 * the server only passes the call setup along, through the same live connection as the chat.
 */

type Peer = { id: string; name: string; photo?: string };
type Phase = "idle" | "calling" | "ringing" | "connecting" | "active";

const ICE_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  { urls: "stun:stun.cloudflare.com:3478" },
];
const RING_TIMEOUT_MS = 40_000;

const CallContext = createContext<{ startCall: (peer: Peer) => void; inCall: boolean }>({
  startCall: () => undefined,
  inCall: false,
});
export const useCall = () => useContext(CallContext);

/** A soft two-tone ring made in the browser, so no sound file is needed. */
function makeRinger() {
  let ctx: AudioContext | null = null;
  let interval: ReturnType<typeof setInterval> | null = null;
  const beep = (freq: number, at: number, len: number) => {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + len + 0.05);
  };
  return {
    start(kind: "incoming" | "outgoing") {
      this.stop();
      try {
        ctx = new AudioContext();
      } catch {
        return;
      }
      const ring = () =>
        kind === "incoming"
          ? (beep(880, 0, 0.25), beep(660, 0.3, 0.25), beep(880, 0.6, 0.25))
          : (beep(440, 0, 0.9), beep(480, 0, 0.9));
      ring();
      interval = setInterval(ring, kind === "incoming" ? 2000 : 3500);
    },
    stop() {
      if (interval) clearInterval(interval);
      interval = null;
      ctx?.close().catch(() => undefined);
      ctx = null;
    },
  };
}

export function CallProvider({ children }: { children: React.ReactNode }) {
  const { send, registerHandler } = useWebSocket();
  const { state: chat } = useChat();
  const [phase, setPhase] = useState<Phase>("idle");
  const [peer, setPeer] = useState<Peer | null>(null);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const pc = useRef<RTCPeerConnection | null>(null);
  const local = useRef<MediaStream | null>(null);
  const remoteAudio = useRef<HTMLAudioElement | null>(null);
  const callId = useRef<string>("");
  const peerRef = useRef<Peer | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const pendingOffer = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const ringTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clock = useRef<ReturnType<typeof setInterval> | null>(null);
  const ringer = useRef(makeRinger());
  const usersRef = useRef(chat.users);
  usersRef.current = chat.users;

  const go = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const signal = useCallback(
    (type: string, extra: Record<string, unknown> = {}) => {
      if (!peerRef.current) return;
      send({ type, receiverId: peerRef.current.id, callId: callId.current, ...extra });
    },
    [send]
  );

  const cleanup = useCallback((message?: string) => {
    ringer.current.stop();
    if (ringTimeout.current) clearTimeout(ringTimeout.current);
    if (clock.current) clearInterval(clock.current);
    pc.current?.close();
    pc.current = null;
    local.current?.getTracks().forEach((t) => t.stop());
    local.current = null;
    if (remoteAudio.current) remoteAudio.current.srcObject = null;
    pendingOffer.current = null;
    pendingIce.current = [];
    peerRef.current = null;
    callId.current = "";
    setPeer(null);
    setMuted(false);
    setElapsed(0);
    go("idle");
    if (message) toast(message);
  }, []);

  const hangUp = useCallback(
    (type: "call_end" | "call_decline" = "call_end", message?: string) => {
      signal(type);
      cleanup(message);
    },
    [signal, cleanup]
  );

  const startClock = () => {
    const started = Date.now();
    if (clock.current) clearInterval(clock.current);
    clock.current = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
  };

  const makeConnection = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    local.current = stream;
    const conn = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    stream.getTracks().forEach((track) => conn.addTrack(track, stream));
    conn.onicecandidate = (e) => e.candidate && signal("call_ice", { candidate: e.candidate.toJSON() });
    conn.ontrack = (e) => {
      if (remoteAudio.current) {
        remoteAudio.current.srcObject = e.streams[0];
        remoteAudio.current.play().catch(() => undefined);
      }
    };
    conn.onconnectionstatechange = () => {
      if (conn.connectionState === "connected" && phaseRef.current !== "active") {
        go("active");
        startClock();
      }
      if (conn.connectionState === "failed") hangUp("call_end", "The call couldn't connect. Try again on another network.");
    };
    pc.current = conn;
    return conn;
  }, [signal, hangUp]);

  const flushIce = async () => {
    const conn = pc.current;
    if (!conn?.remoteDescription) return;
    for (const c of pendingIce.current.splice(0)) await conn.addIceCandidate(c).catch(() => undefined);
  };

  const startCall = useCallback(
    async (target: Peer) => {
      if (phaseRef.current !== "idle") return;
      if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
        toast("Voice calls are not supported in this browser.");
        return;
      }
      peerRef.current = target;
      setPeer(target);
      callId.current = crypto.randomUUID();
      go("calling");
      try {
        const conn = await makeConnection();
        const offer = await conn.createOffer({ offerToReceiveAudio: true });
        await conn.setLocalDescription(offer);
        signal("call_offer", { description: { type: offer.type, sdp: offer.sdp } });
        ringer.current.start("outgoing");
        ringTimeout.current = setTimeout(() => hangUp("call_end", `${target.name} didn't answer.`), RING_TIMEOUT_MS);
      } catch {
        cleanup("Allow the microphone to make a call.");
      }
    },
    [makeConnection, signal, hangUp, cleanup]
  );

  const accept = async () => {
    if (!pendingOffer.current) return;
    ringer.current.stop();
    if (ringTimeout.current) clearTimeout(ringTimeout.current);
    go("connecting");
    try {
      const conn = await makeConnection();
      await conn.setRemoteDescription(pendingOffer.current);
      await flushIce();
      const answer = await conn.createAnswer();
      await conn.setLocalDescription(answer);
      signal("call_answer", { description: { type: answer.type, sdp: answer.sdp } });
    } catch {
      hangUp("call_end", "Allow the microphone to answer.");
    }
  };

  const toggleMute = () => {
    const next = !muted;
    local.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  };

  // Incoming call setup from the other person.
  useEffect(() => {
    const fromPeer = (data: any) => data?.senderId === peerRef.current?.id && data?.callId === callId.current;

    const offOffer = registerHandler("call_offer", (data: any) => {
      if (!data?.description || !data?.callId) return;
      if (phaseRef.current !== "idle") {
        send({ type: "call_busy", receiverId: data.senderId, callId: data.callId });
        return;
      }
      const user = usersRef.current.find((u) => u.id === String(data.senderId));
      const caller: Peer = {
        id: String(data.senderId),
        name: user ? user.first_name || user.username : "Your match",
        photo: user?.profile_photo,
      };
      peerRef.current = caller;
      callId.current = data.callId;
      pendingOffer.current = data.description;
      setPeer(caller);
      go("ringing");
      ringer.current.start("incoming");
      ringTimeout.current = setTimeout(() => cleanup(`Missed call from ${caller.name}`), RING_TIMEOUT_MS);
    });

    const offAnswer = registerHandler("call_answer", async (data: any) => {
      if (!fromPeer(data) || !pc.current || !data.description) return;
      ringer.current.stop();
      if (ringTimeout.current) clearTimeout(ringTimeout.current);
      go("connecting");
      await pc.current.setRemoteDescription(data.description).catch(() => hangUp("call_end", "The call couldn't connect."));
      await flushIce();
    });

    const offIce = registerHandler("call_ice", async (data: any) => {
      if (!fromPeer(data) || !data.candidate) return;
      if (pc.current?.remoteDescription) await pc.current.addIceCandidate(data.candidate).catch(() => undefined);
      else pendingIce.current.push(data.candidate);
    });

    const offEnd = registerHandler("call_end", (data: any) => {
      if (!fromPeer(data)) return;
      const name = peerRef.current?.name ?? "They";
      cleanup(phaseRef.current === "ringing" ? `Missed call from ${name}` : "Call ended");
    });
    const offDecline = registerHandler("call_decline", (data: any) => {
      if (fromPeer(data)) cleanup(`${peerRef.current?.name ?? "They"} can't talk right now.`);
    });
    const offBusy = registerHandler("call_busy", (data: any) => {
      if (fromPeer(data)) cleanup(`${peerRef.current?.name ?? "They"} is on another call.`);
    });

    return () => {
      offOffer();
      offAnswer();
      offIce();
      offEnd();
      offDecline();
      offBusy();
    };
  }, [registerHandler, send, cleanup, hangUp]);

  // Leaving the page ends the call for both sides.
  useEffect(() => {
    const leave = () => phaseRef.current !== "idle" && signal("call_end");
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [signal]);

  const status =
    phase === "calling" ? "Calling…" :
    phase === "ringing" ? "Incoming voice call" :
    phase === "connecting" ? "Connecting…" :
    phase === "active" ? formatSeconds(elapsed) : "";

  return (
    <CallContext.Provider value={{ startCall, inCall: phase !== "idle" }}>
      {children}
      <audio ref={remoteAudio} autoPlay playsInline className="hidden" />
      <AnimatePresence>
        {phase !== "idle" && peer && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed z-[100] bottom-28 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-white/15 bg-neutral-950/95 backdrop-blur-xl shadow-2xl shadow-purple-900/40 p-6 text-white"
            role="dialog"
            aria-label="Voice call"
          >
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                {(phase === "ringing" || phase === "calling") && (
                  <span className="absolute inset-0 rounded-full bg-pink-500/40 animate-ping" />
                )}
                <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-white/20 bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-2xl font-semibold">
                  {peer.photo ? (
                    <Image src={peer.photo} alt={peer.name} width={80} height={80} className="w-full h-full object-cover" unoptimized />
                  ) : (
                    peer.name.charAt(0).toUpperCase()
                  )}
                </div>
              </div>
              <h3 className="mt-4 text-lg font-semibold">{peer.name}</h3>
              <p className="text-sm text-white/60 tabular-nums">{status}</p>

              <div className="mt-6 flex items-center gap-6">
                {phase === "ringing" ? (
                  <>
                    <button
                      onClick={() => hangUp("call_decline")}
                      aria-label="Decline call"
                      className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center"
                    >
                      <PhoneOff className="w-6 h-6" />
                    </button>
                    <button
                      onClick={accept}
                      aria-label="Answer call"
                      className="w-14 h-14 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center animate-bounce"
                    >
                      <Phone className="w-6 h-6" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={toggleMute}
                      aria-label={muted ? "Unmute" : "Mute"}
                      disabled={phase === "calling"}
                      className={`w-12 h-12 rounded-full flex items-center justify-center disabled:opacity-40 ${muted ? "bg-white text-black" : "bg-white/10 hover:bg-white/20"}`}
                    >
                      {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={() => hangUp("call_end", phase === "active" ? `Call ended · ${formatSeconds(elapsed)}` : undefined)}
                      aria-label="Hang up"
                      className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center"
                    >
                      <PhoneOff className="w-6 h-6" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </CallContext.Provider>
  );
}
