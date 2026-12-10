import { TypingEngine } from "./engine.js";
import { generateWords, generateDrill, CATEGORIES } from "./words.js";
import { pickQuote } from "./quotes.js";
import { analyze } from "./coach.js";
import {
  getSettings,
  saveSettings,
  getResults,
  addResult,
  setResults,
  clearResults,
} from "./storage.js";
import {
  fetchCloudResults,
  insertResults,
  deleteCloudResults,
  mergeResults,
  missingResults,
  isMissingTable,
} from "./sync.js";
import { applyTheme, nextTheme, formatSeconds } from "./ui.js";
import { buildStatsView, drawWpmChart } from "./stats.js";
import { initSettingsUI } from "./settings.js";

/* ---------------- DOM ---------------- */
const testSection = document.getElementById("testSection");
const testAreaEl = document.getElementById("testArea");
const mobileInput = document.getElementById("mobileInput");
const resultsSection = document.getElementById("results");
const wordsViewport = document.getElementById("wordsViewport");
const wordsEl = document.getElementById("words");
const startHint = document.getElementById("startHint");
const drillBadge = document.getElementById("drillBadge");
const modeSwitch = document.getElementById("modeSwitch");
const durationGroup = document.getElementById("durationGroup");
const categoryBar = document.getElementById("categoryBar");
const quoteMeta = document.getElementById("quoteMeta");
const liveStatsEl = document.getElementById("liveStats");
const timerEl = document.getElementById("liveTimer");
const wpmEl = document.getElementById("liveWpm");
const accEl = document.getElementById("liveAcc");
const tipsEl = document.getElementById("tips");
const drillBtn = document.getElementById("drillBtn");
const resultsTitle = resultsSection.querySelector(".results__title");
const settingsDialog = document.getElementById("settingsDialog");
const statsDialog = document.getElementById("statsDialog");
const statsSummary = document.getElementById("statsSummary");
const syncNoteEl = document.getElementById("syncNote");
const wpmChart = document.getElementById("wpmChart");
const chartEmpty = document.getElementById("chartEmpty");
const historyList = document.getElementById("historyList");

/* ---------------- state ---------------- */
let settings = getSettings();
let state = null;
let wordEls = [];
let currentWords = [];
let prevIndex = 0;
let scrollOffset = 0;
let lastResult = null;
let isDrill = false;
let activeMode = settings.mode === "quote" ? "quote" : "words";
let isTimed = activeMode === "words";
let lastQuoteText = "";
let appStarted = false;
let currentUser = null;
let cloudSynced = false;

/* ---------------- audio ---------------- */
let audioCtx = null;

function beep(freq, duration, type = "sine", volume = 0.03) {
  if (!settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // ignore audio failures
  }
}

/* ---------------- engine ---------------- */
const engine = new TypingEngine({
  onChange: handleChange,
  onTick: handleTick,
  onFinish: handleFinish,
});

function handleChange(snapshot) {
  state = snapshot;

  if (prevIndex !== snapshot.wordIndex) {
    paintWord(prevIndex);
    paintWord(snapshot.wordIndex);
    prevIndex = snapshot.wordIndex;
  } else {
    paintWord(snapshot.wordIndex);
  }

  updateLive(snapshot);
  if (snapshot.started && !startHint.hidden) startHint.hidden = true;
}

function handleTick(stats) {
  updateLive(stats);
}

function updateLive(s) {
  timerEl.textContent = isTimed
    ? formatSeconds(settings.duration - s.elapsed)
    : formatSeconds(s.elapsed);
  wpmEl.textContent = String(Math.round(s.netWpm));
  accEl.textContent = `${Math.round(s.accuracy)}%`;
}

/* ---------------- rendering ---------------- */
function buildWords() {
  wordsEl.textContent = "";
  wordsEl.style.transform = "translateY(0)";
  scrollOffset = 0;

  wordEls = currentWords.map((word) => {
    const el = document.createElement("span");
    el.className = "word";
    for (const ch of word) {
      const span = document.createElement("span");
      span.className = "char char--pending";
      span.textContent = ch;
      el.appendChild(span);
    }
    wordsEl.appendChild(el);
    return el;
  });

  state = engine.snapshot();
  computeViewportHeight();
  paintWord(0);
}

