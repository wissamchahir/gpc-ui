import { Button } from "@base-ui/react/button";
import { Glyph } from "../glyph/glyph.tsx";
import "./add-button.css";

type AddButtonProperties = {
  label: string;
  isDisabled?: boolean;
  onClick: () => void;
};

export function AddButton({ label, isDisabled = false, onClick }: AddButtonProperties) {
  return (
    <Button className="add-button" disabled={isDisabled} focusableWhenDisabled onClick={onClick}>
      <Glyph name="plus" />
      {label}
    </Button>
  );
}
