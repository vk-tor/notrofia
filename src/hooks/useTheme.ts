import { useCallback, useEffect, useState } from 'react';
import { db } from '../db/database';
import type { ThemePreference } from '../types/models';

const THEME_STORAGE_KEY = 'notrofia-theme';
const THEME_EVENT_NAME = 'notrofia-theme-change';

function readStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  return 'system';
}

function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function applyThemeToDom(pref: ThemePreference): 'light' | 'dark' {
  const resolved = resolveTheme(pref);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', resolved);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#111622' : '#FAF9F5');
    }
  }
  return resolved;
}

// Aplica tema imediatamente na inicialização do módulo para evitar flash de tema claro
applyThemeToDom(readStoredPreference());

export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    applyThemeToDom(readStoredPreference())
  );

  // Sincroniza preferência persistida no IndexedDB na montagem inicial
  useEffect(() => {
    let active = true;
    db.userSettings.get('default').then((settings) => {
      if (!active || !settings?.themePreference) return;
      const pref = settings.themePreference;
      window.localStorage.setItem(THEME_STORAGE_KEY, pref);
      setPreferenceState(pref);
      setResolvedTheme(applyThemeToDom(pref));
    });
    return () => {
      active = false;
    };
  }, []);

  // Reage a alterações de tema disparadas por outras telas + preferência do sistema
  useEffect(() => {
    const syncApplied = (pref: ThemePreference) => {
      setPreferenceState(pref);
      setResolvedTheme(applyThemeToDom(pref));
    };

    const handleCustom = (e: Event) => {
      const custom = e as CustomEvent<ThemePreference>;
      if (custom.detail) syncApplied(custom.detail);
    };

    window.addEventListener(THEME_EVENT_NAME, handleCustom);

    const media =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const handleMedia = () => {
      if (readStoredPreference() === 'system') {
        setResolvedTheme(applyThemeToDom('system'));
      }
    };

    media?.addEventListener?.('change', handleMedia);
    return () => {
      window.removeEventListener(THEME_EVENT_NAME, handleCustom);
      media?.removeEventListener?.('change', handleMedia);
    };
  }, []);

  const setThemePreference = useCallback(async (nextPref: ThemePreference) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextPref);
      window.dispatchEvent(new CustomEvent<ThemePreference>(THEME_EVENT_NAME, { detail: nextPref }));
    }
    setPreferenceState(nextPref);
    setResolvedTheme(applyThemeToDom(nextPref));

    const cur = await db.userSettings.get('default');
    if (cur) {
      await db.userSettings.update('default', { themePreference: nextPref });
    }
  }, []);

  return {
    preference,
    resolvedTheme,
    setThemePreference,
  };
}
