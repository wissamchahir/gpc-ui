import { formatMenuFile, parseMenuFile, type MenuFile } from "../document/menu-file.ts";

const DATABASE_NAME = "gpc-ui";
const DATABASE_VERSION = 1;
const STORE_NAME = "autosave";
const ENTRY_KEY = "menu-file";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.addEventListener("upgradeneeded", () => request.result.createObjectStore(STORE_NAME));
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () =>
      reject(request.error ?? new Error("IndexedDB failed to open.")),
    );
  });
}

function runRequest<Result>(request: IDBRequest<Result>): Promise<Result> {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () =>
      reject(request.error ?? new Error("IndexedDB request failed.")),
    );
  });
}

export async function readAutosave(): Promise<MenuFile | null> {
  const database = await openDatabase();
  try {
    const stored: unknown = await runRequest(
      database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(ENTRY_KEY),
    );
    return typeof stored === "string" ? parseMenuFile(stored) : null;
  } finally {
    database.close();
  }
}

export async function writeAutosave(file: MenuFile): Promise<void> {
  const database = await openDatabase();
  try {
    await runRequest(
      database
        .transaction(STORE_NAME, "readwrite")
        .objectStore(STORE_NAME)
        .put(formatMenuFile(file), ENTRY_KEY),
    );
  } finally {
    database.close();
  }
}
