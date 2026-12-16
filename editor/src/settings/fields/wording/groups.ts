type Word = { readonly key: string; readonly label: string; readonly fallback: string };

export type Group = {
  readonly key: string | null;
  readonly title: string;
  readonly words: readonly Word[];
};

export const GROUPS: readonly Group[] = [
  {
    key: null,
    title: "Answers and values",
    words: [
      { key: "yes", label: "Accept", fallback: "Yes" },
      { key: "no", label: "Decline", fallback: "No" },
      { key: "on", label: "Switch on", fallback: "ON" },
      { key: "off", label: "Switch off", fallback: "OFF" },
      { key: "picked", label: "Count word", fallback: "on" },
      { key: "profile", label: "Profile name", fallback: "Profile" },
    ],
  },
  {
    key: "hints",
    title: "Hints",
    words: [
      { key: "open", label: "Open", fallback: "Open" },
      { key: "change", label: "Change", fallback: "Change" },
      { key: "run", label: "Run", fallback: "Run" },
      { key: "hold", label: "Hold", fallback: "Hold" },
      { key: "toggle", label: "Toggle", fallback: "Toggle" },
      { key: "pick", label: "Pick", fallback: "Pick" },
      { key: "back", label: "Back", fallback: "Back" },
      { key: "fold", label: "Fold", fallback: "Fold" },
      { key: "unfold", label: "Unfold", fallback: "Unfold" },
      { key: "edit", label: "Edit", fallback: "Edit" },
      { key: "done", label: "Done", fallback: "Done" },
      { key: "flip", label: "Flip", fallback: "Flip" },
    ],
  },
  {
    key: "steps",
    title: "Steps",
    words: [
      { key: "previous", label: "Previous", fallback: "Prev" },
      { key: "next", label: "Next", fallback: "Next" },
      { key: "finish", label: "Finish", fallback: "Done" },
    ],
  },
  {
    key: "digits",
    title: "Typing a number",
    words: [
      { key: "keep", label: "Keep", fallback: "Keep" },
      { key: "cancel", label: "Cancel", fallback: "Cancel" },
      { key: "to", label: "Range", fallback: "to" },
    ],
  },
  {
    key: "name",
    title: "Typing a name",
    words: [
      { key: "save", label: "Save", fallback: "Save" },
      { key: "back", label: "Back", fallback: "Back" },
      { key: "case", label: "Case", fallback: "Aa" },
      { key: "empty", label: "Empty name", fallback: "Needs a name" },
    ],
  },
  {
    key: "popup",
    title: "Row menu",
    words: [
      { key: "reset", label: "Reset", fallback: "Reset to default" },
      { key: "cancel", label: "Cancel", fallback: "Cancel" },
      { key: "rename", label: "Rename", fallback: "Rename" },
      { key: "copy", label: "Copy", fallback: "Copy to profile" },
    ],
  },
  {
    key: "titles",
    title: "Screen titles",
    words: [
      { key: "rename", label: "Rename", fallback: "RENAME" },
      { key: "copy", label: "Copy", fallback: "COPY TO" },
    ],
  },
  {
    key: "messages",
    title: "Notices",
    words: [
      { key: "reset", label: "Reset", fallback: "Reset to defaults" },
      { key: "copied", label: "Copied", fallback: "Profile copied" },
    ],
  },
  {
    key: "onlyHelp",
    title: "Wrong controller",
    words: [
      { key: "ps5", label: "PS5", fallback: "Needs a PS5 controller" },
      { key: "playstation", label: "PlayStation", fallback: "Needs a PlayStation controller" },
      { key: "xbox", label: "Xbox", fallback: "Needs an Xbox controller" },
    ],
  },
];
