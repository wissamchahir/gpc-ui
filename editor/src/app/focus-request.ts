import { useEffect, useState } from "react";

const FLASH_MILLISECONDS = 1400;

type Request<Target> = { readonly target: Target; readonly timestamp: number };

export type FocusRequest<Target> = Request<Target> & { readonly isFlashing: boolean };

export function useFocusRequest<Target>(): readonly [
  FocusRequest<Target> | null,
  (target: Target) => void,
] {
  const [request, setRequest] = useState<Request<Target> | null>(null);
  const [flashingTimestamp, setFlashingTimestamp] = useState<number | null>(null);
  useEffect(() => {
    if (flashingTimestamp === null) return;
    const timer = setTimeout(() => setFlashingTimestamp(null), FLASH_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [flashingTimestamp]);
  const focus = (target: Target) => {
    const timestamp = Date.now();
    setRequest({ target, timestamp });
    setFlashingTimestamp(timestamp);
  };
  const shown =
    request === null ? null : { ...request, isFlashing: request.timestamp === flashingTimestamp };
  return [shown, focus];
}
