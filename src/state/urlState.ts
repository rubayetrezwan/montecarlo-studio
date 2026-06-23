import type { Model } from '../core/types';

export function encodeModel(model: Model): string {
  const json = JSON.stringify(model);
  // Unicode-safe base64
  return btoa(encodeURIComponent(json));
}

export function decodeModel(encoded: string): Model | null {
  try {
    const json = decodeURIComponent(atob(encoded));
    const parsed = JSON.parse(json);
    if (
      parsed &&
      Array.isArray(parsed.variables) &&
      typeof parsed.formula === 'string' &&
      typeof parsed.trials === 'number' &&
      typeof parsed.seed === 'number'
    ) {
      return parsed as Model;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeModelToUrl(model: Model): void {
  const encoded = encodeModel(model);
  const url = `${window.location.pathname}#m=${encoded}`;
  window.history.replaceState(null, '', url);
}

export function readModelFromUrl(): Model | null {
  const hash = window.location.hash;
  const match = hash.match(/m=([^&]+)/);
  if (!match) return null;
  return decodeModel(match[1]);
}
