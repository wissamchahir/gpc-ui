export const findLookIndex = (values: readonly string[], given: unknown, fallback: string) => {
  const index = values.findIndex((value) => value === given);
  return index < 0 ? values.indexOf(fallback) : index;
};
