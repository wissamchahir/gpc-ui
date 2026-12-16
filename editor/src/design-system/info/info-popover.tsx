import { Popover } from "@base-ui/react/popover";
import { infoHandle } from "./handle.ts";
import "../popup/popup.css";
import "./info.css";

const POPUP_OFFSET = 6;

export function InfoPopover() {
  return (
    <Popover.Root handle={infoHandle}>
      {({ payload }) => (
        <Popover.Portal>
          <Popover.Positioner
            className="popup__positioner"
            side="top"
            align="start"
            sideOffset={POPUP_OFFSET}
          >
            <Popover.Popup className="popup info__popup">
              {payload !== undefined && (
                <>
                  <Popover.Title className="info__title">{payload.label}</Popover.Title>
                  <Popover.Description className="info__description">
                    {payload.description}
                  </Popover.Description>
                </>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      )}
    </Popover.Root>
  );
}
