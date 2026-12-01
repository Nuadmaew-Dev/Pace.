import { Switch as SwitchPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

export function Switch(props: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root className="setting-switch" {...props}>
      <SwitchPrimitive.Thumb />
    </SwitchPrimitive.Root>
  );
}
