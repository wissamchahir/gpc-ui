import type { z } from "zod";
import type { Path, Problem } from "../../problem.ts";
import { UNKNOWN_KEY_SEPARATOR } from "../strict-object.ts";
import { BRANCH_MARK, UNION_MARK } from "../union-message.ts";

type Issue = z.core.$ZodIssue;

const SHAPE_CODES: readonly string[] = ["invalid_type", "invalid_value"];

const toPath = (path: readonly PropertyKey[]): Path =>
  path.map((part) => (typeof part === "number" ? part : String(part)));

const describeProblem = (path: Path, message: string): Problem => ({ path, message });

function describeUnion(issue: Extract<Issue, { code: "invalid_union" }>, path: Path): Problem[] {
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

export function describeIssues(issues: readonly Issue[], prefix: Path = []): Problem[] {
  return issues.flatMap((issue) => {
    const path = [...prefix, ...toPath(issue.path)];
    if (issue.code === "invalid_union") return describeUnion(issue, path);
    if (issue.code === "unrecognized_keys")
      return issue.message.split(UNKNOWN_KEY_SEPARATOR).map((message) => ({ path, message }));
    return [describeProblem(path, issue.message)];
  });
}
