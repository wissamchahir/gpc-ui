import { GRAPH_SAMPLE_MILLISECONDS, GRAPH_SAMPLES } from "../menu/limits.ts";
import { requireWholeNumber } from "../menu/schema/require/whole-number.ts";

export const buildSampling = (kind: keyof typeof GRAPH_SAMPLES) => ({
  samples: requireWholeNumber(
    GRAPH_SAMPLES[kind].minimum,
    GRAPH_SAMPLES[kind].maximum,
    `how many values the ${kind} plots: a whole number from ${GRAPH_SAMPLES[kind].minimum} to ${GRAPH_SAMPLES[kind].maximum}`,
  ).optional(),
  every: requireWholeNumber(
    GRAPH_SAMPLE_MILLISECONDS.minimum,
    GRAPH_SAMPLE_MILLISECONDS.maximum,
    `the ms between two samples: a whole number from ${GRAPH_SAMPLE_MILLISECONDS.minimum} to ${GRAPH_SAMPLE_MILLISECONDS.maximum}`,
  ).optional(),
});
