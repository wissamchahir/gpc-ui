import { z } from "zod";
import { DRAW_IN_EDITOR } from "../../screens/draw-in-editor.ts";

export const rejectThreshold = () =>
  z.never({ error: `PNG files aren't supported, so ${DRAW_IN_EDITOR}.` }).optional();
