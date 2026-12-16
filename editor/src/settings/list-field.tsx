import { Button } from "../design-system/button/button.tsx";
import { Input } from "../design-system/input/input.tsx";
import type { Json } from "../document/json.ts";
import "./list-field.css";

type ListFieldProperties = {
  label: string;
  entries: readonly string[];
  onChange: (value: Json | undefined) => void;
};

export function ListField({ label, entries, onChange }: ListFieldProperties) {
  const update = (index: number, text: string) =>
    onChange(entries.map((entry, position) => (position === index ? text : entry)));
  return (
    <div className="list-field">
      {entries.map((entry, index) => {
        const entryLabel = `${label} ${index + 1}`;
        return (
          <div className="list-field__row" key={index}>
            <Input
              appearance="boxed"
              className="list-field__input"
              aria-label={entryLabel}
              value={entry}
              onValueChange={(text) => update(index, text)}
            />
            <Button
              tone="quiet"
              aria-label={`Remove ${entry === "" ? entryLabel : entry}`}
              onClick={() => onChange(entries.filter((_, position) => position !== index))}
            >
              Remove
            </Button>
          </div>
        );
      })}
      <Button
        tone="quiet"
        aria-label={`Add an entry to ${label}`}
        onClick={() => onChange([...entries, ""])}
      >
        Add
      </Button>
    </div>
  );
}