function paintWord(index) {
  const el = wordEls[index];
  if (!el || !state) return;

  const target = currentWords[index] ?? "";
  let typed = "";
  if (index < state.wordIndex) typed = state.typedWords[index] ?? "";
  else if (index === state.wordIndex) typed = state.currentInput;

  const isCurrent = index === state.wordIndex && !state.finished;
  const maxLen = Math.max(target.length, typed.length);
  const caretIndex = isCurrent ? typed.length : -1;

  const frag = document.createDocumentFragment();

  for (let j = 0; j < maxLen; j++) {
    if (j === caretIndex) frag.appendChild(makeCaret());

    const span = document.createElement("span");
    if (j >= target.length) {
      span.className = "char char--extra";
      span.textContent = typed[j] ?? "";
    } else {
      span.textContent = target[j];
      let cls = "char ";
      if (j >= typed.length) cls += "char--pending";
      else if (typed[j] === target[j]) cls += "char--correct";
      else cls += "char--incorrect";
      span.className = cls;
    }
    frag.appendChild(span);
  }

  if (caretIndex >= maxLen) frag.appendChild(makeCaret());
  el.replaceChildren(frag);

  if (isCurrent) ensureVisible(index);
}

function makeCaret() {
  const caret = document.createElement("span");
  caret.className = "caret";
  caret.setAttribute("aria-hidden", "true");
  return caret;
}

function computeViewportHeight() {
  const lineHeight = parseFloat(getComputedStyle(wordsEl).lineHeight) || 38;
  wordsViewport.style.height = `${lineHeight * 3}px`;
}

function ensureVisible(index) {
  const el = wordEls[index];
  if (!el) return;
  const lineHeight = parseFloat(getComputedStyle(wordsEl).lineHeight) || 38;
  const viewHeight = wordsViewport.clientHeight || lineHeight * 3;
  const top = el.offsetTop;

  if (top - scrollOffset + lineHeight > viewHeight) {
    scrollOffset = top + lineHeight - viewHeight;
    wordsEl.style.transform = `translateY(${-scrollOffset}px)`;
  }
}

/* ---------------- test lifecycle ---------------- */
function startTest({ drill = false, weak = [] } = {}) {
  isDrill = drill;
  activeMode = drill ? "words" : settings.mode === "quote" ? "quote" : "words";
  isTimed = activeMode === "words";

  drillBadge.hidden = !drill;
  resultsSection.hidden = true;
  testSection.hidden = false;
  startHint.hidden = false;

  if (activeMode === "quote") {
    const quote = pickQuote(settings.category, lastQuoteText);
    lastQuoteText = quote.text;

    currentWords = quote.text.split(/\s+/).filter(Boolean);
    quoteMeta.hidden = false;
    quoteMeta.textContent = `— ${quote.author}`;

    engine.reset(currentWords, settings.duration, {
      timed: false,
      finishOnComplete: true,
    });
  } else {
    quoteMeta.hidden = true;

    const count = Math.max(40, Math.ceil(settings.duration * 4) + 20);
    currentWords = drill
      ? generateDrill(weak, count, settings.category)
      : generateWords(count, {
          punctuation: settings.punctuation,
          numbers: settings.numbers,
          category: settings.category,
        });

    engine.reset(currentWords, settings.duration, {
      timed: true,
      finishOnComplete: false,
    });
  }

  updateModeUI();
  prevIndex = 0;
  buildWords();
  updateLive(engine.snapshot());

  if (!document.querySelector("dialog[open]")) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // On touch devices, (re)open the soft keyboard for the new test. Called
  // from tap/click handlers this counts as a user gesture on mobile.
  if (isTouchDevice && !document.querySelector("dialog[open]")) focusMobileInput();
}

