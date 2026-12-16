import { Switch as BaseSwitch } from "@base-ui/react/switch";
import "./switch.css";

export function Switch({
  isChecked,
  onChange,
}: {
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
}) {
  return (
    <BaseSwitch.Root className="switch" checked={isChecked} onCheckedChange={onChange}>
      <BaseSwitch.Thumb className="switch__thumb" />
    </BaseSwitch.Root>
  );
}
