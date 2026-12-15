import type { LibraryPart } from "../library/part.ts";
import { buildImageRecord, buildInvertedImageRecord } from "../declarations/image-record.ts";
import { readPictureRows } from "./rows.ts";
import { listScreensOfKind } from "../screens/read.ts";
import { listStarts } from "../measure/starts.ts";
import { encodeFlag } from "../declarations/encode-flag.ts";
import { buildByteArray } from "../declarations/arrays.ts";

const isPictureScreen = (kind: string) => kind === "picture";

export const picturePart: LibraryPart = {
  name: "picture",
  file: "picture/library",
  screenKind: "picture",
  isUsed: (menu) => listScreensOfKind(menu, "picture").length > 0,
  buildHeader: (menu) => {
    const pictures = listScreensOfKind(menu, "picture").map((screen) => {
      const rows = readPictureRows(screen.source?.["pixels"]);
      return screen.source?.["invert"] === true
        ? buildInvertedImageRecord(rows)
        : buildImageRecord(rows);
    });
    const pictureStarts = listStarts(
      menu.screens.map((screen) => encodeFlag(isPictureScreen(screen.kind))),
    );
    return [
      buildByteArray(
        "SCREENS_PICTURE",
        menu.screens.map((screen, index) =>
          isPictureScreen(screen.kind) ? (pictureStarts[index] ?? 0) : 0,
        ),
      ),
      buildByteArray(
        "PICTURE_WIDTH",
        pictures.map((picture) => picture.width),
      ),
      buildByteArray(
        "PICTURE_HEIGHT",
        pictures.map((picture) => picture.height),
      ),
      `const image PICTURE_IMAGE[] = {\n${pictures.map((picture) => `    ${picture.record}`).join(",\n")}\n};`,
    ];
  },
  placeholders: [],
};
