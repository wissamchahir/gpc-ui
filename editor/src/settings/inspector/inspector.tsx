import { useId, useState } from "react";
import type { Kind } from "../../catalog/kinds.ts";
import { IsLabelHidden } from "../../design-system/row/is-label-hidden.ts";
import { Section } from "../../design-system/section/section.tsx";
import type { FocusRequest } from "../../app/focus-request.ts";
import type { JsonObject } from "../../document/json.ts";
import { readMenuController } from "../../document/menu-controller.ts";
import type { Path } from "../../document/path.ts";
import type { Editor } from "../../document/use-editor.ts";
import { isFieldShown } from "../spec/is-field-shown.ts";
import { listFieldKeys } from "../spec/list-field-keys.ts";
import type { KindSpec } from "../spec/kind-spec.ts";
import { showFallbackTitle } from "../spec/title-field.ts";
import { readValues } from "../translation/read-values.ts";
import { FieldFlash } from "./field-flash.tsx";
import { isAnySet } from "./is-set.ts";
import { listProblemSections } from "./list-problem-sections.ts";
import { readText } from "./read-value.ts";
import { RenderField } from "./render-field.tsx";
import { SharedSections } from "./shared-sections.tsx";
import { countText, readFieldMessages, type ComponentProblem } from "../component-problems.ts";
import { FieldProblems } from "../field-problems.tsx";
import { hasSharedFields, SHARED_FIELDS } from "./shared-fields.ts";
import { useChanges } from "./use-changes.ts";
import "./inspector.css";

const NO_SETTINGS_TEXT = "This has no settings of its own.";
const SHARED_ONLY_TEXT = "Only the shared options below apply.";
const COUNTED_CONTROL = "text";

type InspectorProperties = {
  editor: Editor;
  path: Path;
  kind: Kind;
  spec: KindSpec;
  node: JsonObject;
  focusedOption: FocusRequest<string> | null;
  problems: readonly ComponentProblem[];
};

export function Inspector({
  editor,
  path,
  kind,
  spec,
  node,
  focusedOption,
  problems,
}: InspectorProperties) {
  const identifier = useId();
  const values = readValues(kind.key, node);
  const name = kind.nameKey === null ? "" : readText(node[kind.nameKey]);
  const { change, clear, reference } = useChanges(editor, path, kind, node);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [handledSections, setHandledSections] = useState<readonly string[]>([]);
  const [handledFocus, setHandledFocus] = useState<number | null>(null);
  const open = (title: string) => setOpened((previous) => new Set(previous).add(title));
  const close = (title: string) =>
    setOpened((previous) => new Set([...previous].filter((entry) => entry !== title)));
  const fields = spec.sections.flatMap((section) => section.fields);
  const hasShared = hasSharedFields(kind);
  const focusedKey = focusedOption?.target;
  const focusedTitle =
    spec.sections.find((section) =>
      section.fields.some((field) => listFieldKeys(field).some((key) => key === focusedKey)),
    )?.title ??
    (hasShared
      ? SHARED_FIELDS.find((field) => field.keys.some((key) => key === focusedKey))?.title
      : undefined);

  if (
    focusedOption !== null &&
    focusedTitle !== undefined &&
    handledFocus !== focusedOption.timestamp
  ) {
    setHandledFocus(focusedOption.timestamp);
    open(focusedTitle);
  }

  const problemSections = listProblemSections(spec.sections, problems);
  const newSections = problemSections.filter((title) => !handledSections.includes(title));
  if (newSections.length > 0 || problemSections.length !== handledSections.length) {
    setHandledSections(problemSections);
    setOpened((previous) => new Set([...previous, ...newSections]));
  }

  return (
    <div className="inspector">
      {spec.sections.map((section) => {
        const shown = section.fields.filter((field) => isFieldShown(field, fields, values));
        if (shown.length === 0) return null;
        const keys = section.fields.flatMap(listFieldKeys);
        const content = (
          <IsLabelHidden.Provider value={shown.length === 1 && shown[0]?.label === section.title}>
            {shown.map((field) => {
              const { overflow, messages } =
                field.control === COUNTED_CONTROL
                  ? countText(problems, {
                      key: field.key,
                      text: readText(values[field.key]),
                      controller: readMenuController(editor.file),
                    })
                  : { overflow: null, messages: readFieldMessages(problems, field.key) };
              const problemsIdentifier = `${identifier}-${field.key}`;
              return (
                <FieldFlash
                  key={field.key}
                  isFocused={
                    focusedOption?.isFlashing === true && focusedOption.target === field.key
                  }
                >
                  <RenderField
                    kindKey={kind.key}
                    field={showFallbackTitle(field, name)}
                    file={editor.file}
                    values={values}
                    overflow={overflow}
                    describedBy={messages.length === 0 ? undefined : problemsIdentifier}
                    onChange={change}
                    onReference={reference}
                  />
                  <FieldProblems
                    messages={messages}
                    identifier={problemsIdentifier}
                    className="inspector__problems"
                  />
                </FieldFlash>
              );
            })}
          </IsLabelHidden.Provider>
        );
        if (!section.isOptional)
          return (
            <Section key={section.title} title={section.title} isOptional={false}>
              {content}
            </Section>
          );
        return (
          <Section
            key={section.title}
            title={section.title}
            isOptional
            isOpen={opened.has(section.title) || isAnySet(node, keys)}
            onOpen={() => open(section.title)}
            onClear={() => {
              close(section.title);
              clear(keys);
            }}
          >
            {content}
          </Section>
        );
      })}
      {hasShared && (
        <SharedSections
          file={editor.file}
          node={node}
          values={values}
          problems={problems}
          opened={opened}
          onOpen={open}
          onClose={close}
          onChange={change}
          onClear={clear}
        />
      )}
      {spec.sections.length === 0 && (
        <p className="inspector__empty">{hasShared ? SHARED_ONLY_TEXT : NO_SETTINGS_TEXT}</p>
      )}
    </div>
  );
}
