import { readScreenTitle } from "gpc-ui/generator/menu/reader.ts";
import type { Field } from "./field.ts";

const TITLE_KEY = "title";

export const createTitleField = (description: string, placeholder: string): Field => ({
  key: TITLE_KEY,
  label: "Title",
  description,
  control: "text",
  placeholder,
});

export const showFallbackTitle = (field: Field, name: string): Field =>
  field.key === TITLE_KEY && field.control === "text" && name !== ""
    ? { ...field, placeholder: readScreenTitle({}, name) }
    : field;
