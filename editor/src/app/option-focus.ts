import { useEffect, useState } from "react";

const FLASH_MILLISECONDS = 1400;

type Request = { readonly key: string; readonly timestamp: number };

export type OptionFocus = Request & { readonly isFlashing: boolean };

export function useOptionFocus(): readonly [OptionFocus | null, (key: string) => void] {
  const [request, setRequest] = useState<Request | null>(null);
  const [flashingTimestamp, setFlashingTimestamp] = useState<number | null>(null);
  useEffect(() => {
    if (flashingTimestamp === null) return;
    const timer = setTimeout(() => setFlashingTimestamp(null), FLASH_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [flashingTimestamp]);
  const focusOption = (key: string) => {
    const timestamp = Date.now();
    setRequest({ key, timestamp });
    setFlashingTimestamp(timestamp);
  };
  const focus =
    request === null ? null : { ...request, isFlashing: request.timestamp === flashingTimestamp };
  return [focus, focusOption];
}
