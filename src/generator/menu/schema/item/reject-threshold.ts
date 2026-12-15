import { z } from "zod";
import { DRAW_IN_EDITOR } from "../../screens/draw-in-editor.ts";

export const rejectThreshold = () =>
  z.never({ error: `"threshold" was for a PNG file; ${DRAW_IN_EDITOR}` }).optional();
