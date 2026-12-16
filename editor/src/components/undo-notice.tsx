import { Button } from "../design-system/button/button.tsx";
import type { Removals } from "./removal.ts";
import "./undo-notice.css";

export function UndoNotice({ removals, className }: { removals: Removals; className: string }) {
  return (
    <div role="status" className={className}>
      {removals.removal !== null && (
        <div className="undo-notice" key={removals.removal.timestamp}>
          <span className="undo-notice__text">Deleted {removals.removal.name}</span>
          <Button tone="quiet" shape="edge" onClick={removals.restore}>
            Undo
          </Button>
        </div>
      )}
    </div>
  );
}
