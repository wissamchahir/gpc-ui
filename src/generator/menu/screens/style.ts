import type { ParsedMenuFile } from "../schema/file.ts";
import type { ListStyle } from "../schema/style.ts";

const DEFAULT_STYLE: Readonly<ListStyle> = {
  text: "small",
  title: true,
  look: "filled",
  editing: "direct",
  values: "plain",
  labels: "fit",
  scrollbar: "bar",
  hidden: "remove",
  placeholder: "arrow",
  dimmedLook: "strike",
  listEnds: "wrap",
  changedMark: "dot",
  headers: "lines",
  marker: "arrow",
  iconSpace: "aligned",
};

export const isListedWhenHidden = (style: ListStyle) =>
  style.hidden === "strike" || style.hidden === "dimmed";

export function readStyle(file: ParsedMenuFile): ListStyle {
  return {
    text: file.text ?? DEFAULT_STYLE.text,
    title: file.title ?? DEFAULT_STYLE.title,
    look: file.look ?? DEFAULT_STYLE.look,
    editing: file.editing ?? DEFAULT_STYLE.editing,
    values: file.values ?? DEFAULT_STYLE.values,
    labels: file.labels ?? DEFAULT_STYLE.labels,
    scrollbar: file.scrollbar ?? DEFAULT_STYLE.scrollbar,
    hidden: file.hidden ?? DEFAULT_STYLE.hidden,
    placeholder: file.placeholder ?? DEFAULT_STYLE.placeholder,
    dimmedLook: file.dimmedLook ?? DEFAULT_STYLE.dimmedLook,
    listEnds: file.listEnds ?? DEFAULT_STYLE.listEnds,
    changedMark: file.changedMark ?? DEFAULT_STYLE.changedMark,
    headers: file.headers ?? DEFAULT_STYLE.headers,
    marker: file.marker ?? DEFAULT_STYLE.marker,
    iconSpace: file.iconSpace ?? DEFAULT_STYLE.iconSpace,
  };
}
