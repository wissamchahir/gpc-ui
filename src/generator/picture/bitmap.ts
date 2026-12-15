import { PICTURE_ROOM } from "../menu/limits.ts";
import type { Picture } from "../menu/model.ts";
import type { Reader } from "../menu/reader.ts";

const PICTURE_PLACE_WORDING: Readonly<Record<Picture["place"], string>> = {
  full: "the screen",
  text: "a picture on a text page",
  titled: "the room under the title",
};

interface PictureOptions {
  source: string[];
  isInverted: boolean;
  place: Picture["place"];
  where: string;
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
      `${where} picture`,
      `it is ${width} by ${source.length}; ${PICTURE_PLACE_WORDING[place]} is at most ${room.width} by ${room.height}`,
    );
  pictures.push(options);
  return pictures.length - 1;
}
