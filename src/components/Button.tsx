import { type ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

type Variant = "primary" | "secondary" | "link";

// `variant`, plus every prop a normal <button> takes (onClick, disabled, className...).
type ButtonProps = {
  variant?: Variant;
} & ComponentProps<"button">;

// twMerge joins the class lists and drops any class that a later one overrides, so the link
// variant's p-0 replaces px-2 py-1, and a className passed in wins over both.
export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={twMerge(
        "transition-colors rounded px-2 py-1 disabled:opacity-30 disabled:cursor-not-allowed",
        getVariantStyles(variant),
        className,
      )}
    />
  );
}

function getVariantStyles(variant: Variant) {
  switch (variant) {
    case "primary":
      return "bg-orange-600 text-zinc-100 hover:bg-orange-500 active:bg-orange-400";
    case "secondary":
      return "bg-zinc-700 hover:bg-zinc-600 active:bg-zinc-500 text-zinc-200";
    case "link":
      return "p-0 text-left text-orange-400 hover:text-orange-300 active:text-orange-200 hover:underline";

    // `satisfies never` only matters to TypeScript: it complains here if a new variant has no
    // case above.
    default:
      throw new Error(`Invalid variant: ${variant satisfies never}`);
  }
}
