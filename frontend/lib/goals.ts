/** What a student can be on Velora for. Keep in sync with GOALS in the backend profile controller. */
export const GOALS = [
  { id: "study", emoji: "📚", label: "Study partner" },
  { id: "project", emoji: "💻", label: "Project teammate" },
  { id: "friends", emoji: "☕", label: "New friends" },
  { id: "sport", emoji: "⚽", label: "Sport partner" },
  { id: "language", emoji: "🗣️", label: "Language exchange" },
  { id: "roommate", emoji: "🏠", label: "Roommate" },
] as const;

export const goalInfo = (id: string) => GOALS.find((g) => g.id === id);
