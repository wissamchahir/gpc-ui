import { formatShortcutHint, type ShortcutName } from "../app/shortcuts.ts";
import { joinClassNames } from "../design-system/class-names.ts";
import { Divider } from "../design-system/divider/divider.tsx";
import { IconButton } from "../design-system/icon-button/icon-button.tsx";
import { IconLink } from "../design-system/icon-link/icon-link.tsx";
import type { IconName } from "../design-system/icon/paths.ts";
import type { Editor } from "../document/use-editor.ts";
import type { Files } from "../files/use-files.ts";
import "./app-rail.css";

const REPOSITORY_URL = "https://github.com/wissamchahir/gpc-ui";

type RailButtonProperties = {
  icon: IconName;
  label: string;
  shortcut?: ShortcutName;
  disabled?: boolean;
  onClick: () => void;
};

function RailButton({ icon, label, shortcut, disabled, onClick }: RailButtonProperties) {
  return (
    <IconButton
      shape="cell"
      side="right"
      icon={icon}
      label={label}
      disabled={disabled === true}
      onClick={onClick}
      {...(shortcut === undefined ? {} : { hint: formatShortcutHint(shortcut) })}
    />
  );
}

type AppRailProperties = { editor: Editor; files: Files; isBuilt: boolean; className: string };

export function AppRail({ editor, files, isBuilt, className }: AppRailProperties) {
  return (
    <nav className={joinClassNames("app-rail", className)} aria-label="File and history">
      <RailButton icon="new" label="New script" onClick={files.createNew} />
      <RailButton icon="open" label="Open" shortcut="open" onClick={files.open} />
      <RailButton icon="save" label="Save" shortcut="save" onClick={files.save} />
      <Divider />
      <RailButton
        icon="undo"
        label="Undo"
        shortcut="undo"
        disabled={!editor.canUndo}
        onClick={() => editor.dispatch({ kind: "undo" })}
      />
      <RailButton
        icon="redo"
        label="Redo"
        shortcut="redo"
        disabled={!editor.canRedo}
        onClick={() => editor.dispatch({ kind: "redo" })}
      />
      <div className="app-rail__end">
        <RailButton
          icon="download"
          label="Download script"
          disabled={!isBuilt}
          onClick={files.downloadScript}
        />
        <IconLink label="GitHub" icon="github" href={REPOSITORY_URL} side="right" />
      </div>
    </nav>
  );
}
