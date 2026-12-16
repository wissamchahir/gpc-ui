import type { z } from "zod";
import type { Path, Problem } from "../../problem.ts";
import { UNKNOWN_KEY_SEPARATOR } from "../strict-object.ts";
import { BRANCH_MARK, UNION_MARK } from "../union-message.ts";

type Issue = z.core.$ZodIssue;

const SHAPE_CODES: readonly string[] = ["invalid_type", "invalid_value"];

const toPath = (path: readonly PropertyKey[]): Path =>
  path.map((part) => (typeof part === "number" ? part : String(part)));

export type Failure = { readonly problem: Problem; readonly removals: readonly Path[] };

const describeFailure = (path: Path, message: string): Failure => ({
  problem: { path, message },
  removals: path.length === 0 ? [] : [path],
});

function describeUnion(issue: Extract<Issue, { code: "invalid_union" }>, path: Path): Failure[] {
  if (issue.message.startsWith(UNION_MARK))
    return [describeFailure(path, issue.message.slice(UNION_MARK.length))];
  if (issue.message.startsWith(BRANCH_MARK)) {
    const branch = issue.errors[Number(issue.message.slice(BRANCH_MARK.length))];
    return branch ? findFailures(branch, path) : [];
  }
  const matching = issue.errors.find(
    (branch) =>
      !branch.some((entry) => entry.path.length === 0 && SHAPE_CODES.includes(entry.code)),
  );
  return matching ? findFailures(matching, path) : [describeFailure(path, issue.message)];
}

function describeUnknownKeys(
  issue: Extract<Issue, { code: "unrecognized_keys" }>,
  path: Path,
): Failure[] {
  return issue.message.split(UNKNOWN_KEY_SEPARATOR).map((message, index) => {
    const key = issue.keys[index];
    return {
      problem: { path, message },
      removals: key === undefined ? [] : [[...path, key]],
    };
  });
}

export function findFailures(issues: readonly Issue[], prefix: Path = []): Failure[] {
  return issues.flatMap((issue) => {
    const path = [...prefix, ...toPath(issue.path)];
    if (issue.code === "invalid_union") return describeUnion(issue, path);
    if (issue.code === "unrecognized_keys") return describeUnknownKeys(issue, path);
    return [describeFailure(path, issue.message)];
  });
}
