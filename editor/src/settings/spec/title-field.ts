import type { Field } from "./field.ts";

export const createTitleField = (description: string, placeholder: string): Field => ({
  key: "title",
  label: "Title",
  description,
  control: "text",
  placeholder,
});
