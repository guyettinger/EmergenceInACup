import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Visual style of a {@link Button}. */
type ButtonVariant = "primary" | "secondary";
/** Padding/weight scale of a {@link Button}. */
type ButtonSize = "sm" | "md";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-crema text-milk hover:bg-crema-deep",
  secondary: "border border-foam text-espresso-ink hover:bg-foam/50",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "px-4 py-1.5 text-sm font-medium",
  md: "px-4 py-2 text-sm font-semibold",
};

/**
 * Props for the {@link Button} component.
 */
interface ButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "type"
> {
  /** Visual style. Defaults to `primary`. */
  variant?: ButtonVariant;
  /** Padding/weight scale. Defaults to `sm`. */
  size?: ButtonSize;
}

/**
 * The shared pill button used across the demos and the simulator. Renders a
 * `type="button"` element; pass `className` for one-off layout tweaks (e.g.
 * `flex-1`, `whitespace-nowrap`).
 */
export function Button({
  variant = "primary",
  size = "sm",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "rounded-full transition-colors",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
