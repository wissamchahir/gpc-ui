import type { RefObject } from "react";
import { IconButton } from "../design-system/icon-button/icon-button.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import { joinClassNames } from "../design-system/class-names.ts";
import { ROOT_MENU_KIND } from "../catalog/kinds.ts";
import { ROOT_MENU_PATH } from "../document/structure.ts";
import type { Editor } from "../document/use-editor.ts";
import { findChildren } from "./children.ts";
import { useDrag } from "./drag.ts";
import { Parts } from "./parts.tsx";
import { Layer } from "./layer.tsx";
import type { Removals } from "./removal.ts";
import { ScreenGrid } from "./screen-grid.tsx";
import { ScriptName } from "./script-name.tsx";
import { Tree } from "./tree.tsx";
import { UndoNotice } from "./undo-notice.tsx";
import "./components.css";

type ComponentsProperties = {
  editor: Editor;
  removals: Removals;
  panel: RefObject<HTMLElement | null>;
  className: string;
  onAdd: () => void;
};

export function Components({ editor, removals, panel, className, onAdd }: ComponentsProperties) {
  const drag = useDrag();
  const count = findChildren(editor.file, ROOT_MENU_PATH)?.count ?? 0;
  return (
    <Panel
      element="nav"
      label="Components"
      className={joinClassNames("components", className)}
      ref={panel}
    >
      <PanelHead title={<ScriptName editor={editor} />}>
        <IconButton shape="edge" side="bottom" icon="add" label="Add a component" onClick={onAdd} />
      </PanelHead>
      <ScreenGrid editor={editor} drag={drag} className="panel__fixed" onRemove={removals.remove} />
      <ScrollArea direction="vertical" className="panel__fill">
        {editor.canvas && (
          <Parts editor={editor} canvas={editor.canvas} drag={drag} onRemove={removals.remove} />
        )}
        <div className="components__menu">
          <Layer
            editor={editor}
            path={ROOT_MENU_PATH}
            drag={drag}
            layout="row"
            title={ROOT_MENU_KIND.label}
            note={{ kind: "count", count }}
            emphasis="emphasized"
            onRemove={null}
          />
          <Tree
            editor={editor}
            path={ROOT_MENU_PATH}
            drag={drag}
            nesting="root"
            onRemove={removals.remove}
          />
        </div>
      </ScrollArea>
      <UndoNotice removals={removals} className="panel__fixed" />
    </Panel>
  );
}
