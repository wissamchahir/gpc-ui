import type { ResolvedMenu } from "../resolve/model.ts";
import { buildImageRecord } from "../declarations/image-record.ts";
import { readPictureRows } from "./rows.ts";

export function collectIconRecords(menu: ResolvedMenu) {
  const keys: string[] = [];
  const records: ReturnType<typeof buildImageRecord>[] = [];
  const indexes = menu.items.map((item) => {
    const rows = readPictureRows(item.source["icon"]);
    if (!rows.length) return null;
    const key = rows.join("\n");
    if (!keys.includes(key)) {
      keys.push(key);
      records.push(buildImageRecord(rows));
    }
    return keys.indexOf(key);
  });
  return { indexes, records };
}
