import { Accordion } from "@base-ui/react/accordion";
import { Glyph } from "../../../design-system/glyph/glyph.tsx";
import { Row } from "../../../design-system/row/row.tsx";
import { TextField } from "../../../design-system/text-field/text-field.tsx";
import { GROUPS } from "./groups.ts";
import { readWord, writeWord, type Words } from "./words.ts";
import "./wording-field.css";

const OPEN_GROUP_TITLES = [GROUPS[0]?.title ?? ""];

type WordingFieldProperties = {
  words: Words;
  onChange: (words: Words) => void;
};

export function WordingField({ words, onChange }: WordingFieldProperties) {
  return (
    <Accordion.Root className="wording-field" defaultValue={OPEN_GROUP_TITLES}>
      {GROUPS.map((group) => {
        const changedCount = group.words.filter(
          (word) => readWord(words, { group: group.key, key: word.key }) !== "",
        ).length;
        return (
          <Accordion.Item key={group.title} value={group.title} className="wording-field__group">
            <Accordion.Header className="wording-field__header">
              <Accordion.Trigger className="wording-field__trigger">
                <span>{group.title}</span>
                <span className="wording-field__count">
                  {changedCount > 0 ? `${changedCount} changed` : ""}
                </span>
                <Glyph name="chevron" />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel className="wording-field__panel">
              <div className="wording-field__words">
                {group.words.map((word) => (
                  <Row key={word.key} label={word.label}>
                    <TextField
                      value={readWord(words, { group: group.key, key: word.key })}
                      placeholder={word.fallback}
                      onChange={(text) =>
                        onChange(writeWord(words, { group: group.key, key: word.key }, text))
                      }
                    />
                  </Row>
                ))}
              </div>
            </Accordion.Panel>
          </Accordion.Item>
        );
      })}
    </Accordion.Root>
  );
}