function handleFinish(result) {
  lastResult = result;

  const record = {
    timestamp: result.timestamp,
    mode: result.mode,
    duration: result.duration,
    wpm: result.wpm,
    rawWpm: result.rawWpm,
    accuracy: result.accuracy,
    consistency: result.consistency,
    chars: result.chars,
  };
  addResult(record);

  // Signed in? Mirror the result to the cloud (fire-and-forget; local
  // storage above already guarantees the stats view works offline).
  if (currentUser) {
    insertResults(currentUser.id, [record]).then(({ error }) => {
      if (error) warnCloud("could not save result to the cloud", error);
    });
  }

  renderResults(result);
  blurMobileInput();
  testSection.hidden = true;
  resultsSection.hidden = false;
  beep(660, 0.14, "sine", 0.04);
}

function renderResults(r) {
  document.getElementById("rWpm").textContent = String(r.wpm);
  document.getElementById("rAcc").textContent = `${r.accuracy}%`;
  document.getElementById("rRaw").textContent = String(r.rawWpm);
  document.getElementById("rCons").textContent = `${r.consistency}%`;
  document.getElementById("rTime").textContent = `${r.duration}s`;
  document.getElementById("rCharsDetail").textContent =
    `${r.chars.correct} correct · ${r.chars.incorrect} incorrect · ` +
    `${r.chars.extra} extra · ${r.chars.missed} missed · ${r.keystrokes} keystrokes`;

  resultsTitle.textContent =
    r.wpm >= 80 ? "Blazing fast" :
    r.wpm >= 60 ? "Great run" :
    r.wpm >= 40 ? "Solid work" : "Keep going";

  const { tips, weakChars } = analyze(r);
  r.weakChars = weakChars;

  tipsEl.textContent = "";
  for (const tip of tips) {
    const li = document.createElement("li");
    li.className = "tip";

    const icon = document.createElement("span");
    icon.className = "tip__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = tip.icon;

    const body = document.createElement("div");
    const title = document.createElement("p");
    title.className = "tip__title";
    title.textContent = tip.title;
    const text = document.createElement("p");
    text.className = "tip__text";
    text.textContent = tip.text;
    body.append(title, text);

    li.append(icon, body);
    tipsEl.appendChild(li);
  }

  drillBtn.hidden = weakChars.length === 0;
}

/* ---------------- settings ---------------- */
function setSettings(patch, { restart = false } = {}) {
  settings = { ...settings, ...patch };
  saveSettings(settings);

  if (patch.theme) applyTheme(settings.theme);
  updateModeButtons();
  liveStatsEl.hidden = !settings.liveStats;

  if (restart) startTest();
}

function updateModeButtons() {
  for (const btn of document.querySelectorAll("[data-duration]")) {
    const active = Number(btn.dataset.duration) === settings.duration;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  }
}

function updateModeUI() {
  for (const btn of modeSwitch.querySelectorAll("[data-mode]")) {
    const active = btn.dataset.mode === activeMode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  }
  durationGroup.hidden = activeMode === "quote";
  for (const chip of categoryBar.querySelectorAll("[data-category]")) {
    const active = chip.dataset.category === settings.category;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", String(active));
  }
}

function buildCategoryBar() {
  categoryBar.textContent = "";
  for (const cat of CATEGORIES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "category";
    btn.dataset.category = cat.id;
    btn.textContent = cat.label;
    btn.addEventListener("click", () => {
      setSettings({ category: cat.id }, { restart: true });
    });
    categoryBar.appendChild(btn);
  }
}

const settingsUI = initSettingsUI({
  getSettings: () => settings,
  setSettings,
});

/* ---------------- cloud sync ---------------- */
// Best-effort: any failure (table not created yet, offline) leaves the
// localStorage copy untouched and usable.

function warnCloud(action, error) {
  if (isMissingTable(error)) {
    console.warn(
      `TypeFlow: cloud sync skipped (${action}) — run supabase/results.sql in the Supabase SQL editor to enable it.`,
      error.message
    );
  } else {
    console.warn(`TypeFlow: cloud sync failed (${action}).`, error?.message || error);
  }
}

/** Pull cloud history, push anything local that's missing, merge both ways. */
async function syncWithCloud() {
  if (!currentUser) return;

  try {
    const { rows, error } = await fetchCloudResults(currentUser.id);
    if (error) {
      warnCloud("fetch results", error);
      return;
    }

    const local = getResults();
    const missing = missingResults(local, rows);
    if (missing.length) {
      const { error: insertError } = await insertResults(currentUser.id, missing);
      if (insertError) warnCloud("upload local results", insertError);
    }

    setResults(mergeResults(local, rows));
    cloudSynced = true;
  } catch (error) {
    warnCloud("sync results", error);
  }
}

