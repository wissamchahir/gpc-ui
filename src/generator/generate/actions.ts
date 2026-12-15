export const ACTIONS = ["NONE", "RESET", "CLOSE", "USER"] as const;

type ActionName = (typeof ACTIONS)[number];

export const findActionNumber = (name: ActionName): number => ACTIONS.indexOf(name);

export const USER_ACTION_NUMBER = findActionNumber("USER");

export const MENU_ACTION_INDEX = { RESET: 0, CLOSE: 1 } as const;

export const FIRST_CUSTOM_ACTION_INDEX = Object.keys(MENU_ACTION_INDEX).length;
