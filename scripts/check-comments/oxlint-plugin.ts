import { COMMENT_PROBLEM } from "./message.ts";

interface Comment {
  readonly loc: {
    readonly start: { readonly line: number; readonly column: number };
    readonly end: { readonly line: number; readonly column: number };
  };
}

interface Context {
  readonly sourceCode: { readonly getAllComments: () => readonly Comment[] };
  readonly report: (problem: { readonly loc: Comment["loc"]; readonly message: string }) => void;
}

export default {
  meta: { name: "comments" },
  rules: {
    "no-comments": {
      create: (context: Context) => ({
        Program: () => {
          for (const comment of context.sourceCode.getAllComments()) {
            context.report({ loc: comment.loc, message: COMMENT_PROBLEM });
          }
        },
      }),
    },
  },
};
