export type Profiles = {
  readonly count?: number | undefined;
  readonly names?: readonly string[] | undefined;
  readonly rename?: boolean | undefined;
  readonly popup?: boolean | undefined;
  readonly after?: string | undefined;
  readonly afterCopy?: string | undefined;
  readonly afterRename?: string | undefined;
};

export const DEFAULT_COUNT = 3;
export const MINIMUM_COUNT = 1;
export const MAXIMUM_COUNT = 8;
export const NAME_LENGTH = 8;
export const DEFAULT_AFTER = "stay";
