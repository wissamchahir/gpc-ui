import { Popover } from "@base-ui/react/popover";
import { infoHandle, type Topic } from "./handle.ts";
import "./info.css";

const OPEN_DELAY = 200;

export function Info({ label, description }: Topic) {
  return (
    <Popover.Trigger
      handle={infoHandle}
      payload={{ label, description }}
      openOnHover
      delay={OPEN_DELAY}
      className="info__trigger"
      aria-label={`About ${label.toLowerCase()}`}
    >
      <svg className="info__icon" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.1" />
        <path d="M8 7.25v3.5" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="8" cy="5.25" r=".75" fill="currentColor" />
      </svg>
    </Popover.Trigger>
  );
}
