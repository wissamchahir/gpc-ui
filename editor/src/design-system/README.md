# Design system

The editor builds every part from these primitives and tokens.

## Words

| Word      | Meaning           | Example        |
| --------- | ----------------- | -------------- |
| Scale     | A raw value.      | `--space-16`   |
| Token     | A role.           | `--text-label` |
| Primitive | A base component. | `button`       |

## Scale

Scale names follow `--{kind}-{value}`, like `--space-16` and `--white-600`.
Only `tokens.css` reads the scale.

## Tokens

Token names follow `--{role}` or `--{role}-{variant}`, like `--accent` and `--accent-tint`.
Components read only tokens.

## Primitives

- Name a primitive for what it is, never for a page or a variant.
- The folder, file and class share the name, like `button/button.tsx` and `.button`.
- Variants are closed union properties, like `tone: "primary" | "quiet"`, and become modifier classes, like `.button--quiet`.
- `className` only places a primitive.

## Index

| Primitive            | Description                                 | File                                            |
| -------------------- | ------------------------------------------- | ----------------------------------------------- |
| Add button           | Adds an entry to a list.                    | `add-button/add-button.tsx`                     |
| Box                  | Frames an input, an affix and a button.     | `box/box.css`                                   |
| Button               | Runs an action.                             | `button/button.tsx`                             |
| Checklist field      | Picks several options.                      | `checklist-field/checklist-field.tsx`           |
| Choice field         | Picks one of a few short options.           | `choice-field/choice-field.tsx`                 |
| Context menu         | Lists actions on right click.               | `context-menu/context-menu.tsx`                 |
| Decimals field       | Picks how many decimals a number shows.     | `decimals-field/decimals-field.tsx`             |
| Divider              | Separates groups of tools.                  | `divider/divider.tsx`                           |
| Glyph                | Draws a small line symbol.                  | `glyph/glyph.tsx`                               |
| Heading              | Names a view in large type.                 | `heading/heading.tsx`                           |
| Icon                 | Draws a symbol.                             | `icon/icon.tsx`                                 |
| Icon button          | Runs an action with an icon.                | `icon-button/icon-button.tsx`                   |
| Icon field           | Picks or draws a bitmap icon.               | `icon-field/icon-field.tsx`                     |
| Icon toggle group    | Picks one mode with icons.                  | `icon-toggle-group/icon-toggle-group.tsx`       |
| Identifier field     | Takes a name made of identifier characters. | `identifier-field/identifier-field.tsx`         |
| Info                 | Explains a label on hover.                  | `info/info.tsx`                                 |
| Input                | Takes text.                                 | `input/input.tsx`                               |
| List field           | Takes a list of short entries.              | `list-field/list-field.tsx`                     |
| Meter                | Shows how full something is.                | `meter/meter.tsx`                               |
| Number field         | Takes a number.                             | `number-field/number-field.tsx`                 |
| Number row           | Labels a number field with its scrub area.  | `number-row/number-row.tsx`                     |
| Panel                | Frames a part of the editor.                | `panel/panel.tsx`                               |
| Paragraph field      | Takes text over several lines.              | `paragraph-field/paragraph-field.tsx`           |
| Pixel field          | Draws a picture on a grid.                  | `pixel-field/pixel-field.tsx`                   |
| Popup                | Styles floating lists.                      | `popup/popup.css`                               |
| Position field       | Picks one of nine places.                   | `position-field/position-field.tsx`             |
| Range field          | Takes a lowest and a highest number.        | `range-field/range-field.tsx`                   |
| Reference field      | Picks another item by name.                 | `reference-field/reference-field.tsx`           |
| Reference list field | Picks several other items by name.          | `reference-list-field/reference-list-field.tsx` |
| Remove button        | Removes an entry from a list.               | `remove-button/remove-button.tsx`               |
| Row                  | Puts a label beside its control.            | `row/row.tsx`                                   |
| Scroll area          | Scrolls content with floating scrollbars.   | `scroll-area/scroll-area.tsx`                   |
| Section              | Groups related rows.                        | `section/section.tsx`                           |
| Select               | Picks one option from a list.               | `select/select.tsx`                             |
| Steps field          | Writes the pages of a guide.                | `steps-field/steps-field.tsx`                   |
| Switch               | Turns a setting on or off.                  | `switch/switch.tsx`                             |
| Switch row           | Labels a switch.                            | `switch-row/switch-row.tsx`                     |
| Table field          | Edits a small table.                        | `table-field/table-field.tsx`                   |
| Text field           | Takes a short text.                         | `text-field/text-field.tsx`                     |
| Tiles field          | Lays out a dashboard.                       | `tiles-field/tiles-field.tsx`                   |
| Tooltip              | Names a control on hover.                   | `tooltip/tooltip.tsx`                           |
| Unit field           | Takes a unit after a value.                 | `unit-field/unit-field.tsx`                     |
| Visually hidden      | Hides text from the screen only.            | `visually-hidden/visually-hidden.tsx`           |
