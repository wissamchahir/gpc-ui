import { useCopied } from "../clipboard/use-copied.ts";
import { formatSettingName } from "../document/identifiers.ts";
import "./setting-name.css";

export function SettingName({ identifier }: { identifier: string }) {
  const copier = useCopied(reportError);
  const name = formatSettingName(identifier);
  return (
    <div className="setting-name">
      <code className="setting-name__code">{name}</code>
      <button
        type="button"
        className="setting-name__copy"
        aria-label={copier.isCopied ? `Copied ${name}` : `Copy ${name}`}
        onClick={() => copier.copy(name)}
      >
        {copier.isCopied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
