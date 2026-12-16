import { useEffect, useState } from "react";

const COPIED_MILLISECONDS = 1500;

export type Copier = {
  readonly isCopied: boolean;
  readonly copy: (text: string) => void;
};

export function useCopied(onError: (error: unknown) => void): Copier {
  const [copiedAt, setCopiedAt] = useState<number | null>(null);
  useEffect(() => {
    if (copiedAt === null) return;
    const timer = setTimeout(() => setCopiedAt(null), COPIED_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [copiedAt]);
  return {
    isCopied: copiedAt !== null,
    copy: (text) => {
      navigator.clipboard.writeText(text).then(() => setCopiedAt(Date.now()), onError);
    },
  };
}
