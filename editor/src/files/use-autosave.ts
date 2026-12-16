import { useEffect } from "react";
import type { MenuFile } from "../document/menu-file.ts";
import { writeAutosave } from "./autosave.ts";

const AUTOSAVE_DELAY_MILLISECONDS = 500;

export function useAutosave(file: MenuFile, onError: (error: unknown) => void): void {
  useEffect(() => {
    const timer = setTimeout(() => {
      writeAutosave(file).catch(onError);
    }, AUTOSAVE_DELAY_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [file, onError]);
}
