import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("min-w-0 rounded-md bg-transparent text-center outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50", className)} {...props} />;
}
