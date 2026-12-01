import { AlertDialog } from "radix-ui";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/button";

export function ConfirmAction({ trigger, title, description, cancel, confirm, onConfirm }: {
  trigger: ReactElement; title: string; description: string; cancel: string; confirm: string; onConfirm: () => void;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="dialog-overlay confirmation-overlay" />
        <AlertDialog.Content className="settings-dialog confirmation-dialog">
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{description}</AlertDialog.Description>
          <div className="dialog-actions">
            <AlertDialog.Cancel asChild><Button variant="outline">{cancel}</Button></AlertDialog.Cancel>
            <AlertDialog.Action asChild><Button onClick={onConfirm}>{confirm}</Button></AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
