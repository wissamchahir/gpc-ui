import { Input } from "@base-ui/react/input";
import { useRef, type KeyboardEvent } from "react";
import { AddButton } from "../add-button/add-button.tsx";
import { RemoveButton } from "../remove-button/remove-button.tsx";
import { moveEntry } from "./move-entry.ts";
import "../box/box.css";
import "./list-field.css";

type ListFieldProperties = {
  label: string;
  itemLabel: string;
  entries: readonly string[];
  placeholders: readonly string[];
  addLabel: string;
  minimum?: number;
  onChange: (entries: readonly string[]) => void;
};

export function ListField({
  label,
  itemLabel,
  entries,
  placeholders,
  addLabel,
  minimum = 0,
  onChange,
}: ListFieldProperties) {
  const list = useRef<HTMLOListElement>(null);
  const canRemove = entries.length > minimum;

  const focusEntry = (index: number) =>
    requestAnimationFrame(() => list.current?.querySelectorAll("input")[index]?.focus());

  const add = (at: number) => {
    onChange(entries.toSpliced(at, 0, ""));
    focusEntry(at);
  };

  const move = (index: number, offset: number) => {
    const next = moveEntry(entries, index, offset);
    if (next === null) return;
    onChange(next);
    focusEntry(index + offset);
  };

  const handleKeyDown = (event: KeyboardEvent, index: number, entry: string) => {
    if (event.key === "Enter") {
      event.preventDefault();
      add(index + 1);
    }
    if (event.key === "Backspace" && entry === "" && canRemove) {
      event.preventDefault();
      onChange(entries.toSpliced(index, 1));
      focusEntry(Math.max(0, index - 1));
    }
    if (event.altKey && event.key === "ArrowUp") {
      event.preventDefault();
      move(index, -1);
    }
    if (event.altKey && event.key === "ArrowDown") {
      event.preventDefault();
      move(index, 1);
    }
  };

  return (
    <div className="list-field" role="group" aria-label={label}>
      {entries.length > 0 && (
        <ol ref={list} className="list-field__entries">
          {entries.map((entry, index) => (
            <li key={index} className="box list-field__entry">
              <span className="box__affix box__affix--start list-field__number" aria-hidden="true">
                {index + 1}
              </span>
              <Input
                className="box__input"
                aria-label={`${itemLabel} ${index + 1}`}
                value={entry}
                placeholder={placeholders[index % placeholders.length]}
                onValueChange={(next) => onChange(entries.with(index, next))}
                onKeyDown={(event) => handleKeyDown(event, index, entry)}
              />
              <RemoveButton
                className="list-field__remove"
                isDisabled={!canRemove}
                label={`Remove ${entry || `${itemLabel.toLowerCase()} ${index + 1}`}`}
                onClick={() => onChange(entries.toSpliced(index, 1))}
              />
            </li>
          ))}
        </ol>
      )}
      <AddButton label={addLabel} onClick={() => add(entries.length)} />
    </div>
  );
}
