import { Input as AriaInput } from "react-aria-components";
import type { ComponentProps } from "react";
import { inputElementClassName } from "@/components/base/input/input";
import { cx } from "@/utils/cx";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <AriaInput
      {...props}
      data-slot="input"
      className={cx(
        inputElementClassName,
        "h-9 w-full rounded-xl border border-border-button-default bg-background-secondary-default px-3 py-1 text-body-regular focus-visible:ring-2 focus-visible:ring-border-focus-ring aria-invalid:border-border-error-default",
        className,
      )}
    />
  );
}
