"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Mic, MicOff, Phone, PhoneOff, SwitchCamera, Video, VideoOff } from "lucide-react";
import Image from "next/image";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useChat } from "@/contexts/ChatContext";
import { useWebSocket } from "@/contexts/WebSocketContext";
import { formatSeconds } from "@/lib/voice";

/**
 * One-to-one voice and video calls between two matches. Sound and video go browser to browser
 * (WebRTC); the server only passes the call setup along, through the same live connection as the chat.
 */

type Peer = { id: string; name: string; photo?: string };
type Phase = "idle" | "calling" | "ringing" | "connecting" | "active";

const ICE_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  { urls: "stun:stun.cloudflare.com:3478" },
];
const RING_TIMEOUT_MS = 40_000;

const CallContext = createContext<{ startCall: (peer: Peer, video?: boolean) => void; inCall: boolean }>({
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

/**
 * The call setup text (SDP) is packed before it goes through the server, because a video offer
 * can be longer than one server message allows. Old browsers without CompressionStream send it as is.
 */
async function packSdp(sdp: string): Promise<string> {
  if (typeof CompressionStream === "undefined") return sdp;
  try {
    const stream = new Blob([sdp]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    const packed = "z:" + btoa(bin);
    return packed.length < sdp.length ? packed : sdp;
  } catch {
    return sdp;
  }
}
async function unpackSdp(text: string): Promise<string> {
  if (!text.startsWith("z:")) return text;
  const bytes = Uint8Array.from(atob(text.slice(2)), (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
}
const readDescription = async (d: any): Promise<RTCSessionDescriptionInit> => ({ type: d.type, sdp: await unpackSdp(d.sdp) });

export function CallProvider({ children }: { children: React.ReactNode }) {
  const { send, registerHandler } = useWebSocket();
  const { state: chat } = useChat();
  const [phase, setPhase] = useState<Phase>("idle");
  const [peer, setPeer] = useState<Peer | null>(null);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [isVideo, setIsVideo] = useState(false);
  const [camOn, setCamOn] = useState(true);
  const [remoteCamOn, setRemoteCamOn] = useState(true);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const pc = useRef<RTCPeerConnection | null>(null);
  const local = useRef<MediaStream | null>(null);
  const remoteAudio = useRef<HTMLAudioElement | null>(null);
  const remoteVideo = useRef<HTMLVideoElement | null>(null);
  const localVideo = useRef<HTMLVideoElement | null>(null);
  const callId = useRef<string>("");
  const peerRef = useRef<Peer | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const videoRef = useRef(false);
  const facing = useRef<"user" | "environment">("user");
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
    videoRef.current = false;
    facing.current = "user";
    setPeer(null);
    setMuted(false);
    setElapsed(0);
    setIsVideo(false);
    setCamOn(true);
    setRemoteCamOn(true);
    setHasRemoteVideo(false);
    setLocalStream(null);
    setRemoteStream(null);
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

  /** Microphone, plus the camera for a video call. Falls back to voice if the camera is refused. */
  const getMedia = async (video: boolean) => {
    const audio = { echoCancellation: true, noiseSuppression: true };
    if (!video) return navigator.mediaDevices.getUserMedia({ audio });
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio,
        video: { facingMode: facing.current, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
      });
    } catch {
      toast("The camera isn't available, so this call is voice only on your side.");
      setCamOn(false);
      return navigator.mediaDevices.getUserMedia({ audio });
    }
  };

  const makeConnection = useCallback(async (video: boolean) => {
    const stream = await getMedia(video);
    local.current = stream;
    setLocalStream(stream);
    const conn = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    stream.getTracks().forEach((track) => conn.addTrack(track, stream));
    // Receive video even when our own camera is off.
    if (video && !stream.getVideoTracks().length) conn.addTransceiver("video", { direction: "recvonly" });
    conn.onicecandidate = (e) => e.candidate && signal("call_ice", { candidate: e.candidate.toJSON() });
    conn.ontrack = (e) => {
      const remote = e.streams[0] || new MediaStream([e.track]);
      setRemoteStream(remote);
      if (e.track.kind === "video") setHasRemoteVideo(true);
      if (remoteAudio.current && remoteAudio.current.srcObject !== remote) {
        remoteAudio.current.srcObject = remote;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signal, hangUp]);

  const flushIce = async () => {
    const conn = pc.current;
    if (!conn?.remoteDescription) return;
    for (const c of pendingIce.current.splice(0)) await conn.addIceCandidate(c).catch(() => undefined);
  };

  const startCall = useCallback(
    async (target: Peer, video = false) => {
      if (phaseRef.current !== "idle") return;
      if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
        toast("Calls are not supported in this browser.");
        return;
      }
      peerRef.current = target;
      videoRef.current = video;
      setPeer(target);
      setIsVideo(video);
      callId.current = crypto.randomUUID();
      go("calling");
      try {
        const conn = await makeConnection(video);
        const offer = await conn.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: video });
        await conn.setLocalDescription(offer);
        signal("call_offer", { video, description: { type: offer.type, sdp: await packSdp(offer.sdp || "") } });
        ringer.current.start("outgoing");
        ringTimeout.current = setTimeout(() => hangUp("call_end", `${target.name} didn't answer.`), RING_TIMEOUT_MS);
      } catch {
        cleanup(video ? "Allow the camera and microphone to make a video call." : "Allow the microphone to make a call.");
      }
    },
    [makeConnection, signal, hangUp, cleanup]
  );

  const accept = async (withVideo = videoRef.current) => {
    if (!pendingOffer.current) return;
    ringer.current.stop();
    if (ringTimeout.current) clearTimeout(ringTimeout.current);
    go("connecting");
    try {
      const conn = await makeConnection(withVideo);
      if (videoRef.current && !withVideo) {
        setCamOn(false);
        conn.addTransceiver("video", { direction: "recvonly" });
      }
      await conn.setRemoteDescription(pendingOffer.current);
      await flushIce();
      const answer = await conn.createAnswer();
      await conn.setLocalDescription(answer);
      signal("call_answer", { description: { type: answer.type, sdp: await packSdp(answer.sdp || "") } });
      if (videoRef.current && (!withVideo || !local.current?.getVideoTracks().length)) signal("call_media", { video: false });
    } catch {
      hangUp("call_end", "Allow the microphone to answer.");
    }
  };

  const toggleMute = () => {
    const next = !muted;
    local.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  };

  const toggleCamera = () => {
    const tracks = local.current?.getVideoTracks() || [];
    if (!tracks.length) {
      toast("The camera isn't available on this device.");
      return;
    }
    const next = !camOn;
    tracks.forEach((t) => (t.enabled = next));
    setCamOn(next);
    signal("call_media", { video: next });
  };

  /** Front or back camera, on phones. The new picture replaces the old one without a new call. */
  const flipCamera = async () => {
    const old = local.current?.getVideoTracks()[0];
    if (!old || !pc.current) return;
    facing.current = facing.current === "user" ? "environment" : "user";
    try {
      const fresh = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing.current } });
      const track = fresh.getVideoTracks()[0];
      track.enabled = camOn;
      const sender = pc.current.getSenders().find((s) => s.track?.kind === "video");
      await sender?.replaceTrack(track);
      local.current!.removeTrack(old);
      old.stop();
      local.current!.addTrack(track);
      setLocalStream(new MediaStream(local.current!.getTracks()));
    } catch {
      facing.current = facing.current === "user" ? "environment" : "user";
      toast("This device has only one camera.");
    }
  };

  // Show the video streams in their boxes.
  useEffect(() => {
    if (localVideo.current) localVideo.current.srcObject = localStream;
  }, [localStream, phase, isVideo]);
  useEffect(() => {
    if (remoteVideo.current && remoteVideo.current.srcObject !== remoteStream) {
      remoteVideo.current.srcObject = remoteStream;
      remoteVideo.current.play().catch(() => undefined);
    }
  }, [remoteStream, phase, isVideo]);

  // Incoming call setup from the other person.
  useEffect(() => {
    const fromPeer = (data: any) => data?.senderId === peerRef.current?.id && data?.callId === callId.current;

    const offOffer = registerHandler("call_offer", async (data: any) => {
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
      videoRef.current = data.video === true;
      try {
        pendingOffer.current = await readDescription(data.description);
      } catch {
        peerRef.current = null;
        callId.current = "";
        return;
      }
      setPeer(caller);
      setIsVideo(videoRef.current);
      go("ringing");
      ringer.current.start("incoming");
      ringTimeout.current = setTimeout(() => cleanup(`Missed call from ${caller.name}`), RING_TIMEOUT_MS);
    });

    const offAnswer = registerHandler("call_answer", async (data: any) => {
      if (!fromPeer(data) || !pc.current || !data.description) return;
      ringer.current.stop();
      if (ringTimeout.current) clearTimeout(ringTimeout.current);
      go("connecting");
      try {
        await pc.current.setRemoteDescription(await readDescription(data.description));
        await flushIce();
      } catch {
        hangUp("call_end", "The call couldn't connect.");
      }
    });

    const offIce = registerHandler("call_ice", async (data: any) => {
      if (!fromPeer(data) || !data.candidate) return;
      if (pc.current?.remoteDescription) await pc.current.addIceCandidate(data.candidate).catch(() => undefined);
      else pendingIce.current.push(data.candidate);
    });

    const offMedia = registerHandler("call_media", (data: any) => {
      if (fromPeer(data) && typeof data.video === "boolean") setRemoteCamOn(data.video);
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
      offMedia();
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
    phase === "calling" ? (isVideo ? "Video calling…" : "Calling…") :
    phase === "ringing" ? (isVideo ? "Incoming video call" : "Incoming voice call") :
    phase === "connecting" ? "Connecting…" :
    phase === "active" ? formatSeconds(elapsed) : "";

  const showRemote = isVideo && phase === "active" && hasRemoteVideo && remoteCamOn;
  const ctl = "w-14 h-14 rounded-full flex items-center justify-center transition-colors disabled:opacity-40";

  const avatar = (size: number) =>
    peer && (
      <div className="relative rounded-full overflow-hidden border-2 border-white/20 bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center font-semibold" style={{ width: size, height: size, fontSize: size * 0.35 }}>
        {peer.photo ? (
          <Image src={peer.photo} alt={peer.name} width={size} height={size} className="w-full h-full object-cover" unoptimized />
        ) : (
          peer.name.charAt(0).toUpperCase()
        )}
      </div>
    );

  return (
    <CallContext.Provider value={{ startCall, inCall: phase !== "idle" }}>
      {children}
      <audio ref={remoteAudio} autoPlay playsInline className="hidden" />
      <AnimatePresence>
        {phase !== "idle" && peer && isVideo && (
          <motion.div
            key="video-call"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-black text-white overflow-hidden"
            role="dialog"
            aria-label="Video call"
          >
            {/* The other person, full screen. Muted here: the sound plays through the audio element. */}
            <video ref={remoteVideo} autoPlay playsInline muted className={`absolute inset-0 w-full h-full object-cover transition-opacity ${showRemote ? "opacity-100" : "opacity-0"}`} />
            {!showRemote && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                {peer.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={peer.photo} alt="" className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-40" />
                )}
                <div className="relative">
                  {(phase === "ringing" || phase === "calling") && <span className="absolute inset-0 rounded-full bg-pink-500/40 animate-ping" />}
                  {avatar(112)}
                </div>
                <p className="relative text-white/70 text-sm">{phase === "active" && !remoteCamOn ? `${peer.name} turned the camera off` : ""}</p>
              </div>
            )}
            <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/70 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />

            <div className="absolute top-0 inset-x-0 pt-[max(1.25rem,env(safe-area-inset-top))] px-5 text-center">
              <h3 className="text-xl font-semibold drop-shadow">{peer.name}</h3>
              <p className="text-sm text-white/75 tabular-nums drop-shadow">{status}</p>
            </div>

            {/* Me, small, in the corner (mirrored like a mirror for the front camera) */}
            {phase !== "ringing" && (
              <motion.div
                drag
                dragMomentum={false}
                className="absolute right-4 top-[max(5.5rem,calc(env(safe-area-inset-top)+4.5rem))] w-28 sm:w-40 aspect-[3/4] rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-neutral-900 cursor-grab"
              >
                <video ref={localVideo} autoPlay playsInline muted className={`w-full h-full object-cover ${facing.current === "user" ? "-scale-x-100" : ""} ${camOn ? "" : "opacity-0"}`} />
                {!camOn && <div className="absolute inset-0 flex items-center justify-center"><VideoOff className="w-6 h-6 text-white/60" /></div>}
              </motion.div>
            )}

            <div className="absolute bottom-0 inset-x-0 pb-[max(2rem,env(safe-area-inset-bottom))] flex items-center justify-center gap-4 sm:gap-6">
              {phase === "ringing" ? (
                <>
                  <button onClick={() => hangUp("call_decline")} aria-label="Decline call" className={`${ctl} bg-red-500 hover:bg-red-600`}>
                    <PhoneOff className="w-6 h-6" />
                  </button>
                  <button onClick={() => accept(false)} aria-label="Answer without video" className={`${ctl} bg-white/15 hover:bg-white/25`}>
                    <Phone className="w-6 h-6" />
                  </button>
                  <button onClick={() => accept(true)} aria-label="Answer with video" className={`${ctl} bg-green-500 hover:bg-green-600 animate-bounce`}>
                    <Video className="w-6 h-6" />
                  </button>
                </>
              ) : (
                <>
                  <button onClick={flipCamera} aria-label="Switch camera" disabled={!camOn} className={`${ctl} bg-white/15 hover:bg-white/25 backdrop-blur`}>
                    <SwitchCamera className="w-6 h-6" />
                  </button>
                  <button onClick={toggleCamera} aria-label={camOn ? "Turn camera off" : "Turn camera on"} className={`${ctl} ${camOn ? "bg-white/15 hover:bg-white/25" : "bg-white text-black"} backdrop-blur`}>
                    {camOn ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
                  </button>
                  <button onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className={`${ctl} ${muted ? "bg-white text-black" : "bg-white/15 hover:bg-white/25"} backdrop-blur`}>
                    {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  </button>
                  <button onClick={() => hangUp("call_end", phase === "active" ? `Call ended · ${formatSeconds(elapsed)}` : undefined)} aria-label="Hang up" className={`${ctl} bg-red-500 hover:bg-red-600`}>
                    <PhoneOff className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}

        {phase !== "idle" && peer && !isVideo && (
          <motion.div
            key="voice-call"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed z-[110] bottom-28 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-white/15 bg-neutral-950/95 backdrop-blur-xl shadow-2xl shadow-purple-900/40 p-6 text-white"
            role="dialog"
            aria-label="Voice call"
          >
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                {(phase === "ringing" || phase === "calling") && (
                  <span className="absolute inset-0 rounded-full bg-pink-500/40 animate-ping" />
                )}
                {avatar(80)}
              </div>
              <h3 className="mt-4 text-lg font-semibold">{peer.name}</h3>
              <p className="text-sm text-white/60 tabular-nums">{status}</p>

              <div className="mt-6 flex items-center gap-6">
                {phase === "ringing" ? (
                  <>
                    <button onClick={() => hangUp("call_decline")} aria-label="Decline call" className={`${ctl} bg-red-500 hover:bg-red-600`}>
                      <PhoneOff className="w-6 h-6" />
                    </button>
                    <button onClick={() => accept(false)} aria-label="Answer call" className={`${ctl} bg-green-500 hover:bg-green-600 animate-bounce`}>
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
                      className={`${ctl} bg-red-500 hover:bg-red-600`}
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
