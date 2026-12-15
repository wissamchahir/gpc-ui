import { requireIdentifier } from "./identifier.ts";

const SCREEN_ID_MESSAGE =
  'a screen\'s "id" is made of letters, digits and _, starting with a letter, like "flying"';

export const requireScreenId = () => requireIdentifier(SCREEN_ID_MESSAGE);