/* ---------------- stats ---------------- */
function renderStats(results) {
  buildStatsView(results, {
    summary: statsSummary,
    canvas: wpmChart,
    empty: chartEmpty,
    list: historyList,
  });
}

function setSyncNote(kind, message) {
  if (!syncNoteEl) return;
  syncNoteEl.hidden = !message;
  syncNoteEl.dataset.kind = message ? kind : "";
  syncNoteEl.textContent = message || "";
}

function openStats() {
  const local = getResults();
  renderStats(local);
  if (!statsDialog.open) statsDialog.showModal();
  requestAnimationFrame(() => {
    if (local.length) drawWpmChart(wpmChart, local);
  });

  // Signed in: refresh from the cloud in the background and re-render.
  if (!currentUser) {
    setSyncNote("", "");
    return;
  }
  setSyncNote("info", "Syncing with the cloud…");
  fetchCloudResults(currentUser.id)
    .then(({ rows, error }) => {
      if (error || !rows) {
        if (error) warnCloud("fetch results", error);
        setSyncNote(
          "error",
          "Cloud sync unavailable — showing this device's results only. " +
            "In Supabase, re-run supabase/results.sql in the SQL Editor (it grants access), then reopen Stats."
        );
        return;
      }
      const merged = mergeResults(getResults(), rows);
      setResults(merged);
      renderStats(merged);
      setSyncNote("ok", "Synced with your account — results follow you across devices.");
      requestAnimationFrame(() => {
        if (merged.length) drawWpmChart(wpmChart, merged);
      });
    })
    .catch((error) => {
      warnCloud("fetch results", error);
      setSyncNote("error", "Cloud sync unavailable — showing this device's results only.");
    });
}

/* ---------------- events ---------------- */
/* ---------------- touch / soft-keyboard input ---------------- */
// Phones' virtual keyboards don't reliably fire `keydown`, so on touch
// devices the test area focuses a hidden input and we translate
// `beforeinput` (insertText / deleteContentBackward) — with an `input`
// diff as fallback — into the same engine calls hardware keys use.
// Desktop is untouched: the bridge only arms on coarse-pointer devices.

const isTouchDevice =
  window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;

let lastBeforeInputAt = 0;

function canType() {
  return (
    appStarted &&
    resultsSection.hidden &&
    !document.querySelector("dialog[open]")
  );
}

function feedChar(ch) {
  if (ch === " ") {
    engine.handleSpace();
  } else if (ch.length === 1) {
    if (engine.handleChar(ch)) beep(180, 0.05, "square", 0.02);
  }
}

function feedText(text) {
  for (const ch of text) feedChar(ch);
}

function focusMobileInput() {
  if (!isTouchDevice) return;
  mobileInput.value = "";
  try {
    mobileInput.focus({ preventScroll: true });
  } catch {
    mobileInput.focus();
  }
}

function blurMobileInput() {
  if (isTouchDevice && document.activeElement === mobileInput) mobileInput.blur();
}

function setupMobileInput() {
  if (!isTouchDevice) return;

  testAreaEl.addEventListener("pointerdown", () => {
    if (canType()) focusMobileInput();
  });
  // Fallbacks for engines/webviews where tap doesn't surface pointerdown.
  testAreaEl.addEventListener("click", () => {
    if (canType()) focusMobileInput();
  });
  testAreaEl.addEventListener("touchend", () => {
    if (canType()) focusMobileInput();
  }, { passive: true });

  mobileInput.addEventListener("beforeinput", (event) => {
    lastBeforeInputAt = Date.now();
    if (!canType()) return;

    const type = event.inputType;
    if (
      type === "insertText" ||
      type === "insertCompositionText" ||
      type === "insertFromPaste" ||
      type === "insertReplacementText"
    ) {
      if (event.data) {
        event.preventDefault();
        feedText(event.data);
      }
    } else if (type === "deleteContentBackward" || type === "deleteContentForward") {
      event.preventDefault();
      engine.backspace();
    }
  });

  // Keyboards that skip beforeinput still fire `input`; the field is kept
  // empty, so whatever value appears is exactly the typed text.
  mobileInput.addEventListener("input", () => {
    const value = mobileInput.value;
    mobileInput.value = "";
    if (Date.now() - lastBeforeInputAt < 80 || !value) return;
    if (canType()) feedText(value);
  });

  // Hardware keyboards paired with a phone/tablet: the global keydown
  // handler ignores INPUT targets (beforeinput covers them), but keep
  // Escape-to-restart working while the hidden field has focus.
  mobileInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      startTest();
    }
  });
}

