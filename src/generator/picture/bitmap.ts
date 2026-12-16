import { PICTURE_ROOM } from "../menu/limits.ts";
import type { Picture } from "../menu/model.ts";
import type { Reader } from "../menu/reader.ts";
import type { Path } from "../menu/problem.ts";

const PICTURE_PLACE_WORDING: Readonly<Record<Picture["place"], string>> = {
  full: "on the screen",
  text: "on a text page",
  titled: "under the title",
};

interface PictureOptions {
  source: string[];
  isInverted: boolean;
  place: Picture["place"];
  where: Path;
}

export function readPicture(reader: Reader, options: PictureOptions): number {
  const { source, place, where } = options;
  const {
    reportProblem,
    content: { pictures },
  } = reader;
  const room = PICTURE_ROOM[place];
  const width = Math.max(...source.map((row) => row.length));
  if (width > room.width || source.length > room.height)
    reportProblem(
      [...where, "pixels"],
      `The picture is ${width} by ${source.length}, and only ${room.width} by ${room.height} fit ${PICTURE_PLACE_WORDING[place]}. Make it smaller.`,
    );
  pictures.push(options);
  return pictures.length - 1;
}
