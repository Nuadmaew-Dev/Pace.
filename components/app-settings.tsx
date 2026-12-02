"use client";

import { Check, Moon, Settings2, Sun, X } from "lucide-react";
import { Dialog, Tabs } from "radix-ui";
import { useState } from "react";
import { DisplaySettings } from "@/components/display-settings";
import { SoundSettings } from "@/components/sound-settings";
import { UpdateSettings } from "@/components/update-settings";
import { NotificationSettings } from "@/components/notification-settings";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { defaultAppearance, type Appearance } from "@/lib/appearance";
import type { Copy } from "@/lib/copy";
import type { CueKind, Cues, Display } from "@/lib/device-preferences";
import type { NotificationCopy, NotificationPreference } from "@/lib/notification-preferences";
import { version } from "@/package.json";

const accents = [defaultAppearance.accent, "#63aaff", "#56d4ac", "#ffb367", "#ff83ad"];

export function AppSettings({ value, display, cues, copy, timerActive, notificationCopy, notifications, onNotificationsChange, onChange, onDisplayChange, onCuesChange, onSoundPreview }: {
  value: Appearance; display: Display; cues: Cues; copy: Copy;
  onChange: (value: Appearance) => void; onDisplayChange: (value: Display) => void; onCuesChange: (value: Cues) => void;
  onSoundPreview: (kind: CueKind) => void;
  timerActive: boolean;
  notificationCopy: NotificationCopy;
  notifications: NotificationPreference;
  onNotificationsChange: (preference: NotificationPreference) => void;
}) {
  const [open, setOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!installing) setOpen(next); }}>
      <Dialog.Trigger asChild>
        <Button size="icon" variant="outline" aria-label={copy.settings} title={copy.settings}><Settings2 /></Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="settings-dialog app-settings-dialog">
          <div className="dialog-heading">
            <span className="section-icon"><Settings2 size={19} /></span>
            <div>
              <Dialog.Title>{copy.settings}</Dialog.Title>
              <Dialog.Description className="sr-only">{`${copy.appearance}, ${copy.display}, ${copy.audio}, ${notificationCopy.tab}, ${copy.updates.tab}`}</Dialog.Description>
            </div>
            <Dialog.Close asChild><Button disabled={installing} size="icon" variant="ghost" aria-label={copy.close}><X /></Button></Dialog.Close>
          </div>

          <div className="dialog-body">
            <Tabs.Root defaultValue="appearance">
              <Tabs.List className="settings-tabs">
                <Tabs.Trigger value="appearance" disabled={installing}>{copy.appearance}</Tabs.Trigger>
                <Tabs.Trigger value="display" disabled={installing}>{copy.display}</Tabs.Trigger>
                <Tabs.Trigger value="sound" disabled={installing}>{copy.audio}</Tabs.Trigger>
                <Tabs.Trigger value="notifications" disabled={installing}>{notificationCopy.tab}</Tabs.Trigger>
                <Tabs.Trigger value="updates">{copy.updates.tab}</Tabs.Trigger>
              </Tabs.List>
              <Tabs.Content value="appearance" className="appearance-settings-grid">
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

                <ConfirmAction trigger={<Button className="display-reset" variant="outline">{copy.resetDefaults}</Button>} title={copy.confirmReset}
                  description={copy.resetNote} cancel={copy.cancel} confirm={copy.confirm} onConfirm={() => onChange(defaultAppearance)} />
              </Tabs.Content>
              <Tabs.Content value="display"><DisplaySettings value={display} copy={copy} onChange={onDisplayChange} /></Tabs.Content>
              <Tabs.Content value="sound"><SoundSettings value={cues} copy={copy} onChange={onCuesChange} onPreview={onSoundPreview} /></Tabs.Content>
              <Tabs.Content value="notifications">
                <NotificationSettings copy={notificationCopy} preference={notifications} onChange={onNotificationsChange} />
              </Tabs.Content>
              <Tabs.Content value="updates">
                <UpdateSettings version={version} copy={copy.updates} timerActive={timerActive} onInstallingChange={setInstalling} />
              </Tabs.Content>
            </Tabs.Root>
            <div className="dialog-actions settings-done">
              <Dialog.Close asChild><Button disabled={installing}>{copy.done}</Button></Dialog.Close>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
