"use client";

import { Check, Moon, Settings2, Sun, X } from "lucide-react";
import { AlertDialog, Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { defaultAppearance, type Appearance } from "@/lib/appearance";
import type { Copy } from "@/lib/copy";

const accents = [defaultAppearance.accent, "#63aaff", "#56d4ac", "#ffb367", "#ff83ad"];

export function AppSettings({ value, copy, onChange }: {
  value: Appearance;
  copy: Copy;
  onChange: (value: Appearance) => void;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button size="icon" variant="outline" aria-label={copy.settings} title={copy.settings}><Settings2 /></Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="settings-dialog">
          <div className="dialog-heading">
            <span className="section-icon"><Settings2 size={19} /></span>
            <div>
              <Dialog.Title>{copy.settings}</Dialog.Title>
              <Dialog.Description>{copy.appearance}</Dialog.Description>
            </div>
            <Dialog.Close asChild><Button size="icon" variant="ghost" aria-label={copy.close}><X /></Button></Dialog.Close>
          </div>

          <fieldset className="preferences-field">
            <legend>{copy.theme}</legend>
            <div className="mode-switch preference-options">
              <Button variant="ghost" aria-pressed={value.theme === "dark"} onClick={() => onChange({ ...value, theme: "dark" })}><Moon />{copy.dark}</Button>
              <Button variant="ghost" aria-pressed={value.theme === "light"} onClick={() => onChange({ ...value, theme: "light" })}><Sun />{copy.light}</Button>
            </div>
          </fieldset>

          <fieldset className="preferences-field">
            <legend>{copy.accent}</legend>
            <div className="theme-swatches">
              {accents.map((accent) => (
                <Button key={accent} variant="outline" size="icon" className="theme-swatch" aria-label={`${copy.accent} ${accent}`}
                  aria-pressed={value.accent === accent} onClick={() => onChange({ ...value, accent })}>
                  <span style={{ backgroundColor: accent }}>{value.accent === accent && <Check />}</span>
                </Button>
              ))}
            </div>
            <div className="color-field">
              <Label htmlFor="accent-picker">{copy.customColor}</Label>
              <code>{value.accent.toUpperCase()}</code>
              <Input id="accent-picker" type="color" value={value.accent}
                onChange={(event) => onChange({ ...value, accent: event.target.value })} />
            </div>
          </fieldset>

          <fieldset className="preferences-field">
            <legend>{copy.language}</legend>
            <div className="mode-switch preference-options">
              <Button variant="ghost" lang="en" aria-pressed={value.language === "en"} onClick={() => onChange({ ...value, language: "en" })}>English</Button>
              <Button variant="ghost" lang="th" aria-pressed={value.language === "th"} onClick={() => onChange({ ...value, language: "th" })}>ไทย</Button>
            </div>
          </fieldset>

          <div className="dialog-actions">
            <AlertDialog.Root>
              <AlertDialog.Trigger asChild><Button variant="outline">{copy.resetDefaults}</Button></AlertDialog.Trigger>
              <AlertDialog.Portal>
                <AlertDialog.Overlay className="dialog-overlay confirmation-overlay" />
                <AlertDialog.Content className="settings-dialog confirmation-dialog">
                  <AlertDialog.Title>{copy.confirmReset}</AlertDialog.Title>
                  <AlertDialog.Description>{copy.resetNote}</AlertDialog.Description>
                  <div className="dialog-actions">
                    <AlertDialog.Cancel asChild><Button variant="outline">{copy.cancel}</Button></AlertDialog.Cancel>
                    <AlertDialog.Action asChild><Button onClick={() => onChange(defaultAppearance)}>{copy.confirm}</Button></AlertDialog.Action>
                  </div>
                </AlertDialog.Content>
              </AlertDialog.Portal>
            </AlertDialog.Root>
            <Dialog.Close asChild><Button>{copy.done}</Button></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
