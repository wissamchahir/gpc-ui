import { z } from "zod";
import { DRAW_IN_EDITOR } from "../menu/screens/draw-in-editor.ts";

const PICTURE_ROW_PATTERN = /^[#.]+$/;

export const PICTURE_ROWS_MESSAGE = 'give rows of # (lit) and . (dark), like [".##.", "#..#"]';

export const requirePicture = () =>
  z
    .array(
      z
        .string({ error: PICTURE_ROWS_MESSAGE })
        .regex(PICTURE_ROW_PATTERN, { error: PICTURE_ROWS_MESSAGE }),
      {
        error: (issue) =>
          typeof issue.input === "string" && issue.input.trim() !== ""
            ? `"${issue.input}" is a file name; ${DRAW_IN_EDITOR}`
            : PICTURE_ROWS_MESSAGE,
      },
    )
    .min(1, { error: PICTURE_ROWS_MESSAGE });
