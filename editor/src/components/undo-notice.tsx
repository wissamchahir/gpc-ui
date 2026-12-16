import { Button } from "../design-system/button/button.tsx";
import type { Removals } from "./removal.ts";
import "./undo-notice.css";

export function UndoNotice({ removals }: { removals: Removals }) {
  if (removals.removal === null) return null;
  return (
    <div className="undo-notice" role="status" key={removals.removal.at}>
      <span className="undo-notice__text">Deleted {removals.removal.name}</span>
      <Button tone="quiet" onClick={removals.restore}>
        Undo
      </Button>
    </div>
  );
}
