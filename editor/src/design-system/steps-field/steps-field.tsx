import { Field } from "@base-ui/react/field";
import { Input } from "@base-ui/react/input";
import { AddButton } from "../add-button/add-button.tsx";
import { ParagraphField } from "../paragraph-field/paragraph-field.tsx";
import { RemoveButton } from "../remove-button/remove-button.tsx";
import { countLines } from "./count-lines.ts";
import { LINE_CHARACTERS, MAXIMUM_LINES, MAXIMUM_PAGES, MINIMUM_PAGES } from "./limits.ts";
import "../box/box.css";
import "./steps-field.css";

export type Page = { readonly title: string; readonly body: string };

const EMPTY_PAGE: Page = { title: "", body: "" };

const EXAMPLES: readonly Page[] = [
  { title: "Connect", body: "Plug the Zen into your console." },
  { title: "Calibrate", body: "Hold both sticks still." },
  { title: "Play", body: "Press L2 to open the menu." },
];

type StepsFieldProperties = {
  pages: readonly Page[];
  onChange: (pages: readonly Page[]) => void;
};

export function StepsField({ pages, onChange }: StepsFieldProperties) {
  const shown = pages.length >= MINIMUM_PAGES ? pages : [EMPTY_PAGE, EMPTY_PAGE];
  const update = (index: number, page: Page) => onChange(shown.with(index, page));

  return (
    <div className="steps-field">
      <ol className="steps-field__list">
        {shown.map((page, index) => {
          const example = EXAMPLES[index % EXAMPLES.length] ?? EMPTY_PAGE;
          const step = `Step ${index + 1}`;
          return (
            <li key={index} className="steps-field__page">
              <div className="steps-field__head">
                <span className="steps-field__step">{step}</span>
                <RemoveButton
                  label={`Remove ${step.toLowerCase()}`}
                  isDisabled={shown.length <= MINIMUM_PAGES}
                  className="steps-field__remove"
                  onClick={() => onChange(shown.toSpliced(index, 1))}
                />
              </div>
              <Field.Root className="box">
                <Input
                  className="box__input"
                  aria-label={`${step} title`}
                  value={page.title}
                  maxLength={LINE_CHARACTERS}
                  placeholder={example.title}
                  onValueChange={(title) => update(index, { ...page, title })}
                />
              </Field.Root>
              <Field.Root>
                <ParagraphField
                  appearance="steps"
                  label={`${step} text`}
                  value={page.body}
                  placeholder={example.body}
                  rows={MAXIMUM_LINES}
                  onChange={(body) => {
                    if (countLines(body) <= MAXIMUM_LINES) update(index, { ...page, body });
                  }}
                />
              </Field.Root>
            </li>
          );
        })}
      </ol>
      <AddButton
        label="Add step"
        isDisabled={shown.length >= MAXIMUM_PAGES}
        onClick={() => onChange([...shown, EMPTY_PAGE])}
      />
    </div>
  );
}
