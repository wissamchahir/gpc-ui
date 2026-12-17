import { Icon } from "../../design-system/icon/icon.tsx";
import type { Controller } from "./controller.ts";
import "./status.css";

const MISSING_TEXT = "Connect a controller and press a button.";
const UNSUPPORTED_TEXT = "Use a PlayStation or Xbox controller.";

function describe(controller: Controller): string {
  switch (controller.kind) {
    case "missing":
      return MISSING_TEXT;
    case "unsupported":
      return UNSUPPORTED_TEXT;
    case "supported":
      return controller.name;
    default: {
      const unhandled: never = controller;
      return unhandled;
    }
  }
}

export function ControllerStatus({ controller }: { controller: Controller }) {
  return (
    <p className={`controller-status controller-status--${controller.kind}`} role="status">
      <Icon name="controller" />
      <span className="controller-status__text">{describe(controller)}</span>
    </p>
  );
}
