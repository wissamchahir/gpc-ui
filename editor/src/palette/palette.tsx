import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import { useRef, type RefObject } from "react";
import { joinClassNames } from "../design-system/class-names.ts";
import { IconButton } from "../design-system/icon-button/icon-button.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import { readSelectedPath } from "../document/editor.ts";
import type { Editor } from "../document/use-editor.ts";
import { listChoiceGroups, type Choice, type ChoiceGroup } from "./choices.ts";
import { isChoiceMatch } from "./match.ts";
import { createPreview, type Preview } from "./preview.ts";
import { describeTarget } from "./target.ts";
import "./palette.css";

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
  const selected = readSelectedPath(editor.selection);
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
            keepHighlight
            filter={isChoiceMatch}
            onItemHighlighted={(choice: Choice | undefined) =>
              onPreview(choice === undefined ? null : createPreview(editor.file, choice))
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
              <IconButton
                shape="edge"
                side="bottom"
                icon="cross"
                label="Close"
                onClick={() => changeOpen(false)}
              />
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
