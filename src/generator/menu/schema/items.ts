import { z } from "zod";
import { formatQuotedList } from "../../words/quoted-list.ts";
import { FLIP_REMOVED_REASON } from "./flip-removed-reason.ts";
import { markBranch, markUnion } from "./union-message.ts";
import { actionSchema } from "../../action/schema.ts";
import { choiceSchema } from "../../choice/schema.ts";
import { dashboardSchema } from "../../dashboard/schema.ts";
import { gaugeSchema } from "../../gauge/schema.ts";
import { graphSchema } from "../../graph/schema.ts";
import { headerSchema } from "../../heading/schema.ts";
import { pictureSchema } from "../../picture/schema.ts";
import { infoSchema } from "../../info/schema.ts";
import { menuSchema } from "../../list/schema.ts";
import { numberSchema } from "../../number/schema.ts";
import { profileSchema } from "../../profiles/row/schema.ts";
import { profilesSchema } from "../../profiles/schema.ts";
import { progressSchema } from "../../progress/schema.ts";
import { rangeSchema } from "../../range/schema.ts";
import { severalSchema } from "../../several/schema.ts";
import { spinnerSchema } from "../../spinner/schema.ts";
import { stepsSchema } from "../../steps/schema.ts";
import { switchSchema } from "../../switch/schema.ts";
import { tableSchema } from "../../table/schema.ts";
import { tabsSchema } from "../../tabs/schema.ts";
import { textSchema } from "../../text/schema.ts";

const NOT_AN_OBJECT_MESSAGE = "each item must be an object";
const FLIP_ROW_MESSAGE = `the { "flip": ... } row was removed, ${FLIP_REMOVED_REASON}; delete this row`;
const NO_KIND_MESSAGE = `each item needs one of ${formatQuotedList([
  "menu",
  "tabs",
  "text",
  "picture",
  "graph",
  "gauge",
  "progress",
  "spinner",
  "header",
  "info",
  "profile",
  "switch",
  "number",
  "range",
  "choice",
  "multiple",
  "action",
])}`;

const buildItemSchemas = () => ({
  table: tableSchema,
  dashboard: dashboardSchema,
  steps: stepsSchema,
  menu: menuSchema,
  tabs: tabsSchema,
  text: textSchema,
  picture: pictureSchema,
  graph: graphSchema,
  gauge: gaugeSchema,
  progress: progressSchema,
  spinner: spinnerSchema,
  header: headerSchema,
  info: infoSchema,
  profiles: profilesSchema,
  profile: profileSchema,
  switch: switchSchema,
  number: numberSchema,
  range: rangeSchema,
  choice: choiceSchema,
  multiple: severalSchema,
  action: actionSchema,
});

const describeItemIssue = (input: unknown, itemKinds: readonly string[]): string => {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return markUnion(NOT_AN_OBJECT_MESSAGE);
  const kindIndex = itemKinds.findIndex((kind) => kind in input);
  if (kindIndex >= 0) return markBranch(kindIndex);
  return markUnion("flip" in input ? FLIP_ROW_MESSAGE : NO_KIND_MESSAGE);
};

const buildItemUnion = () => {
  const itemSchemas = buildItemSchemas();
  const itemKinds = Object.keys(itemSchemas);
  return z.union(Object.values(itemSchemas), {
    error: (issue) => describeItemIssue(issue.input, itemKinds),
  });
};

let cachedItemSchema: ReturnType<typeof buildItemUnion> | undefined;

export const getItemSchema = () => {
  cachedItemSchema ??= buildItemUnion();
  return cachedItemSchema;
};

export type Item = z.infer<ReturnType<typeof getItemSchema>>;
