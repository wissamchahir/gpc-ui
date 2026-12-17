import { Button as BaseButton } from "@base-ui/react/button";
import { readName } from "../catalog/describe.ts";
import { SCREEN_KINDS, type ScreenKind } from "../catalog/kinds.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import type { Path } from "../document/path.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Drag } from "./drag.ts";
import { Layer } from "./layer.tsx";
import "./screen-grid.css";

const SHOWN_NOTE = "On";
const HIDDEN_NOTE = "Off";

type SlotProperties = {
  editor: Editor;
  kind: ScreenKind;
  drag: Drag;
  onRemove: (path: Path) => void;
};

function Slot({ editor, kind, drag, onRemove }: SlotProperties) {
  const { key: screenKey, label } = kind;
  if (editor.file[screenKey] === undefined || editor.file[screenKey] === false)
    return (
      <div className="layer layer--cell layer--off">
        <BaseButton
          className="layer__button"
          onClick={() => editor.dispatch({ kind: "add-screen", key: screenKey })}
        >
          <span className="layer__title">{label}</span>
          <span className="layer__note layer__note--text">{HIDDEN_NOTE}</span>
        </BaseButton>
      </div>
    );
  const name = readName(editor.file, [screenKey]);
  return (
    <Layer
      editor={editor}
      path={[screenKey]}
      drag={drag}
      layout="cell"
      title={label}
      note={{ kind: "text", text: name !== null && name !== label ? name : SHOWN_NOTE }}
      emphasis="plain"
      onRemove={onRemove}
    />
  );
}

type ScreenGridProperties = Omit<SlotProperties, "kind"> & { className: string };

export function ScreenGrid({ className, ...properties }: ScreenGridProperties) {
  return (
    <ul className={joinClassNames("screen-grid", className)}>
      {SCREEN_KINDS.map((kind) => (
        <li key={kind.key} className="screen-grid__slot">
          <Slot {...properties} kind={kind} />
        </li>
      ))}
    </ul>
  );
}
