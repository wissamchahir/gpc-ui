export interface NameLookup {
  has(name: string): boolean;
}

export interface NameRecorder {
  add(name: string): void;
}

export interface PassReport {
  cloned?: NameRecorder;
  declined?: NameRecorder;
}

export type CloneChoice = boolean | NameLookup;

export type IterationLimit = (iterations: number) => boolean;

export const SINGLE_ITERATION = 1;

export const isCloneAllowed = (choice: CloneChoice, name: string): boolean =>
  choice === true || (choice !== false && choice.has(name));
