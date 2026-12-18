import type { ComponentProps } from "react";
import { RiArrowDownSLine } from "@remixicon/react";
import { cx } from "@/utils/cx";

export function NativeSelect({
  className,
  inline = false,
  ...props
}: Omit<ComponentProps<"select">, "size"> & { inline?: boolean }) {
  const control = (
    <select
      {...props}
      data-slot={inline ? undefined : "native-select"}
      className={cx(
        "min-w-0 rounded-xl border border-border-button-default bg-background-secondary-default px-3 text-body-regular text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:opacity-50 aria-invalid:border-border-error-default",
        !inline && "h-9 w-full appearance-none pe-9",
        className,
      )}
    />
  );

  if (inline) return control;
  return (
    <div className="relative w-fit" data-slot="native-select-wrapper">
      {control}
      <RiArrowDownSLine
        aria-hidden="true"
        className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-foreground-icon-secondary"
        data-slot="native-select-icon"
      />
    </div>
  );
}
