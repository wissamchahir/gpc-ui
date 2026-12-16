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

| Primitive         | Description                               | File                                      |
| ----------------- | ----------------------------------------- | ----------------------------------------- |
| Accordion         | Shows and hides sections.                 | `accordion/accordion.tsx`                 |
| Button            | Runs an action.                           | `button/button.tsx`                       |
| Context menu      | Lists actions on right click.             | `context-menu/context-menu.tsx`           |
| Divider           | Separates groups of tools.                | `divider/divider.tsx`                     |
| Field             | Labels a control and shows its error.     | `field/field.tsx`                         |
| Heading           | Names a view in large type.               | `heading/heading.tsx`                     |
| Icon              | Draws a symbol.                           | `icon/icon.tsx`                           |
| Icon button       | Runs an action with an icon.              | `icon-button/icon-button.tsx`             |
| Icon toggle group | Picks one mode with icons.                | `icon-toggle-group/icon-toggle-group.tsx` |
| Input             | Takes text.                               | `input/input.tsx`                         |
| Meter             | Shows how full something is.              | `meter/meter.tsx`                         |
| Number field      | Takes a number.                           | `number-field/number-field.tsx`           |
| Panel             | Frames a part of the editor.              | `panel/panel.tsx`                         |
| Popup             | Styles floating lists.                    | `popup/popup.css`                         |
| Scroll area       | Scrolls content with floating scrollbars. | `scroll-area/scroll-area.tsx`             |
| Select            | Picks one option from a list.             | `select/select.tsx`                       |
| Slider            | Picks a number in a range.                | `slider/slider.tsx`                       |
| Switch            | Turns a setting on or off.                | `switch/switch.tsx`                       |
| Visually hidden   | Hides text from the screen only.          | `visually-hidden/visually-hidden.tsx`     |
| Toggle group      | Picks one option from a few.              | `toggle-group/toggle-group.tsx`           |
| Tooltip           | Names a control on hover.                 | `tooltip/tooltip.tsx`                     |
