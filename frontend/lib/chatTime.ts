const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d; };
const clock = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** Time shown next to a chat in the list: 14:05, Yesterday, Mon, 12/03/26. */
export function listTime(ts?: string | null): string {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  if (sameDay(d, now)) return clock(d);
  if (sameDay(d, yesterday())) return "Yesterday";
  if (now.getTime() - d.getTime() < 6 * 86400000) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { day: "2-digit", month: "2-digit", year: "2-digit" });
}

/** Label between days in a conversation: Today, Yesterday, Monday 21 December. */
export function dayLabel(ts: string): string {
  const d = new Date(ts);
  if (sameDay(d, new Date())) return "Today";
  if (sameDay(d, yesterday())) return "Yesterday";
  const opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString([], opts);
}

export function lastSeenLabel(ts?: string | Date | null): string {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  if (sameDay(d, new Date())) return `last seen today at ${clock(d)}`;
  if (sameDay(d, yesterday())) return `last seen yesterday at ${clock(d)}`;
  return `last seen ${d.toLocaleDateString([], { day: "numeric", month: "short" })}`;
}

export const timeOnly = (ts: string) => clock(new Date(ts));
