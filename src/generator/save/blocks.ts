const BLOCKS_START_WITH_PROFILES = 3;
const BLOCKS_START_WITHOUT_PROFILES = 2;

export const findBlocksStart = (profileCount: number) =>
  profileCount > 0 ? BLOCKS_START_WITH_PROFILES : BLOCKS_START_WITHOUT_PROFILES;
