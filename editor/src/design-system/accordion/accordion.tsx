import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import type { ReactNode } from "react";
import "./accordion.css";

export type AccordionSection = {
  readonly title: string;
  readonly note: string | null;
  readonly content: ReactNode;
};

export function Accordion({
  sections,
  openTitles,
}: {
  sections: readonly AccordionSection[];
  openTitles: readonly string[];
}) {
  return (
    <BaseAccordion.Root className="accordion" multiple defaultValue={[...openTitles]}>
      {sections.map((section) => (
        <BaseAccordion.Item key={section.title} value={section.title} className="accordion__item">
          <BaseAccordion.Header className="accordion__header">
            <BaseAccordion.Trigger className="accordion__trigger">
              <span>{section.title}</span>
              {section.note !== null && <span className="accordion__note">{section.note}</span>}
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel className="accordion__panel">{section.content}</BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}
