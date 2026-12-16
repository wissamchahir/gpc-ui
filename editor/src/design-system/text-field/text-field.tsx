import { Input } from "@base-ui/react/input";
import { joinClassNames } from "../class-names.ts";
import "../box/box.css";

type TextFieldProperties = {
  value: string;
  placeholder: string;
  isMono?: boolean;
  maximumLength?: number;
  label?: string | undefined;
  onChange: (value: string) => void;
};

export function TextField({
  value,
  placeholder,
  isMono = false,
  maximumLength,
  label,
  onChange,
}: TextFieldProperties) {
  return (
    <div className="box">
      <Input
        className={joinClassNames("box__input", isMono ? "box__input--mono" : undefined)}
        value={value}
        placeholder={placeholder}
        maxLength={maximumLength}
        aria-label={label}
        spellCheck={false}
        autoComplete="off"
        data-1p-ignore=""
        onValueChange={onChange}
      />
    </div>
  );
}
