/** Voice messages are stored as `::voice::/uploads/<file>::<seconds>`. */
const VOICE = /^::voice::(\/uploads\/[\w-]+\.(?:webm|ogg|m4a))::(\d{1,3})$/;

export function parseVoice(content: string): { url: string; seconds: number } | null {
  const m = VOICE.exec(content ?? '');
  return m ? { url: m[1], seconds: Number(m[2]) } : null;
}

export const formatSeconds = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** What a message looks like in a preview: the list, a notification. */
export function describeMessage(content: string): string {
  const voice = parseVoice(content);
  return voice ? `🎤 Voice message (${formatSeconds(voice.seconds)})` : content;
}
