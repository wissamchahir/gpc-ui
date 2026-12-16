import { z } from "zod";

export const requireStoredNumber = () => z.number({ error: "Use a number." });
