import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import type { ReactNode } from "react";
import { joinClassNames } from "../class-names.ts";
import "../popup/popup.css";

export type MenuAction = {
  readonly label: string;
  readonly run: () => void;
  readonly isDisabled: boolean;
  readonly tone: "default" | "danger";
};

export function ContextMenu({
  actions,
  children,
}: {
  actions: readonly MenuAction[];
  children: ReactNode;
}) {
  if (actions.length === 0) return children;
  return (
    <BaseContextMenu.Root>
      <BaseContextMenu.Trigger render={<div />}>{children}</BaseContextMenu.Trigger>
      <BaseContextMenu.Portal>
        <BaseContextMenu.Positioner className="popup__positioner">
          <BaseContextMenu.Popup className="popup">
            {actions.map((action) => (
              <BaseContextMenu.Item
                key={action.label}
                className={joinClassNames(
                  "popup__item",
                  action.tone === "danger" ? "popup__item--danger" : undefined,
                )}
                disabled={action.isDisabled}
                onClick={action.run}
              >
                {action.label}
              </BaseContextMenu.Item>
            ))}
          </BaseContextMenu.Popup>
        </BaseContextMenu.Positioner>
      </BaseContextMenu.Portal>
    </BaseContextMenu.Root>
  );
}
