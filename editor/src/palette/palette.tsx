import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import { useRef, type RefObject } from "react";
import { joinClassNames } from "../design-system/class-names.ts";
import { Button } from "../design-system/button/button.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import { selectedPath } from "../document/editor.ts";
import type { Insertion } from "../document/insert.ts";
import type { Editor } from "../document/use-editor.ts";
import {
  describeTarget,
  listChoiceGroups,
  matchChoice,
  previewAction,
  type Choice,
  type ChoiceGroup,
} from "./choices.ts";
import "./palette.css";

export type Preview = { readonly label: string; readonly insertion: Insertion };

type PaletteProperties = {
  editor: Editor;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  container: RefObject<HTMLElement | null>;
  nameInput: RefObject<HTMLInputElement | null>;
  onPreview: (preview: Preview | null) => void;
  className: string;
};

export function Palette({
  editor,
  isOpen,
  onOpenChange,
  container,
  nameInput,
  onPreview,
  className,
}: PaletteProperties) {
  const hasPicked = useRef(false);
  const selected = selectedPath(editor.selection);
  const groups = listChoiceGroups(editor.file, selected);
  const changeOpen = (next: boolean) => {
    onPreview(null);
    onOpenChange(next);
  };
  const pick = (choice: Choice) => {
    hasPicked.current = true;
    editor.dispatch(choice.action);
    changeOpen(false);
  };
  const chooseFinalFocus = (): HTMLElement | boolean => {
    const isPicked = hasPicked.current;
    hasPicked.current = false;
    return isPicked ? (nameInput.current ?? true) : true;
  };
  return (
    <Dialog.Root open={isOpen} onOpenChange={changeOpen}>
      <Dialog.Portal container={container}>
        <Dialog.Popup
          className={joinClassNames("palette", className)}
          aria-label="Add a component"
          finalFocus={chooseFinalFocus}
        >
          <Autocomplete.Root
            items={groups}
            inline
            open
            autoHighlight="always"
            filter={matchChoice}
            onItemHighlighted={(choice: Choice | undefined) =>
              onPreview(
                choice === undefined
                  ? null
                  : { label: choice.label, insertion: previewAction(editor.file, choice.action) },
              )
            }
          >
            <div className="palette__head">
              <Autocomplete.Input
                className="palette__input"
                placeholder={`Add to ${describeTarget(editor.file, selected)}`}
                aria-label="Search components"
                spellCheck={false}
                autoComplete="off"
                data-1p-ignore=""
              />
              <Dialog.Close render={<Button tone="quiet" />}>Close</Dialog.Close>
            </div>
            <ScrollArea direction="vertical" className="palette__body">
              <Autocomplete.Empty>
                <p className="palette__empty">
                  Nothing is called “<Autocomplete.Value />
                  ”.
                </p>
              </Autocomplete.Empty>
              <Autocomplete.List className="palette__list">
                {(group: ChoiceGroup, index: number) => (
                  <Autocomplete.Group
                    key={group.value}
                    items={[...group.items]}
                    className={
                      index === 0 ? "palette__group" : "palette__group palette__group--separated"
                    }
                  >
                    <Autocomplete.GroupLabel className="palette__group-label">
                      {group.value}
                    </Autocomplete.GroupLabel>
                    <Autocomplete.Collection>
                      {(choice: Choice) => (
                        <Autocomplete.Item
                          key={choice.value}
                          value={choice}
                          className="palette__option"
                          onClick={() => pick(choice)}
                        >
                          {choice.label}
                        </Autocomplete.Item>
                      )}
                    </Autocomplete.Collection>
                  </Autocomplete.Group>
                )}
              </Autocomplete.List>
            </ScrollArea>
          </Autocomplete.Root>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
