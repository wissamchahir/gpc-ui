import { SECTION_TITLES } from "./section-titles.ts";
import { createTitleField } from "./title-field.ts";
import { createRangeField } from "./range-field.ts";
import { PIXEL_SUFFIX } from "./units.ts";
import { ALIGNMENTS, COMPLETIONS, TEXT_SIZES, TEXT_SIZES_WITH_AUTO } from "./choices.ts";
import type { KindSpec } from "./kind-spec.ts";

export const DISPLAY: readonly KindSpec[] = [
  {
    key: "text",
    label: "Text",
    sections: [
      {
        title: SECTION_TITLES.content,
        isOptional: false,
        fields: [
          {
            key: "body",
            label: "Text",
            description: "The words shown on the page, which scroll when they do not fit.",
            control: "paragraph",
            placeholder: "Hold L2 to steady recoil.",
          },
          {
            key: "look",
            label: "Style",
            description: "Plain shows a page of text, Result shows a short message with a button.",
            control: "segmented",
            options: [
              { value: "plain", label: "Plain" },
              { value: "result", label: "Result" },
            ],
            fallback: "plain",
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [createTitleField("Shown at the top of the page.", "Recoil guide")],
      },
      {
        title: "Result",
        isOptional: true,
        fields: [
          {
            key: "button",
            label: "Button",
            description: "The text on the button the player presses to continue.",
            control: "text",
            placeholder: "OK",
            showWhen: { key: "look", is: "result" },
          },
          {
            key: "do",
            label: "When done",
            description: "What the menu does after the player presses the button.",
            control: "select",
            options: COMPLETIONS,
            fallback: "back",
            showWhen: { key: "look", is: "result" },
          },
        ],
      },
      {
        title: SECTION_TITLES.layout,
        isOptional: true,
        fields: [
          {
            key: "align",
            label: "Align",
            description: "Places each line of text on the left, center or right.",
            control: "segmented",
            options: ALIGNMENTS,
            fallback: "left",
          },
          {
            key: "roll",
            label: "Scroll every",
            description: "Moves to the next line after this long, or stays still when empty.",
            control: "duration",
            unit: "milliseconds",
            placeholder: "700",
            minimum: 100,
            maximum: 10000,
            step: 100,
          },
          {
            key: "columns",
            label: "Columns",
            description: "Splits the text into side-by-side columns.",
            control: "number",
            placeholder: "2",
            minimum: 2,
            maximum: 4,
            step: 1,
          },
          {
            key: "gap",
            label: "Gap",
            description: "Space between the columns, in pixels.",
            control: "number",
            placeholder: "6",
            suffix: PIXEL_SUFFIX,
            minimum: 0,
            maximum: 30,
            step: 1,
          },
        ],
      },
      {
        title: SECTION_TITLES.picture,
        isOptional: true,
        fields: [
          {
            key: "pixels",
            label: "Picture",
            description: "A small picture drawn on the page beside the text.",
            control: "pixels",
            width: 128,
            height: 30,
          },
          {
            key: "invert",
            label: "Invert",
            description: "Swaps the light and dark pixels of the picture.",
            control: "switch",
          },
        ],
      },
    ],
  },
  {
    key: "picture",
    label: "Picture",
    sections: [
      {
        title: SECTION_TITLES.picture,
        isOptional: false,
        fields: [
          {
            key: "pixels",
            label: "Picture",
            description: "The picture shown on the screen, drawn pixel by pixel.",
            control: "pixels",
            width: 128,
            height: 51,
          },
          {
            key: "invert",
            label: "Invert",
            description: "Swaps the light and dark pixels of the picture.",
            control: "switch",
          },
          {
            key: "full",
            label: "Full screen",
            description: "Fills the whole screen and hides the title.",
            control: "switch",
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [createTitleField("Shown above the picture.", "Crosshair")],
      },
    ],
  },
  {
    key: "info",
    label: "Info",
    sections: [
      {
        title: SECTION_TITLES.value,
        isOptional: false,
        fields: [
          {
            key: "value",
            label: "Variable",
            description: "The variable whose value the row shows.",
            control: "variable",
            placeholder: "battery_level",
          },
          {
            key: "look",
            label: "Style",
            description: "How the value shows on the row.",
            control: "select",
            options: [
              { value: "plain", label: "Number" },
              { value: "big", label: "Large number" },
              { value: "bar", label: "Bar" },
              { value: "graph", label: "Graph" },
              { value: "onOff", label: "On or off" },
            ],
            fallback: "plain",
          },
          {
            key: "unit",
            label: "Unit",
            description: "Text shown after the number, like % or ms.",
            control: "unit",
            suggestions: ["%", "ms", "s", "x", "hp"],
          },
          createRangeField("The lowest and highest value the variable can have.", ["0", "100"]),
          {
            key: "low",
            label: "Warn under",
            description: "Inverts the bar while the value is under this number.",
            control: "number",
            placeholder: "20",
            step: 1,
            showWhen: { key: "look", is: "bar" },
          },
          {
            key: "high",
            label: "Warn over",
            description: "Inverts the bar while the value is over this number.",
            control: "number",
            placeholder: "90",
            step: 1,
            showWhen: { key: "look", is: "bar" },
          },
        ],
      },
      {
        title: "Graph",
        isOptional: true,
        fields: [
          {
            key: "samples",
            label: "Points",
            description: "How many recent values the graph plots.",
            control: "number",
            placeholder: "16",
            minimum: 8,
            maximum: 32,
            step: 1,
            showWhen: { key: "look", is: "graph" },
          },
          {
            key: "every",
            label: "Interval",
            description: "How many milliseconds pass between two plotted values.",
            control: "duration",
            unit: "milliseconds",
            placeholder: "100",
            minimum: 20,
            maximum: 2000,
            step: 10,
            showWhen: { key: "look", is: "graph" },
          },
        ],
      },
    ],
  },
  {
    key: "progress",
    label: "Progress",
    sections: [
      {
        title: SECTION_TITLES.value,
        isOptional: false,
        fields: [
          {
            key: "value",
            label: "Variable",
            description: "The variable that fills the bar as it grows.",
            control: "variable",
            placeholder: "reload_progress",
          },
          createRangeField("The values at which the bar is empty and full.", ["0", "100"]),
          {
            key: "look",
            label: "Style",
            description: "Fills as a bar, as segments or as a percent number.",
            control: "segmented",
            options: [
              { value: "bar", label: "Bar" },
              { value: "segments", label: "Segments" },
              { value: "percent", label: "Percent" },
            ],
            fallback: "bar",
          },
        ],
      },
      {
        title: SECTION_TITLES.layout,
        isOptional: true,
        fields: [
          {
            key: "anchor",
            label: "Position",
            description: "Where on the screen the progress shows.",
            control: "anchor",
            fallback: "center",
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [createTitleField("Shown near the progress.", "Reloading")],
      },
    ],
  },
  {
    key: "graph",
    label: "Graph",
    sections: [
      {
        title: SECTION_TITLES.value,
        isOptional: false,
        fields: [
          {
            key: "value",
            label: "Variable",
            description: "The variable plotted on the page.",
            control: "variable",
            placeholder: "stick_speed",
          },
          createRangeField("The values at the bottom and top of the plot.", ["0", "100"]),
          {
            key: "unit",
            label: "Unit",
            description: "Text shown beside the values, like % or ms.",
            control: "unit",
            suggestions: ["%", "ms", "px", "x", "hp"],
          },
        ],
      },
      {
        title: "Plot",
        isOptional: true,
        fields: [
          {
            key: "samples",
            label: "Points",
            description: "How many recent values the graph plots.",
            control: "number",
            placeholder: "64",
            minimum: 8,
            maximum: 64,
            step: 1,
          },
          {
            key: "every",
            label: "Interval",
            description: "How many milliseconds pass between two plotted values.",
            control: "duration",
            unit: "milliseconds",
            placeholder: "100",
            minimum: 20,
            maximum: 2000,
            step: 10,
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [createTitleField("Shown at the top of the page.", "Stick speed")],
      },
    ],
  },
  {
    key: "gauge",
    label: "Gauge",
    sections: [
      {
        title: SECTION_TITLES.value,
        isOptional: false,
        fields: [
          {
            key: "value",
            label: "Variable",
            description:
              "The variable the dial shows, or leave it empty for a dial the player turns.",
            control: "variable",
            placeholder: "recoil_strength",
          },
          createRangeField("The values at the two ends of the dial.", ["0", "100"]),
          {
            key: "unit",
            label: "Unit",
            description: "Text shown after the number, like % or ms.",
            control: "unit",
            suggestions: ["%", "°", "x", "ms", "s"],
          },
          {
            key: "look",
            label: "Style",
            description: "Draws the dial with ticks, a needle or a filled arc.",
            control: "segmented",
            options: [
              { value: "ticks", label: "Ticks" },
              { value: "needle", label: "Needle" },
              { value: "filled", label: "Filled" },
            ],
            fallback: "ticks",
          },
        ],
      },
      {
        title: "Adjust",
        isOptional: true,
        fields: [
          {
            key: "default",
            label: "Starts at",
            description: "The value a player-turned dial starts on.",
            control: "number",
            placeholder: "50",
          },
          {
            key: "step",
            label: "Step",
            description: "How much one press changes the dial.",
            control: "number",
            placeholder: "5",
            minimum: 0,
          },
          {
            key: "decimals",
            label: "Decimals",
            description: "How many digits show after the decimal point.",
            control: "decimals",
          },
          {
            key: "wrap",
            label: "Wrap around",
            description: "Jumps to the other end of the dial when it goes past one end.",
            control: "switch",
          },
        ],
      },
      {
        title: "Labels",
        isOptional: true,
        fields: [
          {
            key: "labelPosition",
            label: "Title at",
            description: "Places the title above or below the dial.",
            control: "segmented",
            options: [
              { value: "above", label: "Above" },
              { value: "below", label: "Below" },
            ],
            fallback: "above",
          },
          {
            key: "showLimits",
            label: "Show limits",
            description: "Shows the lowest and highest value at the ends of the dial.",
            control: "switch",
          },
          createTitleField("Names the dial on the screen.", "Recoil"),
        ],
      },
    ],
  },
  {
    key: "spinner",
    label: "Spinner",
    sections: [
      {
        title: SECTION_TITLES.value,
        isOptional: false,
        fields: [
          {
            key: "value",
            label: "Variable",
            description:
              "The variable that keeps it spinning, which stops at 0 and spins always when empty.",
            control: "variable",
            placeholder: "is_loading",
          },
          {
            key: "look",
            label: "Style",
            description: "Draws the spinner as dots, a line or an arc.",
            control: "segmented",
            options: [
              { value: "dots", label: "Dots" },
              { value: "line", label: "Line" },
              { value: "arc", label: "Arc" },
            ],
            fallback: "dots",
          },
        ],
      },
      {
        title: SECTION_TITLES.layout,
        isOptional: true,
        fields: [
          {
            key: "anchor",
            label: "Position",
            description: "Where on the screen the spinner shows.",
            control: "anchor",
            fallback: "center",
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [createTitleField("Shown near the spinner.", "Syncing profile")],
      },
    ],
  },
  {
    key: "table",
    label: "Table",
    sections: [
      {
        title: SECTION_TITLES.content,
        isOptional: false,
        fields: [
          {
            key: "columns",
            label: "Table",
            description: "The column names and the cells in each row.",
            control: "table",
            rowsKey: "rows",
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [createTitleField("Shown at the top of the page.", "Weapon stats")],
      },
      {
        title: "Lines",
        isOptional: true,
        fields: [
          {
            key: "header",
            label: "Show header",
            description: "Shows the column names above the rows.",
            control: "switch",
          },
          {
            key: "lines",
            label: "Lines",
            description:
              "Draws lines under the header, between rows, between columns or all of them.",
            control: "select",
            options: [
              { value: "none", label: "None" },
              { value: "header", label: "Under header" },
              { value: "rows", label: "Between rows" },
              { value: "columns", label: "Between columns" },
              { value: "all", label: "All" },
            ],
            fallback: "header",
          },
        ],
      },
      {
        title: SECTION_TITLES.spacing,
        isOptional: true,
        fields: [
          {
            key: "gap",
            label: "Gap",
            description: "Space between the columns, in pixels.",
            control: "number",
            placeholder: "6",
            suffix: PIXEL_SUFFIX,
            minimum: 0,
            maximum: 40,
            step: 1,
          },
          {
            key: "padding",
            label: "Padding",
            description: "Space between the table and the screen edge, in pixels.",
            control: "number",
            placeholder: "4",
            suffix: PIXEL_SUFFIX,
            minimum: 0,
            maximum: 20,
            step: 1,
          },
          {
            key: "font",
            label: "Text size",
            description: "The size of the text in the table.",
            control: "segmented",
            options: TEXT_SIZES,
            fallback: "small",
          },
        ],
      },
    ],
  },
  {
    key: "dashboard",
    label: "Dashboard",
    sections: [
      {
        title: SECTION_TITLES.content,
        isOptional: false,
        fields: [
          {
            key: "columns",
            label: "Columns",
            description: "How many tiles sit side by side.",
            control: "number",
            placeholder: "2",
            minimum: 1,
            maximum: 4,
            step: 1,
          },
          {
            key: "tiles",
            label: "Tiles",
            description: "Each tile shows a name and a live value.",
            control: "tiles",
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [createTitleField("Shown at the top of the page.", "Match stats")],
      },
      {
        title: "Style",
        isOptional: true,
        fields: [
          {
            key: "align",
            label: "Align",
            description: "Places the text inside each tile on the left, center or right.",
            control: "segmented",
            options: ALIGNMENTS,
            fallback: "center",
          },
          {
            key: "font",
            label: "Text size",
            description: "The size of the text in the tiles.",
            control: "segmented",
            options: TEXT_SIZES_WITH_AUTO,
            fallback: "auto",
          },
          {
            key: "frame",
            label: "Show frames",
            description: "Draws a box around each tile.",
            control: "switch",
          },
        ],
      },
      {
        title: SECTION_TITLES.spacing,
        isOptional: true,
        fields: [
          {
            key: "gap",
            label: "Gap",
            description: "Space between the tiles, in pixels.",
            control: "number",
            placeholder: "4",
            suffix: PIXEL_SUFFIX,
            minimum: 0,
            maximum: 20,
            step: 1,
          },
          {
            key: "padding",
            label: "Padding",
            description: "Space between the tiles and the screen edge, in pixels.",
            control: "number",
            placeholder: "4",
            suffix: PIXEL_SUFFIX,
            minimum: 0,
            maximum: 20,
            step: 1,
          },
        ],
      },
    ],
  },
  {
    key: "steps",
    label: "Steps",
    sections: [
      {
        title: SECTION_TITLES.content,
        isOptional: false,
        fields: [
          {
            key: "pages",
            label: "Steps",
            description: "The steps the player flips through, each with a title and text.",
            control: "pages",
          },
          {
            key: "do",
            label: "When done",
            description: "What the menu does after the last page.",
            control: "select",
            options: COMPLETIONS,
            fallback: "back",
          },
        ],
      },
      {
        title: SECTION_TITLES.title,
        isOptional: true,
        fields: [createTitleField("Shown at the top of the guide.", "Setup guide")],
      },
    ],
  },
];
