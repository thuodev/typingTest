# TypeFlow — Typing Test

A fast, dependency-free typing test with live WPM/accuracy, themeable UI, a
personal coach that turns your mistakes into practice advice, and progress
tracking stored in your browser.

## Run it

ES modules are loaded over HTTP, so open the site through a local server rather
than double-clicking the file:

```bash
# from the project root
python3 -m http.server 8000
# then visit http://localhost:8000
```

Any static host works too (GitHub Pages, Netlify, Vercel). There is no build
step and no dependencies.

## How to use

- **Start typing** on the page — the test begins on your first keystroke.
- `Space` moves to the next word, `Backspace` fixes the current word, `Esc`
  starts a fresh test.
- Choose **Words** (timed) or **Quote** mode. In Quote mode a passage is shown
  with its author and the test ends when you finish the final word.
- Pick a **category** — General, Computer Science, Medicine, Physics, Astronomy,
  Biology, Chemistry, or Mathematics — to use themed words (and themed quotes).
- Pick a duration (15 / 30 / 60 / 120s) for Words mode.
- After a test, read the **Coach** tips and tap **Practice weak keys** to run a
  drill built around the characters you miss most.
- **Stats** shows your personal best, averages, a WPM trend chart, and recent
  tests. **Settings** controls duration, theme, punctuation, numbers, sound, and
  live stats.

## Project layout

```
index.html            markup for the test, results, and dialogs
css/styles.css        theme tokens, layout, components, animations
js/app.js             wiring: events, DOM rendering, lifecycle
js/engine.js          typing state machine, timer, WPM/accuracy math
js/words.js           word banks by category, generators, focused drills
js/quotes.js          category-tagged quote library
js/coach.js           post-test analysis → ranked tips
js/stats.js           stats summary, WPM chart, recent list
js/settings.js        settings dialog controls
js/storage.js         versioned localStorage helpers
js/ui.js              theme + formatting helpers
```

## How the numbers are calculated

- **Net WPM** = (correct characters ÷ 5) ÷ minutes. Spaces count when a word is
  completed exactly.
- **Raw WPM** = (all keystrokes ÷ 5) ÷ minutes.
- **Accuracy** = correct first-attempt keystrokes ÷ total keystrokes.
- **Consistency** = 100 − (standard deviation ÷ mean) of per-second WPM,
  clamped to 0–100.

## Notes & limitations

- Results and settings live in `localStorage` under the `tt.v1.*` namespace and
  are capped at the last 200 results.
- Physical keyboards are the primary target. Mobile soft-keyboard input is
  best-effort and may not capture every key on all devices.
- Backspace only edits the current word; you can't return to a completed word.
