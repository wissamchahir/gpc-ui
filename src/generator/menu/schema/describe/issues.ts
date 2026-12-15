import type { z } from "zod";
import { describePath } from "./path.ts";
import { OWNER_MARK } from "../owner-problem.ts";
import { UNKNOWN_KEY_SEPARATOR } from "../strict-object.ts";
import { BRANCH_MARK, UNION_MARK } from "../union-message.ts";

type Issue = z.core.$ZodIssue;
type Path = readonly PropertyKey[];

const MENU_FILE_WHERE = "menu file";
const SHAPE_CODES: readonly string[] = ["invalid_type", "invalid_value"];

const findOwnerPath = (path: Path): Path => {
  let end = path.length;
  while (end > 0 && typeof path[end - 1] === "number") end--;
  return path.slice(0, end - 1);
};

const describeProblem = (path: Path, message: string): string => {
  const isOwnerMessage = message.startsWith(OWNER_MARK);
  const text = isOwnerMessage ? message.slice(OWNER_MARK.length) : message;
  const where = describePath(isOwnerMessage ? findOwnerPath(path) : path);
  return where === "" ? text : `${where}: ${text}`;
};

function describeUnion(issue: Extract<Issue, { code: "invalid_union" }>, path: Path): string[] {
  if (issue.message.startsWith(UNION_MARK))
    return [describeProblem(path, issue.message.slice(UNION_MARK.length))];
  if (issue.message.startsWith(BRANCH_MARK)) {
    const branch = issue.errors[Number(issue.message.slice(BRANCH_MARK.length))];
    return branch ? describeIssues(branch, path) : [];
  }
  const matching = issue.errors.find(
    (branch) =>
      !branch.some((entry) => entry.path.length === 0 && SHAPE_CODES.includes(entry.code)),
  );
  return matching ? describeIssues(matching, path) : [describeProblem(path, issue.message)];
}

export function describeIssues(issues: readonly Issue[], prefix: Path = []): string[] {
  return issues.flatMap((issue) => {
    const path = [...prefix, ...issue.path];
    if (issue.code === "invalid_union") return describeUnion(issue, path);
    if (issue.code === "unrecognized_keys") {
      const where = describePath(path) || MENU_FILE_WHERE;
      return issue.message.split(UNKNOWN_KEY_SEPARATOR).map((line) => `${where}: ${line}`);
    }
    return [describeProblem(path, issue.message)];
  });
}
