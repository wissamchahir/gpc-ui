import { findConstantValue, type Zen } from "gpc-ui/simulator/index.ts";
import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import { isSameController, readController, type Controller } from "./controller.ts";
import { hasNewInput, listChanges, NO_INPUTS, readInputs, type Inputs } from "./inputs.ts";

const INITIAL: Controller = { kind: "missing" };

function findGamepad(): Gamepad | null {
  return navigator.getGamepads().find((gamepad) => gamepad?.connected === true) ?? null;
}

function applyInputs(zen: Zen, previous: Inputs, next: Inputs): void {
  for (const [name, value] of listChanges(previous, next)) {
    const identifier = findConstantValue(name);
    if (identifier !== undefined) zen.setInput(identifier, value);
  }
}

export function useController(zen: RefObject<Zen | null>, onInput: () => void): Controller {
  const [controller, setController] = useState(INITIAL);
  const input = useEffectEvent(onInput);
  useEffect(() => {
    let shown = INITIAL;
    let previous = NO_INPUTS;
    let frame = 0;
    const tick = () => {
      const gamepad = findGamepad();
      const found = readController(gamepad);
      if (!isSameController(found, shown)) {
        shown = found;
        setController(found);
      }
      const next = gamepad !== null && found.kind === "supported" ? readInputs(gamepad) : NO_INPUTS;
      if (zen.current !== null) applyInputs(zen.current, previous, next);
      if (hasNewInput(previous, next)) input();
      previous = next;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [zen]);
  return controller;
}
