import { Input as BaseInput } from "@base-ui/react/input";
import type { ComponentProps } from "react";
import { joinClassNames } from "../class-names.ts";
import "./input.css";

type Appearance = "boxed" | "bare" | "code";

type InputProperties = Omit<ComponentProps<typeof BaseInput>, "className"> & {
  appearance: Appearance;
  className?: string;
};

export function Input({ appearance, className, ...properties }: InputProperties) {
  return (
    <BaseInput
      spellCheck={false}
      autoComplete="off"
      data-1p-ignore=""
      {...properties}
      className={joinClassNames("input", `input--${appearance}`, className)}
    />
  );
}
