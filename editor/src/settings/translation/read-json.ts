import { isJson, type Json } from "../../document/json.ts";

export const readJson = (value: unknown): Json | undefined => (isJson(value) ? value : undefined);