function onKeyDown(event) {
  if (!appStarted) return;
  if (document.querySelector("dialog[open]")) return;
  const tag = event.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  if (event.key === "Escape") {
    event.preventDefault();
    startTest();
    return;
  }

  const canRestartWithTab =
    event.key === "Tab" &&
    !event.shiftKey &&
    (document.activeElement === document.body || testSection.contains(document.activeElement));

  if (canRestartWithTab) {
    event.preventDefault();
    startTest();
    return;
  }

  if (!resultsSection.hidden) return;

  if (event.key === "Backspace") {
    event.preventDefault();
    engine.backspace();
    return;
  }

  if (event.key === " ") {
    event.preventDefault();
    engine.handleSpace();
    return;
  }

  if (event.key.length === 1) {
    event.preventDefault();
    const isError = engine.handleChar(event.key);
    if (isError) beep(180, 0.05, "square", 0.02);
  }
}

document.getElementById("settingsBtn").addEventListener("click", () => {
  blurMobileInput();
  settingsUI.open();
});
document.getElementById("statsBtn").addEventListener("click", () => {
  blurMobileInput();
  openStats();
});
document.getElementById("themeBtn").addEventListener("click", () => {
  setSettings({ theme: nextTheme(settings.theme) });
});
document.getElementById("restartBtn").addEventListener("click", () => startTest());
document.getElementById("againBtn").addEventListener("click", () => startTest());

drillBtn.addEventListener("click", () => {
  if (!lastResult || !lastResult.weakChars?.length) return;
  startTest({ drill: true, weak: lastResult.weakChars });
});

for (const btn of modeSwitch.querySelectorAll("[data-mode]")) {
  btn.addEventListener("click", () => {
    setSettings({ mode: btn.dataset.mode }, { restart: true });
  });
}

for (const btn of document.querySelectorAll("[data-duration]")) {
  btn.addEventListener("click", () => {
    setSettings({ duration: Number(btn.dataset.duration) }, { restart: true });
  });
}

document.getElementById("clearStats").addEventListener("click", async () => {
  if (!confirm("Delete all saved results? This can't be undone.")) return;
  clearResults();
  if (currentUser) {
    const { error } = await deleteCloudResults(currentUser.id).catch((e) => ({ error: e }));
    if (error) warnCloud("delete cloud results", error);
  }
  openStats();
});

for (const btn of document.querySelectorAll("[data-close]")) {
  btn.addEventListener("click", () => btn.closest("dialog")?.close());
}

for (const dialog of [settingsDialog, statsDialog]) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

window.addEventListener("keydown", onKeyDown);

window.addEventListener("resize", () => {
  computeViewportHeight();
  scrollOffset = 0;
  wordsEl.style.transform = "translateY(0)";
  if (state && state.wordIndex < wordEls.length) ensureVisible(state.wordIndex);
});

/* ---------------- init ---------------- */
// Called by main.js once a session exists (or preview mode is chosen).
// `user` is null in preview mode; when signed in, results sync to Supabase.
export function startApp(user = null) {
  if (appStarted) return;
  appStarted = true;
  currentUser = user;

  applyTheme(settings.theme);
  updateModeButtons();
  buildCategoryBar();
  setupMobileInput();
  liveStatsEl.hidden = !settings.liveStats;
  startTest();

  if (currentUser && !cloudSynced) {
    cloudSynced = true;
    syncWithCloud();
  }
}

