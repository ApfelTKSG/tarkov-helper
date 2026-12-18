'use client';

import {
  DISPLAY_PREFERENCES_KEY,
  parseItemLanguage,
  type ItemLanguage,
} from '../domain/display-language.ts';

const initial = { itemLanguage: 'ja' as ItemLanguage, ready: false, error: '' };
let state = initial;
let initialized = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
export const subscribeDisplayPreferences = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getDisplayPreferences = () => state;
export const getServerDisplayPreferences = () => initial;

export function initializeDisplayPreferences() {
  if (initialized) return;
  initialized = true;
  try {
    state = {
      itemLanguage: parseItemLanguage(window.localStorage.getItem(DISPLAY_PREFERENCES_KEY)),
      ready: true,
      error: '',
    };
  } catch {
    state = {
      ...initial,
      ready: true,
      error: '表示言語の設定を読み込めませんでした。日本語で表示しています。',
    };
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== DISPLAY_PREFERENCES_KEY && event.key !== null) return;
    try {
      state = { itemLanguage: parseItemLanguage(event.newValue), ready: true, error: '' };
    } catch {
      state = { ...state, error: '別タブの表示言語設定を読み込めませんでした。' };
    }
    emit();
  });
  emit();
}

export function changeItemLanguage(itemLanguage: ItemLanguage) {
  if (itemLanguage !== 'ja' && itemLanguage !== 'en') return;
  let error = '';
  try {
    window.localStorage.setItem(DISPLAY_PREFERENCES_KEY, JSON.stringify({ itemLanguage }));
  } catch {
    error =
      '表示言語を保存できませんでした。この画面には反映していますが、再読み込みで元に戻ります。';
  }
  state = { itemLanguage, ready: true, error };
  emit();
}
