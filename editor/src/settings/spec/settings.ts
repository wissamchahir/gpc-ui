import { UNIT_SUGGESTIONS } from "./units.ts";
import { SECTION_TITLES } from "./section-titles.ts";
import { createTitleField } from "./title-field.ts";
import { createRangeField } from "./range-field.ts";
import type { KindSpec } from "./kind-spec.ts";

export const SETTINGS: readonly KindSpec[] = [
  {
    key: "switch",
    label: "Switch",
    sections: [
      {
        title: SECTION_TITLES.value,
        isOptional: false,
        fields: [
          {
            key: "default",
            label: "Starts on",
            control: "switch",
            description: "Turns the switch on when the menu first opens, instead of off.",
          },
          {
            key: "look",
            label: "Style",
            description: "Sets how the switch is drawn on the screen, with text by default.",
            control: "select",
            options: [
              { value: "words", label: "Text" },
              { value: "checkbox", label: "Checkbox" },
              { value: "toggle", label: "Toggle" },
              { value: "dot", label: "Dot" },
            ],
            fallback: "words",
          },
        ],
      },
      {
        title: "Text",
        isOptional: true,
        fields: [
          {
            key: "on",
            label: "On text",
            description: "Text shown while the switch is on, instead of On.",
            control: "text",
            placeholder: "Armed",
            showWhen: { key: "look", is: "words" },
          },
          {
            key: "off",
            label: "Off text",
            description: "Text shown while the switch is off, instead of Off.",
            control: "text",
            placeholder: "Safe",
            showWhen: { key: "look", is: "words" },
          },
        ],
      },
    ],
  },
  {
    key: "number",
    label: "Number",
    sections: [
      {
        title: SECTION_TITLES.value,
        isOptional: false,
        fields: [
          createRangeField("Sets the lowest and highest number the player can pick.", ["0", "100"]),
          {
            key: "default",
            label: "Starts at",
            description: "Sets the number shown when the menu first opens, the lowest by default.",
            control: "number",
            placeholder: "50",
          },
          {
            key: "unit",
            label: "Unit",
            description: "Shows a short text after the number, like % or ms.",
            control: "unit",
            suggestions: UNIT_SUGGESTIONS,
          },
        ],
      },
      {
        title: SECTION_TITLES.precision,
        isOptional: true,
        fields: [
          {
            key: "decimals",
            label: "Decimals",
            description: "Shows digits after the point, none by default.",
            control: "decimals",
          },
          {
            key: "step",
            label: "Step",
            description: "Sets how much the number changes with each press, 1 by default.",
            control: "number",
            placeholder: "5",
          },
        ],
      },
      {
        title: "Editing",
        isOptional: true,
        fields: [
          {
            key: "edit",
            label: "Edit with",
            description:
              "Lets the player type digits or press buttons, depending on how wide the range is by default.",
            control: "segmented",
            options: [
              { value: "digits", label: "Digits" },
              { value: "buttons", label: "Buttons" },
            ],
            fallback: "buttons",
          },
          {
            key: "wrap",
            label: "Wraps around",
            description:
              "Jumps from the highest number back to the lowest, and the other way round.",
            control: "switch",
          },
        ],
      },
      {
        title: "Bar",
        isOptional: true,
        fields: [
          {
            key: "bar",
            label: "Shows as bar",
            description: "Shows a bar under the value instead of the number alone.",
            control: "switch",
          },
          {
            key: "look",
            label: "Style",
            description: "Sets how the bar is drawn, as a fill by default.",
            control: "select",
            options: [
              { value: "fill", label: "Fill" },
              { value: "handle", label: "Handle" },
              { value: "ticks", label: "Ticks" },
              { value: "segments", label: "Segments" },
              { value: "big", label: "Large" },
            ],
            fallback: "fill",
            showWhen: { key: "bar", is: true },
          },
          {
            key: "limits",
            label: "Shows ends",
            description: "Writes the lowest and highest number at the two ends of the bar.",
            control: "switch",
            showWhen: { key: "bar", is: true },
          },
        ],
      },
    ],
  },
  {
    key: "range",
    label: "Range",
    sections: [
      {
        title: SECTION_TITLES.value,
        isOptional: false,
        fields: [
          createRangeField("Sets the lowest and highest number the player can pick.", ["0", "500"]),
          {
            key: "default",
            label: "Starts at",
            description: "Sets the low and high numbers shown when the menu first opens.",
            control: "pair",
            labels: ["Low", "High"],
            placeholders: ["80", "120"],
          },
          {
            key: "unit",
            label: "Unit",
            description: "Shows a short text after both numbers, like % or ms.",
            control: "unit",
            suggestions: UNIT_SUGGESTIONS,
          },
        ],
      },
      {
        title: SECTION_TITLES.precision,
        isOptional: true,
        fields: [
          {
            key: "decimals",
            label: "Decimals",
            description: "Shows digits after the point on both numbers, none by default.",
            control: "decimals",
          },
          {
            key: "step",
            label: "Step",
            description: "Sets how much either number changes with each press, 1 by default.",
            control: "number",
            placeholder: "10",
          },
          {
            key: "gap",
            label: "Smallest gap",
            description: "Keeps the low and high numbers at least this far apart.",
            control: "number",
            placeholder: "20",
            minimum: 0,
          },
        ],
      },
    ],
  },
  {
    key: "choice",
    label: "Choice",
    sections: [
      {
        title: SECTION_TITLES.options,
        isOptional: false,
        fields: [
          {
            key: "options",
            label: "Options",
            description: "Lists the choices the player picks from, at least two.",
            control: "list",
            itemLabel: "Option",
            placeholders: ["Semi", "Burst", "Auto"],
            addLabel: "Add option",
          },
          {
            key: "default",
            label: "Starts at",
            description:
              "Sets the option selected when the menu first opens, the first one by default.",
            control: "option",
            listKey: "options",
          },
        ],
      },
      {
        title: "Style",
        isOptional: true,
        fields: [
          {
            key: "look",
            label: "Style",
            description: "Sets how the options are drawn, as a single row by default.",
            control: "segmented",
            options: [
              { value: "plain", label: "Plain" },
              { value: "segments", label: "Segments" },
              { value: "radio", label: "Marked" },
            ],
            fallback: "plain",
          },
          {
            key: "mark",
            label: "Mark",
            description:
              "Sets how the selected option is marked in the list, with a dot by default.",
            control: "select",
            options: [
              { value: "dot", label: "Dot" },
              { value: "filled", label: "Filled" },
              { value: "check", label: "Check" },
              { value: "highlight", label: "Highlight" },
            ],
            fallback: "dot",
            showWhen: { key: "look", is: "radio" },
          },
          {
            key: "pick",
            label: "Pick with",
            description:
              "Lets the player pick from a list or cycle through options, depending on how many there are.",
            control: "segmented",
            options: [
              { value: "list", label: "List" },
              { value: "cycle", label: "Cycle" },
            ],
            fallback: "cycle",
          },
          createTitleField(
            "Sets the heading above the list of options, the label by default.",
            "Fire mode",
          ),
        ],
      },
    ],
  },
  {
    key: "multiple",
    label: "Multiple",
    sections: [
      {
        title: SECTION_TITLES.options,
        isOptional: false,
        fields: [
          {
            key: "options",
            label: "Options",
            description: "Lists the options the player switches on, from 2 to 15.",
            control: "list",
            itemLabel: "Option",
            placeholders: ["Rapid fire", "Anti-recoil", "Drop shot"],
            addLabel: "Add option",
          },
          {
            key: "default",
            label: "Starts at",
            description: "Sets the options switched on when the menu first opens, none by default.",
            control: "options",
            listKey: "options",
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [
          createTitleField(
            "Sets the heading above the list of options, the label by default.",
            "Mods",
          ),
        ],
      },
    ],
  },
];
