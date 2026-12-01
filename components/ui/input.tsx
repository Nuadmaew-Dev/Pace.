import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: ComponentProps<"input">) {
  return (
    <input type={type} data-slot="input" className={cn(
      "min-w-0 rounded-md bg-transparent text-center outline-none transition-[color,box-shadow] selection:bg-primary selection:text-primary-foreground focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-[var(--danger)]",
      className,
    )} {...props} />
  );
}
