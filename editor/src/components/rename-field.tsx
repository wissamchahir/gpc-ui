import type { FocusEvent, KeyboardEvent } from "react";
import { Input } from "../design-system/input/input.tsx";

const NO_NAME = "";
const CONFIRM_KEY = "Enter";
const CANCEL_KEY = "Escape";

type RenameFieldProperties = {
  name: string | null;
  title: string;
  placeholder: string;
  onRename: (name: string) => void;
  onClose: () => void;
};

export function RenameField({
  name,
  title,
  placeholder,
  onRename,
  onClose,
}: RenameFieldProperties) {
  const current = name ?? NO_NAME;

  const finish = (event: FocusEvent<HTMLInputElement>) => {
    const next = event.currentTarget.value;
    if (next !== current) onRename(next);
    onClose();
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === CONFIRM_KEY) event.currentTarget.blur();
    if (event.key !== CANCEL_KEY) return;
    event.currentTarget.value = current;
    onClose();
  };

  return (
    <Input
      appearance="bare"
      className="layer__input"
      defaultValue={current}
      placeholder={placeholder}
      aria-label={`Rename ${title}`}
      autoFocus
      onFocus={(event) => event.currentTarget.select()}
      onKeyDown={handleKey}
      onBlur={finish}
    />
  );
}
