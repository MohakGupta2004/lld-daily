'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState, newState, syncDay } from './logic';
import { buildReminders } from './reminders';

const STORAGE_KEY = 'lld-desktop-state';
const SYNC_EVERY_MS = 30000;

type Store = {
  state: AppState;
  update: (change: (old: AppState, now: number) => AppState) => void;
  replace: (next: AppState) => void;
};

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreProvider missing');
  return store;
}

declare global {
  interface Window {
    lld?: {
      schedule: (list: { at: number; title: string; body: string }[]) => void;
      setLaunchAtLogin: (on: boolean) => void;
    };
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const stateRef = useRef<AppState | null>(null);

  function commit(next: AppState) {
    stateRef.current = next;
    setState(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    if (window.lld) window.lld.schedule(buildReminders(next));
  }

  function update(change: (old: AppState, now: number) => AppState) {
    if (!stateRef.current) return;
    const now = Date.now();
    commit(syncDay(change(stateRef.current, now), now));
  }

  function replace(next: AppState) {
    commit(syncDay(next, Date.now()));
  }

  function syncNow() {
    if (!stateRef.current) return;
    const synced = syncDay(stateRef.current, Date.now());
    if (JSON.stringify(synced) !== JSON.stringify(stateRef.current)) commit(synced);
  }

  useEffect(() => {
    const base = newState();
    let saved: Partial<AppState> = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (e) {
      saved = {};
    }
    const loaded: AppState = { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
    commit(syncDay(loaded, Date.now()));
    const interval = setInterval(syncNow, SYNC_EVERY_MS);
    return () => clearInterval(interval);
  }, []);

  // children render only in the browser after loading, so dates never run at build time
  if (!state) return null;
  return <StoreContext.Provider value={{ state, update, replace }}>{children}</StoreContext.Provider>;
}
