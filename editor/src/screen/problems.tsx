import { Button as BaseButton } from "@base-ui/react/button";
import { Popover } from "@base-ui/react/popover";
import { useState } from "react";
import type { Place, Problem } from "../build/problem.ts";
import { Icon } from "../design-system/icon/icon.tsx";
import { VisuallyHidden } from "../design-system/visually-hidden/visually-hidden.tsx";
import "./problems.css";

const PLACE_SEPARATOR = " · ";
const CODE_LABEL = "Your code";

type ProblemsProperties = {
  problems: readonly Problem[];
  onShow: (place: Place) => void;
};

const formatCount = (count: number): string => (count === 1 ? "1 problem" : `${count} problems`);

function describePlace(place: Place): string {
  switch (place.kind) {
    case "component":
      return place.field === null
        ? place.name
        : `${place.name}${PLACE_SEPARATOR}${place.field.label}`;
    case "code":
      return place.line === null ? CODE_LABEL : `${CODE_LABEL}${PLACE_SEPARATOR}Line ${place.line}`;
    default: {
      const unhandled: never = place;
      return unhandled;
    }
  }
}

export function Problems({ problems, onShow }: ProblemsProperties) {
  const [isOpen, setIsOpen] = useState(false);
  if (problems.length === 0) return null;
  const count = formatCount(problems.length);
  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger className="problems">
        <Icon name="error" />
        {count}
      </Popover.Trigger>
      <VisuallyHidden element="span" role="status">
        {count}
      </VisuallyHidden>
      <Popover.Portal>
        <Popover.Positioner className="popup__positioner" side="bottom" align="end">
          <Popover.Popup className="popup problems__popup">
            <ul>
              {problems.map((problem, index) => (
                <li key={index}>
                  <BaseButton
                    className="problems__problem"
                    onClick={() => {
                      setIsOpen(false);
                      onShow(problem.place);
                    }}
                  >
                    <span className="problems__place">{describePlace(problem.place)}</span>
                    <span className="problems__message">{problem.message}</span>
                  </BaseButton>
                </li>
              ))}
            </ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
