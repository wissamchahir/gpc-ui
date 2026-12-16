import { Popover } from "@base-ui/react/popover";

export type Topic = { readonly label: string; readonly description: string };

export const infoHandle = Popover.createHandle<Topic>();
