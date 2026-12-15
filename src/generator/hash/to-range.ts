import { hashFnv1a } from "./fnv1a.ts";

export const hashToRange = (text: string, range: number) => (hashFnv1a(text) % range) + 1;
