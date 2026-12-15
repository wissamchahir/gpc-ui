const SMALL_MENU_ITEM_COUNT = 4;

export interface Variant {
  shouldUnrollItems: boolean;
  shouldStoreDefaults: boolean;
}

export const PLAIN_VARIANT: Variant = { shouldUnrollItems: false, shouldStoreDefaults: false };

export function searchVariants(itemCount: number): Variant[] {
  const isSmall = itemCount <= SMALL_MENU_ITEM_COUNT;
  return (isSmall ? [false, true] : [false]).flatMap((shouldUnrollItems) =>
    [false, true].map((shouldStoreDefaults) => ({ shouldUnrollItems, shouldStoreDefaults })),
  );
}
