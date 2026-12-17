import { DEFAULT_WELCOME_SECONDS, DURATIONS } from "gpc-ui/generator/canvas/duration.ts";
import { AFTER_PICKS, TEXT_SIZES, VALUE_STYLES } from "./choices.ts";
import type { KindSpec } from "./kind-spec.ts";

export const SCREENS: readonly KindSpec[] = [
  {
    key: "script",
    label: "Script",
    sections: [
      {
        title: "Menu",
        isOptional: false,
        fields: [
          {
            key: "controller",
            label: "Controller",
            description: "The controller whose button names the menu shows.",
            control: "select",
            options: [
              { value: "playstation", label: "PlayStation" },
              { value: "xbox", label: "Xbox" },
              { value: "auto", label: "Auto" },
            ],
            fallback: "playstation",
          },
          {
            key: "open",
            label: "Open button",
            description: "The button the player presses to open the menu.",
            control: "button",
            fallback: "L2",
          },
          {
            key: "look",
            label: "Style",
            description: "How the selected row is marked in the list.",
            control: "select",
            options: [
              { value: "filled", label: "Filled" },
              { value: "outline", label: "Outline" },
              { value: "arrow", label: "Arrow" },
              { value: "label", label: "Label" },
              { value: "underline", label: "Underline" },
            ],
            fallback: "filled",
          },
          {
            key: "text",
            label: "Text size",
            description: "The size of the text in the menu.",
            control: "segmented",
            options: TEXT_SIZES,
            fallback: "small",
          },
          {
            key: "title",
            label: "Show title",
            description: "Shows the script name at the top of the menu.",
            control: "switch",
          },
        ],
      },
      {
        title: "Messages",
        isOptional: true,
        fields: [
          {
            key: "saved",
            label: "After save",
            description: "What the screen shows once the player saves.",
            control: "segmented",
            options: [
              { value: "toast", label: "Message" },
              { value: "screen", label: "Screen" },
              { value: "none", label: "None" },
            ],
            fallback: "toast",
          },
          {
            key: "toast",
            label: "Shows as",
            description: "Where short messages appear on the Zen screen.",
            control: "segmented",
            options: [
              { value: "bar", label: "Bar" },
              { value: "top", label: "Top" },
              { value: "center", label: "Center" },
              { value: "full", label: "Full" },
            ],
            fallback: "bar",
          },
          {
            key: "hints",
            label: "Button hints",
            description: "Shows what each button does in a bar at the bottom.",
            control: "switch",
          },
          {
            key: "rowOptions",
            label: "Row rules",
            description:
              "Lets each row set its own rules, such as showing only for one controller.",
            control: "switch",
          },
          {
            key: "words",
            label: "Wording",
            description: "Replaces the built-in words on buttons, hints and messages.",
            control: "wording",
          },
        ],
      },
      {
        title: "Rows",
        isOptional: true,
        fields: [
          {
            key: "values",
            label: "Value style",
            description: "Shows each value as plain text or inside a box.",
            control: "segmented",
            options: VALUE_STYLES,
            fallback: "plain",
          },
          {
            key: "labels",
            label: "Long labels",
            description: "What happens to a row label that is too long for the screen.",
            control: "segmented",
            options: [
              { value: "fit", label: "Must fit" },
              { value: "clip", label: "Clip" },
              { value: "scroll", label: "Scroll" },
            ],
            fallback: "fit",
          },
          {
            key: "headers",
            label: "Headers",
            description: "How section headers are drawn in the list.",
            control: "segmented",
            options: [
              { value: "lines", label: "Lines" },
              { value: "left", label: "Left" },
              { value: "plain", label: "Plain" },
            ],
            fallback: "lines",
          },
          {
            key: "marker",
            label: "Marker",
            description: "The mark shown on the selected row.",
            control: "segmented",
            options: [
              { value: "arrow", label: "Arrow" },
              { value: "triangle", label: "Triangle" },
              { value: "dot", label: "Dot" },
            ],
            fallback: "arrow",
          },
          {
            key: "iconSpace",
            label: "Icon column",
            description:
              "Keeps icons in one column, or gives each row only the space its icon needs.",
            control: "segmented",
            options: [
              { value: "aligned", label: "Aligned" },
              { value: "own", label: "Per row" },
            ],
            fallback: "aligned",
          },
          {
            key: "changedMark",
            label: "Changed dot",
            description: "Shows a dot beside a setting the player has changed.",
            control: "switch",
          },
          {
            key: "scrollbar",
            label: "Scrollbar",
            description: "How the list shows the player where they are.",
            control: "select",
            options: [
              { value: "bar", label: "Bar" },
              { value: "thumb", label: "Thumb" },
              { value: "arrows", label: "Arrows" },
              { value: "none", label: "None" },
            ],
            fallback: "bar",
          },
          {
            key: "listEnds",
            label: "Wrap around",
            description: "Moves from the last row to the first, and back again.",
            control: "switch",
          },
        ],
      },
      {
        title: "Hidden rows",
        isOptional: true,
        fields: [
          {
            key: "hidden",
            label: "When hidden",
            description: "How a row that is turned off appears in the list.",
            control: "select",
            options: [
              { value: "remove", label: "Remove" },
              { value: "placeholder", label: "Placeholder" },
              { value: "strike", label: "Strike out" },
              { value: "dimmed", label: "Dim" },
            ],
            fallback: "remove",
          },
          {
            key: "placeholder",
            label: "Placeholder",
            description: "What stands in for a hidden row.",
            control: "segmented",
            options: [
              { value: "arrow", label: "Arrow" },
              { value: "dots", label: "Dots" },
              { value: "dash", label: "Dash" },
              { value: "blank", label: "Blank" },
            ],
            fallback: "arrow",
            showWhen: { key: "hidden", is: "placeholder" },
          },
          {
            key: "dimmedLook",
            label: "Dim effect",
            description: "How a dimmed row is drawn.",
            control: "segmented",
            options: [
              { value: "strike", label: "Strike out" },
              { value: "dither", label: "Dither" },
            ],
            fallback: "strike",
            showWhen: { key: "hidden", is: "dimmed" },
          },
        ],
      },
      {
        title: "Buttons",
        isOptional: true,
        fields: [
          {
            key: "controls",
            label: "Button map",
            description: "Chooses which button moves, accepts, goes back and resets.",
            control: "buttonMap",
          },
          {
            key: "editing",
            label: "Edit mode",
            description: "Changes a value right away, or only after the player selects the row.",
            control: "segmented",
            options: [
              { value: "direct", label: "Direct" },
              { value: "select", label: "Select first" },
            ],
            fallback: "direct",
          },
          {
            key: "fastStep",
            label: "Fast change",
            description: "Changes a value in bigger steps while a button is held.",
            control: "switch",
          },
          {
            key: "pageJump",
            label: "Page jump",
            description: "Lets the player skip a page at a time through a long list.",
            control: "switch",
          },
        ],
      },
      {
        title: "Navigation",
        isOptional: true,
        fields: [
          {
            key: "openAt",
            label: "Open at",
            description: "The screen the menu shows each time it opens.",
            control: "segmented",
            options: [
              { value: "home", label: "Home" },
              { value: "last", label: "Last screen" },
            ],
            fallback: "home",
          },
          {
            key: "rememberCursor",
            label: "Keep place",
            description: "Returns to the row the player left when a screen opens again.",
            control: "switch",
          },
          {
            key: "backAtHome",
            label: "Back closes",
            description: "Closes the menu when the player goes back from the first screen.",
            control: "switch",
          },
          {
            key: "afterPick",
            label: "After choice",
            description: "What the menu does after the player picks an option.",
            control: "select",
            options: AFTER_PICKS,
            fallback: "back",
          },
          {
            key: "afterDigits",
            label: "After number",
            description: "What the menu does after the player confirms a number.",
            control: "select",
            options: AFTER_PICKS,
            fallback: "back",
          },
        ],
      },
      {
        title: "Progress",
        isOptional: true,
        fields: [
          {
            key: "bar",
            label: "Bar position",
            description: "Where the countdown and progress bar appear on the screen.",
            control: "segmented",
            options: [
              { value: "bottom", label: "Bottom" },
              { value: "top", label: "Top" },
              { value: "center", label: "Center" },
            ],
            fallback: "bottom",
          },
          {
            key: "spinnerCorner",
            label: "Spinner",
            description: "Where the spinning wait icon appears on the screen.",
            control: "select",
            options: [
              { value: "bottom-right", label: "Bottom right" },
              { value: "bottom-left", label: "Bottom left" },
              { value: "top-right", label: "Top right" },
              { value: "top-left", label: "Top left" },
              { value: "center", label: "Center" },
            ],
            fallback: "bottom-right",
          },
          {
            key: "holdLook",
            label: "Hold style",
            description: "How a hold row shows its progress while the button is held.",
            control: "segmented",
            options: [
              { value: "fill", label: "Fill" },
              { value: "line", label: "Line" },
              { value: "frame", label: "Frame" },
            ],
            fallback: "fill",
          },
        ],
      },
      {
        title: "Dialog",
        isOptional: true,
        fields: [
          {
            key: "dialog",
            label: "Dialog size",
            description: "Shows a confirm dialog as a small box or across the whole screen.",
            control: "segmented",
            options: [
              { value: "box", label: "Box" },
              { value: "screen", label: "Full screen" },
            ],
            fallback: "box",
          },
          {
            key: "dialogButtons",
            label: "Buttons",
            description: "Shows dialog answers as words, icons or both.",
            control: "segmented",
            options: [
              { value: "both", label: "Both" },
              { value: "words", label: "Words" },
              { value: "glyphs", label: "Icons" },
            ],
            fallback: "both",
          },
          {
            key: "confirmStart",
            label: "Starts on",
            description: "The answer a dialog has selected when it opens.",
            control: "segmented",
            options: [
              { value: "yes", label: "Yes" },
              { value: "no", label: "No" },
            ],
            fallback: "yes",
          },
          {
            key: "dialogWrap",
            label: "Wrap answers",
            description: "Moves from the last dialog answer to the first, and back again.",
            control: "switch",
          },
        ],
      },
      {
        title: "Closing",
        isOptional: true,
        fields: [
          {
            key: "closeAfter",
            label: "Close after",
            description: "Closes the menu on its own after this many seconds.",
            control: "duration",
            unit: "seconds",
            placeholder: "30",
            minimum: 0,
            maximum: 3600,
          },
          {
            key: "closeAfterSaves",
            label: "Save closes",
            description: "Closes the menu right after the player saves.",
            control: "switch",
          },
        ],
      },
      {
        title: "Saving",
        isOptional: true,
        fields: [
          {
            key: "saveId",
            label: "Save name",
            description: "Names the saved settings so a new menu version still loads them.",
            control: "text",
            placeholder: "rapid-fire-v2",
          },
          {
            key: "profiles",
            label: "Profiles",
            description: "Lets the player keep several saved sets of settings.",
            control: "profiles",
          },
        ],
      },
    ],
  },
  {
    key: "splash",
    label: "Splash",
    sections: [
      {
        title: "Splash",
        isOptional: false,
        fields: [
          {
            key: "seconds",
            label: "Shown for",
            description: "How long the splash stays on the screen.",
            control: "duration",
            unit: "seconds",
            placeholder: String(DURATIONS.splash.fallback),
            minimum: DURATIONS.splash.minimum,
            maximum: DURATIONS.splash.maximum,
            step: DURATIONS.splash.minimum,
          },
        ],
      },
    ],
  },
  {
    key: "welcome",
    label: "Welcome",
    sections: [
      {
        title: "Timing",
        isOptional: false,
        fields: [
          {
            key: "wait",
            label: "Wait for Select",
            description: "Keeps Welcome open until the player presses Select.",
            control: "switch",
          },
          {
            key: "once",
            label: "Show once",
            description: "Shows Welcome only the first time the script runs.",
            control: "switch",
          },
          {
            key: "seconds",
            label: "Close after",
            description: "Closes Welcome after this many seconds.",
            showWhen: { key: "wait", is: false },
            control: "duration",
            unit: "seconds",
            placeholder: String(DEFAULT_WELCOME_SECONDS),
            minimum: DURATIONS.welcome.minimum,
            maximum: DURATIONS.welcome.maximum,
          },
        ],
      },
    ],
  },
  {
    key: "status",
    label: "Status",
    sections: [
      {
        title: "Sleep",
        isOptional: false,
        fields: [
          {
            key: "sleepAfter",
            label: "Sleep after",
            description: "How long the screen stays on in seconds, or 0 to keep it on.",
            control: "duration",
            unit: "seconds",
            placeholder: String(DURATIONS.status.fallback),
            minimum: DURATIONS.status.minimum,
            maximum: DURATIONS.status.maximum,
          },
          {
            key: "wakeOn",
            label: "Wake on",
            description: "What lights the screen again after it has gone dark.",
            control: "segmented",
            options: [
              { value: "menu", label: "Menu open" },
              { value: "button", label: "Any button" },
            ],
            fallback: "menu",
          },
        ],
      },
    ],
  },
  {
    key: "screenSaver",
    label: "Screen saver",
    sections: [
      {
        title: "Screen saver",
        isOptional: false,
        fields: [
          {
            key: "after",
            label: "Start after",
            description: "How long the controller can stay idle before the screen saver starts.",
            control: "duration",
            unit: "seconds",
            placeholder: String(DURATIONS.screenSaver.fallback),
            minimum: DURATIONS.screenSaver.minimum,
            maximum: DURATIONS.screenSaver.maximum,
            step: 1,
          },
        ],
      },
    ],
  },
];
