import { useEffect, useEffectEvent, useState } from "react";
import { findPanelTarget, type PanelTarget } from "./shortcuts.ts";
import {
  EVERY_PANEL_SHOWN,
  findHidden,
  isEveryPanelHidden,
  showPanel,
  toggleEveryPanel,
  togglePanel,
  type PanelName,
  type Visibility,
} from "./visibility.ts";

type PanelMotion = "animated" | "instant";

export type Panels = {
  readonly hidden: ReadonlySet<PanelName>;
  readonly isEveryHidden: boolean;
  readonly motion: PanelMotion;
  readonly toggle: (target: PanelTarget) => void;
  readonly show: (name: PanelName) => void;
  readonly settle: () => void;
};

const applyTarget = (visibility: Visibility, target: PanelTarget): Visibility =>
  target === "every" ? toggleEveryPanel(visibility) : togglePanel(visibility, target);

export function usePanels(): Panels {
  const [visibility, setVisibility] = useState<Visibility>(EVERY_PANEL_SHOWN);
  const [motion, setMotion] = useState<PanelMotion>("instant");
  const toggleInstantly = useEffectEvent((target: PanelTarget) => {
    setMotion("instant");
    setVisibility((current) => applyTarget(current, target));
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (!event.metaKey && !event.ctrlKey) return;
      const target = findPanelTarget(event.code, event.altKey);
      if (target === null) return;
      event.preventDefault();
      toggleInstantly(target);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  return {
    hidden: findHidden(visibility),
    isEveryHidden: isEveryPanelHidden(visibility),
    motion,
    toggle: (target) => {
      setMotion("animated");
      setVisibility((current) => applyTarget(current, target));
    },
    show: (name) => {
      setMotion("instant");
      setVisibility((current) => showPanel(current, name));
    },
    settle: () => setMotion("instant"),
  };
}
