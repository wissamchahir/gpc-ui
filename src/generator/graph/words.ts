const SAMPLES_PER_WORD = 4;

export const countSampleWords = (samples: number) => Math.ceil(samples / SAMPLES_PER_WORD);

export const listWordStarts = (wordCounts: readonly number[]) =>
  wordCounts.map((_, index) => wordCounts.slice(0, index).reduce((sum, count) => sum + count, 0));
