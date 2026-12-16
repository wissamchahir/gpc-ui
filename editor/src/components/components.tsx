import type { RefObject } from "react";
import { Button } from "../design-system/button/button.tsx";
import { Panel, PanelHead } from "../design-system/panel/panel.tsx";
import { ScrollArea } from "../design-system/scroll-area/scroll-area.tsx";
import { joinClassNames } from "../design-system/class-names.ts";
import type { Editor } from "../document/use-editor.ts";
import { findChildren } from "./children.ts";
import { useDrag } from "./drag.ts";
import { Layer } from "./layer.tsx";
import type { Removals } from "./removal.ts";
import { ScreenGrid } from "./screen-grid.tsx";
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
  const count = findChildren(editor.file, ["menu"])?.count ?? 0;
  return (
    <Panel
      element="nav"
      label="Components"
      className={joinClassNames("components", className)}
      ref={panel}
    >
      <PanelHead title="Components">
        <Button tone="quiet" aria-label="Add a component" onClick={onAdd}>
          Add
        </Button>
      </PanelHead>
      <ScreenGrid editor={editor} drag={drag} className="panel__fixed" onRemove={removals.remove} />
      <ScrollArea direction="vertical" className="panel__fill">
        <div className="components__menu">
          <Layer
            editor={editor}
            path={["menu"]}
            drag={drag}
            layout="row"
            title="Menu"
            note={{ kind: "count", count }}
            isEmphasized
            onRemove={null}
          />
          <Tree editor={editor} path={["menu"]} drag={drag} depth={0} onRemove={removals.remove} />
        </div>
      </ScrollArea>
      <UndoNotice removals={removals} className="panel__fixed" />
    </Panel>
  );
}
