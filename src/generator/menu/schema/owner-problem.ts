export const OWNER_MARK = "\u0001";

export const markOwner = (message: string): string => `${OWNER_MARK}${message}`;
