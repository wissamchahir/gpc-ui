import { requireIdentifier } from "./identifier.ts";

const SCREEN_ID_MESSAGE = 'Use letters, digits and _, starting with a letter, like "flying".';

export const requireScreenId = () => requireIdentifier(SCREEN_ID_MESSAGE);
