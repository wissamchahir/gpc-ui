# Design system

The editor builds every part from these primitives and tokens.

## Words

| Word      | Meaning           | Example        |
| --------- | ----------------- | -------------- |
| Scale     | A raw value.      | `--space-16`   |
| Token     | A role.           | `--text-label` |
| Primitive | A base component. | `button`       |

## Scale

[scale.css](scale.css) defines raw values.
Scale names follow `--{kind}-{value}`, like `--space-16` and `--white-600`.
Read scale values in [tokens.css](tokens.css).

## Tokens

[tokens.css](tokens.css) gives scale values a role.
Token names follow `--{role}` or `--{role}-{variant}`, like `--accent` and `--accent-tint`.
Use tokens in component styles.

## CSS

[base.css](base.css) orders the cascade layers.

| Layer        | Role                                |
| ------------ | ----------------------------------- |
| `base`       | Global styles and resets.           |
| `primitives` | Styles for reusable UI primitives.  |
| `components` | Styles for the parts of the editor. |

Keep styles beside their component.
Name child classes like `.row__label` and modifier classes like `.row--wide`.
Use the state attributes provided by Base UI, like `data-disabled`.

## Primitives

- Name a primitive for what it is, never for a page or a variant.
- The folder, file and class share the name, like `button/button.tsx` and `.button`.
- Variants are closed union properties, like `tone: "primary" | "quiet"`, and become modifier classes, like `.button--quiet`.
- `className` only places a primitive.
