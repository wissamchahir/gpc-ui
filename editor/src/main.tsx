import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./design-system/scale.css";
import "./design-system/tokens.css";
import "./design-system/base.css";
import { App } from "./app/app.tsx";
import { TooltipProvider } from "./design-system/tooltip/tooltip.tsx";
import { EMPTY_FILE, type MenuFile } from "./document/menu-file.ts";
import { readAutosave } from "./files/autosave.ts";

const ROOT_IDENTIFIER = "root";

function render(element: HTMLElement, initialFile: MenuFile): void {
  createRoot(element).render(
    <StrictMode>
      <TooltipProvider>
        <App initialFile={initialFile} />
      </TooltipProvider>
    </StrictMode>,
  );
}

function readSavedFile(): Promise<MenuFile | null> {
  return readAutosave().catch((error: unknown) => {
    reportError(error);
    return null;
  });
}

const element = document.getElementById(ROOT_IDENTIFIER);
if (element === null) throw new Error("The page has no root element.");
readSavedFile()
  .then((saved) => render(element, saved ?? EMPTY_FILE))
  .catch(reportError);
