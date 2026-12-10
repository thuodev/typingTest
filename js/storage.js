// Thin, versioned localStorage layer. All reads are defensive.

const SETTINGS_KEY = "tt.v1.settings";
const RESULTS_KEY = "tt.v1.results";
const MAX_RESULTS = 200;

export const DEFAULT_SETTINGS = {
  theme: "dark",
  duration: 30,
  category: "general",
  mode: "words",
  punctuation: false,
  numbers: false,
  sound: false,
  liveStats: true,
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be full or unavailable (private mode). Fail silently.
  }
}

export function getSettings() {
  const stored = readJSON(SETTINGS_KEY, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(settings) {
  writeJSON(SETTINGS_KEY, settings);
}

export function getResults() {
  const stored = readJSON(RESULTS_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

export function addResult(result) {
  const results = getResults();
  results.push(result);
  writeJSON(RESULTS_KEY, results.slice(-MAX_RESULTS));
}

/** Replace the stored list (used after merging cloud results). */
export function setResults(results) {
  const sorted = [...results].sort((a, b) => a.timestamp - b.timestamp);
  writeJSON(RESULTS_KEY, sorted.slice(-MAX_RESULTS));
}

export function clearResults() {
  writeJSON(RESULTS_KEY, []);
}
