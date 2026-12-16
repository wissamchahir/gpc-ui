import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentProps } from "react";
import { joinClassNames } from "../class-names.ts";
import "./button.css";

type Tone = "primary" | "quiet" | "muted" | "danger" | "raised";

type ButtonProperties = Omit<ComponentProps<typeof BaseButton>, "className"> & {
  tone: Tone;
  className?: string;
};

export function Button({ tone, className, ...properties }: ButtonProperties) {
  return (
    <BaseButton
      {...properties}
      className={joinClassNames("button", `button--${tone}`, className)}
    />
  );
}
