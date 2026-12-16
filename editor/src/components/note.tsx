import type { ReactNode } from "react";

export type Note =
  | { readonly kind: "none" }
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "count"; readonly count: number };

const EMPTY_COUNT = "Empty";

const formatNote = (note: Note): string | null => {
  switch (note.kind) {
    case "none":
      return null;
    case "text":
      return note.text;
    case "count":
      return note.count === 0 ? EMPTY_COUNT : String(note.count);
    default: {
      const unhandled: never = note;
      return unhandled;
    }
  }
};

export function NoteText({ note, children }: { note: Note; children: ReactNode }) {
  const content = children ?? formatNote(note);
  if (content === null) return null;
  return <span className={`layer__note layer__note--${note.kind}`}>{content}</span>;
}
