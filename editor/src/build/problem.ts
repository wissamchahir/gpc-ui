import { replaceMentions } from "gpc-ui/generator/menu/mention.ts";
import type { Overflow, Problem as BuildProblem } from "gpc-ui/generator/menu/problem.ts";
import { describe, readName } from "../catalog/describe.ts";
import { SCRIPT_KIND, type Kind } from "../catalog/kinds.ts";
import { isJsonObject } from "../document/json.ts";
import type { MenuFile } from "../document/menu-file.ts";
import { readAt, type Path } from "../document/path.ts";
import { SHARED_FIELDS } from "../settings/inspector/shared-fields.ts";
import { findSpec } from "../settings/spec/find-spec.ts";
import { listFieldKeys } from "../settings/spec/list-field-keys.ts";
import { SPECS } from "../settings/spec/specs.ts";
import { findCodecs } from "../settings/translation/kind-codecs.ts";

const NAME_LABEL = "Name";
const CODE_KEY = "code";

type Field = { readonly key: string; readonly label: string };

export type ComponentPlace = {
  readonly kind: "component";
  readonly path: Path;
  readonly name: string;
  readonly field: Field | null;
};

type CodePlace = { readonly kind: "code"; readonly line: number | null };

export type Place = ComponentPlace | CodePlace;

export type TextOverflow = Overflow & { readonly text: string };

export type Problem = {
  readonly message: string;
  readonly place: Place;
  readonly overflow: TextOverflow | null;
};

type Component = { readonly path: Path; readonly kind: Kind };

function findComponent(file: MenuFile, path: Path): Component {
  for (let length = path.length; length > 0; length -= 1) {
    const prefix = path.slice(0, length);
    const kind = describe(file, prefix);
    if (kind !== null && isJsonObject(readAt(file, prefix))) return { path: prefix, kind };
  }
  return { path: [], kind: SCRIPT_KIND };
}

const findSpecKey = (kind: Kind, fileKey: string): string =>
  findCodecs(kind.key).find((codec) => codec.fileKeys.includes(fileKey))?.specKeys[0] ?? fileKey;

function findOption(kind: Kind, fileKey: string): Field | null {
  const specKey = findSpecKey(kind, fileKey);
  const field = findSpec(kind.key)
    ?.sections.flatMap((section) => section.fields)
    .find((candidate) => listFieldKeys(candidate).includes(specKey));
  if (field !== undefined) return { key: field.key, label: field.label };
  const shared = SHARED_FIELDS.find((candidate) => candidate.keys.includes(fileKey));
  return shared === undefined ? null : { key: fileKey, label: shared.title };
}

function findField(kind: Kind, fileKey: string): Field | null {
  if (fileKey === kind.nameKey) return { key: fileKey, label: NAME_LABEL };
  return findOption(kind, fileKey);
}

function findPathField(kind: Kind, rest: Path): Field | null {
  const [fileKey] = rest;
  return typeof fileKey === "string" ? findField(kind, fileKey) : null;
}

const findAnyLabel = (fileKey: string): string | null =>
  SPECS.flatMap((spec) => spec.sections.flatMap((section) => section.fields)).find((field) =>
    listFieldKeys(field).includes(fileKey),
  )?.label ?? null;

const lowerFirst = (text: string): string => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

const upperFirst = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

function nameMention(kind: Kind, fileKey: string): string {
  const label = findField(kind, fileKey)?.label ?? findAnyLabel(fileKey);
  return label === null ? `"${fileKey}"` : lowerFirst(label);
}

const writeMessage = (problem: BuildProblem, kind: Kind): string =>
  upperFirst(replaceMentions(problem.message, (key) => nameMention(kind, key)));

function readOverflow(file: MenuFile, { path, overflow }: BuildProblem): TextOverflow | null {
  if (overflow === undefined) return null;
  const text = readAt(file, path);
  return { ...overflow, text: typeof text === "string" ? text : "" };
}

function locateComponent(file: MenuFile, problem: BuildProblem): Problem {
  const { path, kind } = findComponent(file, problem.path);
  return {
    message: writeMessage(problem, kind),
    overflow: readOverflow(file, problem),
    place: {
      kind: "component",
      path,
      name: readName(file, path) ?? kind.label,
      field: findPathField(kind, problem.path.slice(path.length)),
    },
  };
}

function locateCode(problem: BuildProblem): Problem {
  const [, index] = problem.path;
  return {
    message: writeMessage(problem, SCRIPT_KIND),
    overflow: null,
    place: { kind: "code", line: typeof index === "number" ? index + 1 : null },
  };
}

export const locateProblem = (file: MenuFile, problem: BuildProblem): Problem =>
  problem.path[0] === CODE_KEY ? locateCode(problem) : locateComponent(file, problem);
