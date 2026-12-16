import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findDisableDirectiveLines } from "./check-comments/disable-directives.ts";
import { findGpcCommentLines } from "./check-comments/gpc.ts";
import { COMMENT_PROBLEM } from "./check-comments/message.ts";

const COMMENT_FINDERS = new Map<string, (source: string, path: string) => number[]>([
  [".js", findDisableDirectiveLines],
  [".mjs", findDisableDirectiveLines],
  [".ts", findDisableDirectiveLines],
  [".tsx", findDisableDirectiveLines],
  [".gpc", findGpcCommentLines],
]);

if (import.meta.main) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    {
      cwd: root,
      encoding: "utf8",
    },
  )
    .split("\0")
    .filter((path) => path && !path.startsWith("vendor/"));
  let commentCount = 0;
  for (const path of files) {
    const findComments = COMMENT_FINDERS.get(extname(path));
    if (!findComments) continue;
    let source: string;
    try {
      source = readFileSync(join(root, path), "utf8");
    } catch {
      continue;
    }
    for (const line of findComments(source, path)) {
      commentCount++;
      console.log(`${path}:${line}`);
    }
  }
  if (commentCount > 0) {
    console.log(`${commentCount} comments. ${COMMENT_PROBLEM}`);
    process.exitCode = 1;
  }
}
