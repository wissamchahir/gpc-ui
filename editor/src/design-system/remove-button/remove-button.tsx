import { Button } from "@base-ui/react/button";
import { joinClassNames } from "../class-names.ts";
import { Glyph } from "../glyph/glyph.tsx";
import "../box/box.css";

type RemoveButtonProperties = {
  label: string;
  isDisabled?: boolean;
  className?: string;
  onClick: () => void;
};

export function RemoveButton({
  label,
  isDisabled = false,
  className,
  onClick,
}: RemoveButtonProperties) {
  return (
    <Button
      className={joinClassNames("box__icon-button", className)}
      aria-label={label}
      disabled={isDisabled}
      focusableWhenDisabled
      onClick={onClick}
    >
      <Glyph name="remove" />
    </Button>
  );
}
