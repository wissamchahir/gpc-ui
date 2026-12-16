import { readName } from "../catalog/describe.ts";
import { SCREEN_KEYS, SCREEN_KIND_BY_KEY, type ScreenKey } from "../catalog/kinds.ts";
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
  screenKey: ScreenKey;
  drag: Drag;
  onRemove: (path: Path) => void;
};

function Slot({ editor, screenKey, drag, onRemove }: SlotProperties) {
  const label = SCREEN_KIND_BY_KEY[screenKey].label;
  if (editor.file[screenKey] === undefined)
    return (
      <div className="layer layer--cell layer--off">
        <button
          type="button"
          className="layer__button"
          onClick={() => editor.dispatch({ kind: "add-screen", key: screenKey })}
        >
          <span className="layer__title">{label}</span>
          <span className="layer__note layer__note--text">{HIDDEN_NOTE}</span>
        </button>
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
      note={{ kind: "text", text: name !== "" && name !== label ? name : SHOWN_NOTE }}
      isEmphasized={false}
      onRemove={onRemove}
    />
  );
}

type ScreenGridProperties = Omit<SlotProperties, "screenKey"> & { className: string };

export function ScreenGrid({ className, ...properties }: ScreenGridProperties) {
  return (
    <ul className={joinClassNames("screen-grid", className)}>
      {SCREEN_KEYS.map((screenKey) => (
        <li key={screenKey} className="screen-grid__slot">
          <Slot {...properties} screenKey={screenKey} />
        </li>
      ))}
    </ul>
  );
}
