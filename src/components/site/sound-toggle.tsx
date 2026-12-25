"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useUi } from "@/i18n/provider";
import { key, strum } from "@/lib/sound";

const KEY = "sound";
const listeners = new Set<() => void>();
const read = () => {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
};
const subscribe = (changed: () => void) => {
  listeners.add(changed);
  return () => listeners.delete(changed);
};

/** Off until someone asks for it. Then links, buttons and typing sound like a typewriter. */
export function SoundToggle() {
  const { sound } = useUi();
  const on = useSyncExternalStore(subscribe, read, () => false);

  useEffect(() => {
    if (!on) return;
    const controller = new AbortController();
    const { signal } = controller;
    const press = (event: Event) => (event.target as Element | null)?.closest?.("a, button, summary") && key();
    const type = (event: Event) => (event.target as Element | null)?.closest?.("input, textarea") && key();
    document.addEventListener("pointerdown", press, { signal });
    document.addEventListener("input", type, { signal });
    return () => controller.abort();
  }, [on]);

  const toggle = () => {
    try {
      if (on) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, "on");
    } catch {
      return;
    }
    listeners.forEach((changed) => changed());
    if (!on) strum();
  };

  return (
    <button type="button" onClick={toggle} aria-pressed={on} className="text-link cursor-pointer">
      {sound.label}
      <span aria-hidden="true">: {on ? sound.on : sound.off}</span>
    </button>
  );
}
