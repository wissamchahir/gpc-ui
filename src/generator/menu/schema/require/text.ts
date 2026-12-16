import { z } from "zod";

export const NEEDS_TEXT = "Add some text.";

export const requireText = () => z.string({ error: NEEDS_TEXT });

export const allowText = () => requireText().optional();
