export const UNION_MARK = "\u0002text:";
export const BRANCH_MARK = "\u0002kind:";

export const markUnion = (message: string): string => `${UNION_MARK}${message}`;

export const markBranch = (index: number): string => `${BRANCH_MARK}${index}`;
