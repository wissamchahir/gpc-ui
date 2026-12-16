import { MenuError } from "../menu/error.ts";

const LOOK_MESSAGE =
  "Something in the menu is too big or too far across for the Zen to draw. Make the parts smaller, or use smaller borders and padding.";

export class LookError extends MenuError {
  constructor(detail: string) {
    super([{ path: [], message: `${LOOK_MESSAGE} The compiler says: ${detail}` }]);
  }
}
