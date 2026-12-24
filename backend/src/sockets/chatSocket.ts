import { publish } from '../config/realtime.js';
import { canChat } from '../models/chatModel.js';

// A short memory, so that typing does not ask the database on every key.
const allowed = new Map<string, number>();
const ALLOWED_MS = 30_000;

async function mayTalk(senderId: string, receiverId: string) {
  const key = `${senderId}:${receiverId}`;
  if ((allowed.get(key) ?? 0) > Date.now()) return true;
  if ((await canChat(senderId, receiverId)) !== 'ok') return false;
  if (allowed.size > 5000) allowed.clear();
  allowed.set(key, Date.now() + ALLOWED_MS);
  return true;
}

/**
 * Events that a browser may send. Messages themselves go through POST /api/chat/:id, which saves
 * them and checks the match, so a socket can not be used to fake or skip one.
 */
const CALL_EVENTS = new Set(['call_offer', 'call_answer', 'call_ice', 'call_end', 'call_decline', 'call_busy', 'call_media']);

/** Only what a call needs is passed on, never anything else the browser put in. */
function callPayload(data: any) {
  const out: Record<string, unknown> = {};
  if (typeof data.callId === 'string' && data.callId.length <= 64) out.callId = data.callId;
  if (data.description && typeof data.description.sdp === 'string' && data.description.sdp.length < 7000
      && (data.description.type === 'offer' || data.description.type === 'answer'))
    out.description = { type: data.description.type, sdp: data.description.sdp };
  if (data.candidate && typeof data.candidate.candidate === 'string' && data.candidate.candidate.length < 1000)
    out.candidate = {
      candidate: data.candidate.candidate,
      sdpMid: typeof data.candidate.sdpMid === 'string' ? data.candidate.sdpMid : null,
      sdpMLineIndex: Number.isInteger(data.candidate.sdpMLineIndex) ? data.candidate.sdpMLineIndex : null,
    };
  // Voice or video call, and whether the camera is on right now.
  if (typeof data.video === 'boolean') out.video = data.video;
  return out;
}

/**
 * Events that a browser may send. Messages themselves go through POST /api/chat/:id, which saves
 * them and checks the match, so a socket can not be used to fake or skip one.
 * Voice calls are browser to browser (WebRTC); the server only passes the call setup between two matches.
 */
export async function handleChatEvent(senderId: string, data: any) {
  const type = data?.type;
  if (type !== 'typing_start' && type !== 'typing_stop' && !CALL_EVENTS.has(type)) return;
  const receiverId = String(data.receiverId ?? '');
  if (!/^\d+$/.test(receiverId) || receiverId === senderId || !(await mayTalk(senderId, receiverId))) return;
  const extra = CALL_EVENTS.has(type) ? callPayload(data) : {};
  await publish(receiverId, { type, senderId, receiverId, ...extra });
}
