import { useCallback, useEffect, useState } from "react";
import type { Hemisphere } from "./critters";
import { wallNow } from "./time";

export interface Settings {
  /** IANA name, or "" to follow the device */
  zone: string;
  hemisphere: Hemisphere;
  h24: boolean;
  image: "icon" | "book";
}

const DEFAULTS: Settings = { zone: "", hemisphere: "north", h24: false, image: "icon" };

function load<T>(key: string, fallback: T, check: (v: unknown) => T): T {
  try {
    const s = localStorage.getItem(key);
    return s ? check(JSON.parse(s)) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: keep it for this visit */ }
}

function checkSettings(v: unknown): Settings {
  const s = { ...DEFAULTS, ...(v as Partial<Settings>) };
  try { new Intl.DateTimeFormat("en-US", { timeZone: s.zone || undefined }); } catch { s.zone = ""; }
  return s;
}

export function useSettings() {
  const [settings, set] = useState(() => load("acnh.settings", DEFAULTS, checkSettings));
  useEffect(() => save("acnh.settings", settings), [settings]);
  const patch = useCallback((p: Partial<Settings>) => set((s) => ({ ...s, ...p })), []);
  return [settings, patch] as const;
}

export function useCaught() {
  const [caught, set] = useState<ReadonlySet<string>>(() =>
    load("acnh.caught", new Set<string>(), (v) => new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : [])));
  useEffect(() => save("acnh.caught", [...caught]), [caught]);
  const toggle = useCallback((id: string) => set((old) => {
    const next = new Set(old);
    if (!next.delete(id)) next.add(id);
    return next;
  }), []);
  return [caught, toggle] as const;
}

/** Island time, updated when the minute turns. */
export function useNow(zone: string) {
  const [now, set] = useState(() => wallNow(zone));
  useEffect(() => {
    const tick = () => set(wallNow(zone));
    tick();
    const id = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [zone]);
  return now;
}

export function useMedia(query: string) {
  const [on, set] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const f = () => set(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, [query]);
  return on;
}
