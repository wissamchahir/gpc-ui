import { requireIdentifier } from "./identifier.ts";

export const SETTING_ID_MESSAGE =
  'Use letters, digits and _, starting with a letter, like "rapid_fire".';

export const requireSettingId = () => requireIdentifier(SETTING_ID_MESSAGE);
