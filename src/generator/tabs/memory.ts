import type { LibraryPart } from "../library/part.ts";
import { isTabbedScreen } from "../screens/read.ts";

export const tabMemoryPart: LibraryPart = {
  name: "tab-memory",
  file: "tabs/memory",
  isUsed: (menu) => menu.screens.some(isTabbedScreen) && menu.model.shouldRememberCursor,
  buildHeader: (menu) => [`define TAB_SLOTS = ${menu.screens.length};`],
  placeholders: [
    { kind: "function", name: "reset_tab_memory" },
    { kind: "function", name: "leave_tab" },
    { kind: "function", name: "arrive_at_tab" },
  ],
};
