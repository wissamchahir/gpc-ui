export type Mode = "select" | "play";

export const MODE_KEYS: Readonly<Record<Mode, string>> = { select: "v", play: "p" };

export function findModeByKey(key: string): Mode | null {
  const lowered = key.toLowerCase();
  if (lowered === MODE_KEYS.select) return "select";
  if (lowered === MODE_KEYS.play) return "play";
  return null;
}
