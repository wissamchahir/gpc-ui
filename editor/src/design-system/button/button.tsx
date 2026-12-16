import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentProps } from "react";
import { joinClassNames } from "../class-names.ts";
import "./button.css";

type Tone = "primary" | "quiet" | "danger";
type Shape = "inline" | "edge";

type ButtonProperties = Omit<ComponentProps<typeof BaseButton>, "className"> & {
  tone: Tone;
  shape: Shape;
  className?: string;
};

export function Button({ tone, shape, className, ...properties }: ButtonProperties) {
  return (
    <BaseButton
      {...properties}
      className={joinClassNames("button", `button--${tone}`, `button--${shape}`, className)}
    />
  );
}
