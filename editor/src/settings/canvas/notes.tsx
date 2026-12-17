import type { Problem } from "gpc-ui/generator/menu/problem.ts";
import "./notes.css";

type NotesProperties = {
  notes: readonly Problem[];
  field?: string;
};

export function Notes({ notes, field }: NotesProperties) {
  return notes
    .filter(({ path }) => field === undefined || path[0] === field)
    .map(({ message }, index) => (
      <p key={index} className="placement-note">
        {message}
      </p>
    ));
}
