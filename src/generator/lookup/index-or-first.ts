export const findIndexOrFirst = <Value>(
  values: readonly Value[],
  isMatch: (value: Value) => boolean,
) => Math.max(0, values.findIndex(isMatch));
