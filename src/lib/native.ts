/**
 * Android app glue: the phone's Back button, pausing sound when the app goes to the
 * background, and opening the app's system settings (to re-allow the microphone).
 * Everything here does nothing in a browser.
 */
import { useEffect, useRef } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { stopSpeaking } from './speech';
import { stopListening } from './listen';

export const isNativeApp = () => Capacitor.isNativePlatform();

// ---------- Back button ----------

type Handler = { priority: number; run: () => void };
const handlers = new Set<Handler>();

/**
 * While `active`, the phone's Back button runs `onBack`. When several screens are
 * listening, the highest `priority` wins (a popup above a lesson above a section).
 * With none, Back sends the app to the background instead of closing it, so a child
 * can't lose their place by accident.
 */
export function useBackButton(onBack: () => void, active: boolean, priority: number) {
  const latest = useRef(onBack);
  useEffect(() => { latest.current = onBack; });
  useEffect(() => {
    if (!active) return;
    const h: Handler = { priority, run: () => latest.current() };
    handlers.add(h);
    return () => { handlers.delete(h); };
  }, [active, priority]);
}

let installed = false;
/** Call once at start-up. */
export function installNativeHandlers() {
  if (installed || !isNativeApp()) return;
  installed = true;
  void App.addListener('backButton', () => {
    const top = [...handlers].sort((a, b) => b.priority - a.priority)[0];
    if (top) top.run();
    else void App.minimizeApp();
  });
  // Stop talking and listening when the app is hidden (home button, phone call, screen off).
  void App.addListener('pause', () => { stopListening(); stopSpeaking(); });
}

// ---------- system settings ----------

const AppSettings = registerPlugin<{ open(): Promise<void> }>('AppSettings');

/** Opens WonderKids' page in Android settings, where a grown-up can allow the microphone. */
export const openAppSettings = () => AppSettings.open().catch(() => undefined);
