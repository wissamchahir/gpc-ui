import { Collapsible } from "@base-ui/react/collapsible";
import type { ReactNode } from "react";
import { Glyph } from "../glyph/glyph.tsx";
import "./section.css";

type SectionProperties =
  | { title: string; isOptional: false; children: ReactNode }
  | {
      title: string;
      isOptional: true;
      isOpen: boolean;
      onOpen: () => void;
      onClear: () => void;
      children: ReactNode;
    };

export function Section(properties: SectionProperties) {
  const { title, children } = properties;

  if (!properties.isOptional) {
    return (
      <section className="section" data-open="">
        <div className="section__head">
          <h3 className="section__title">{title}</h3>
        </div>
        <div className="section__body">{children}</div>
      </section>
    );
  }

  const { isOpen, onOpen, onClear } = properties;
  return (
    <Collapsible.Root
      render={<section />}
      className="section"
      data-open={isOpen ? "" : undefined}
      open={isOpen}
      onOpenChange={(next) => (next ? onOpen() : onClear())}
    >
      <div className="section__head">
        <h3 className="section__title">{title}</h3>
        <Collapsible.Trigger
          className="section__toggle"
          aria-label={isOpen ? `Clear ${title.toLowerCase()}` : `Add ${title.toLowerCase()}`}
        >
          <Glyph name={isOpen ? "minus" : "plus"} />
        </Collapsible.Trigger>
      </div>
      <Collapsible.Panel className="section__panel">
        <div className="section__body">{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
