// Small UI helpers: theme handling and formatting.

export const THEMES = ["dark", "light", "nord", "rose"];

export function applyTheme(theme) {
  const next = THEMES.includes(theme) ? theme : "dark";
  document.documentElement.dataset.theme = next;
}

export function nextTheme(current) {
  const index = THEMES.indexOf(current);
  return THEMES[(index + 1) % THEMES.length];
}

export function formatSeconds(value) {
  return `${Math.max(0, Math.ceil(value))}s`;
}
