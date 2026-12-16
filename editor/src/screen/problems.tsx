import { Popover } from "@base-ui/react/popover";
import { useState } from "react";
import type { Place, Problem } from "../build/problem.ts";
import { Icon } from "../design-system/icon/icon.tsx";
import { VisuallyHidden } from "../design-system/visually-hidden/visually-hidden.tsx";
import "./problems.css";

const PLACE_SEPARATOR = " · ";

type ProblemsProperties = {
  problems: readonly Problem[];
  onShow: (place: Place) => void;
};

const formatCount = (count: number): string => (count === 1 ? "1 problem" : `${count} problems`);

const describePlace = ({ name, field }: Place): string =>
  field === null ? name : `${name}${PLACE_SEPARATOR}${field.label}`;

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
                  <button
                    type="button"
                    className="problems__problem"
                    onClick={() => {
                      setIsOpen(false);
                      onShow(problem.place);
                    }}
                  >
                    <span className="problems__place">{describePlace(problem.place)}</span>
                    <span className="problems__message">{problem.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
