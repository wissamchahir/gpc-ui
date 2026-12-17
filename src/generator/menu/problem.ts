export type Path = readonly (string | number)[];

export type Overflow = { readonly length: number; readonly limit: number };

export type Problem = {
  readonly path: Path;
  readonly message: string;
  readonly overflow?: Overflow;
};
