import { ALIGNMENTS } from "./choices.ts";
import type { Field } from "./field.ts";
import type { KindSpec } from "./kind-spec.ts";
import type { Section } from "./section.ts";
import { SECTION_TITLES } from "./section-titles.ts";
import { createTitleField } from "./title-field.ts";
import { PIXEL_SUFFIX } from "./units.ts";

const layout: Field = {
  key: "layout",
  label: "Layout",
  description: "How the rows are arranged on the screen.",
  control: "select",
  fallback: "list",
  options: [
    { value: "list", label: "List" },
    { value: "grid", label: "Icon grid" },
    { value: "paged", label: "Pages" },
    { value: "selector", label: "One item" },
    { value: "carousel", label: "Carousel" },
  ],
};

const numbered: Field = {
  key: "numbered",
  label: "Numbered",
  description: "Puts a number in front of each row.",
  control: "switch",
  showWhen: { key: "layout", is: "list" },
};

const columns: Field = {
  key: "columns",
  label: "Columns",
  description: "How many icons sit side by side, or Auto to fit as many as the screen allows.",
  control: "number",
  placeholder: "Auto",
  minimum: 0,
  maximum: 8,
  step: 1,
  showWhen: { key: "layout", is: "grid" },
};

const gap: Field = {
  key: "gap",
  label: "Gap",
  description: "Space between the icons, in pixels.",
  control: "number",
  placeholder: "4",
  suffix: PIXEL_SUFFIX,
  minimum: 0,
  maximum: 20,
  step: 1,
  showWhen: { key: "layout", is: "grid" },
};

const align: Field = {
  key: "align",
  label: "Align",
  description: "Where the icons sit when a row is not full.",
  control: "segmented",
  fallback: "center",
  options: ALIGNMENTS,
  showWhen: { key: "layout", is: "grid" },
};

const pageLabel: Field = {
  key: "pageLabel",
  label: "Page prefix",
  description: "Text before the page number in the corner, like SENS1 instead of 1/3.",
  control: "text",
  placeholder: "SENS",
  showWhen: { key: "layout", is: "paged" },
};

const title: Field = createTitleField("Name shown at the top of this screen.", "SENSITIVITY");

const layoutSection: Section = {
  title: SECTION_TITLES.layout,
  isOptional: false,
  fields: [layout, numbered],
};
const titleSection: Section = { title: SECTION_TITLES.title, isOptional: true, fields: [title] };
const gridSection: Section = { title: "Grid", isOptional: true, fields: [columns, gap, align] };
const pagedSection: Section = { title: "Pages", isOptional: true, fields: [pageLabel] };

export const NAVIGATION: readonly KindSpec[] = [
  {
    key: "root",
    label: "Menu",
    sections: [layoutSection, gridSection, pagedSection],
  },
  {
    key: "menu",
    label: "Submenu",
    sections: [layoutSection, titleSection, gridSection, pagedSection],
  },
  {
    key: "tabs",
    label: "Tabs",
    sections: [],
  },
  {
    key: "page",
    label: "Page",
    sections: [],
  },
  {
    key: "header",
    label: "Header",
    sections: [
      {
        title: "Folding",
        isOptional: false,
        fields: [
          {
            key: "fold",
            label: "Fold",
            description:
              "Whether players can fold the rows below, and if they start open or closed.",
            control: "segmented",
            fallback: "fixed",
            options: [
              { value: "fixed", label: "Fixed" },
              { value: "open", label: "Open" },
              { value: "folded", label: "Closed" },
            ],
          },
        ],
      },
    ],
  },
  {
    key: "action",
    label: "Action",
    sections: [
      {
        title: "Action",
        isOptional: false,
        fields: [
          {
            key: "do",
            label: "Type",
            description: "Runs your own code, resets every setting, or closes the menu.",
            control: "segmented",
            fallback: "custom",
            options: [
              { value: "custom", label: "Custom" },
              { value: "reset", label: "Reset" },
              { value: "close", label: "Close" },
            ],
          },
          {
            key: "then",
            label: "After",
            description: "Where the menu goes once the action has run.",
            control: "select",
            fallback: "stay",
            options: [
              { value: "stay", label: "Stay here" },
              { value: "back", label: "Go back" },
              { value: "home", label: "First screen" },
              { value: "close", label: "Close menu" },
            ],
          },
        ],
      },
      {
        title: "Confirm",
        isOptional: true,
        fields: [
          {
            key: "confirm",
            label: "Question",
            description: "Asks this before the action runs, so players can say no.",
            control: "text",
            placeholder: "Reset tuning?",
          },
          {
            key: "hold",
            label: "Hold to run",
            description:
              "Players hold the button down to run the action, instead of answering a question.",
            control: "switch",
          },
        ],
      },
    ],
  },
  {
    key: "profiles",
    label: "Profiles",
    sections: [
      {
        title: "Screen",
        isOptional: true,
        fields: [
          createTitleField("Name shown at the top of the profiles screen.", "PROFILES"),
          {
            key: "edit",
            label: "Edit screen",
            description: "The screen that opens from the Edit entry, to change the chosen profile.",
            control: "screen",
            placeholder: "None",
          },
        ],
      },
    ],
  },
  {
    key: "profile",
    label: "Profile",
    sections: [],
  },
];
