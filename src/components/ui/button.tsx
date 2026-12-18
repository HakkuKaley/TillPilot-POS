import type { ComponentProps } from "react";
import { buttonStyles } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";

const variants = {
  default: buttonStyles.variant.primary,
  destructive: buttonStyles.variant.danger,
  outline: buttonStyles.variant.secondary,
  secondary: buttonStyles.variant.secondary,
  ghost:
    "bg-transparent text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary",
  link: "text-accent-700 underline-offset-4 hover:underline",
};

const sizes = {
  default: "h-9 px-4 py-2",
  xs: "h-6 px-2 text-caption-1-semibold",
  sm: "h-8 px-3",
  lg: "h-10 px-6",
  icon: "size-9",
  "icon-xs": "size-6",
  "icon-sm": "size-8",
  "icon-lg": "size-10",
};

export function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}) {
  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cx(
        buttonStyles.base,
        "shrink-0 gap-2 rounded-xl text-body-medium disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
