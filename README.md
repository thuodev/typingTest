# TypeFlow — Typing Test

A fast, dependency-free typing test with live WPM/accuracy, themeable UI, a
personal coach that turns your mistakes into practice advice, progress tracking
stored in your browser, and optional accounts (email/password or Google) backed
by Supabase.

## Run it

ES modules are loaded over HTTP, so open the site through a local server rather
than double-clicking the file:

```bash
# from the project root
python3 -m http.server 8000
# then visit http://localhost:8000
```

Any static host works too (GitHub Pages, Netlify, Vercel). There is no build
step and nothing to install; the Supabase SDK is fetched from a CDN at runtime
only when sign-in is configured.

### Enable accounts

The app ships with auth turned off so it runs out of the box. Until you add
credentials, the sign-in screen offers **Preview the test without an account**.

To turn on real sign-in:

1. Create a free project at [supabase.com](https://supabase.com).
2. In **Project Settings → API**, copy the **Project URL** and the **anon
   public / publishable** key into `js/config.js`. This site has no build
   step, so a browser cannot read `.env` or `process.env` — the values must
   live directly in `js/config.js`. That is safe: the anon/publishable key is
   designed to be public (it is not a secret), but never put the
   `service_role` key there.
3. Under **Authentication → Providers**, make sure **Email** is enabled
   (it is by default) and set up **Google**:
   - In Google Cloud Console create an OAuth **Web application** client.
   - Authorized JavaScript origin: `http://localhost:8000` (and your
     production origin).
   - Authorized redirect URI:
     `https://<your-project-ref>.supabase.co/auth/v1/callback`.
   - Paste the Google client ID and secret into the Supabase Google provider.
4. Under **Authentication → URL Configuration**, set the Site URL and add
   `http://localhost:8000` (and your production URL) to the redirect allow
   list.
5. (Optional, enables cross-device stats) In the Supabase **SQL Editor**,
   run `supabase/results.sql` once. It creates a per-user `results` table
   with Row Level Security so each account only sees its own rows. Until
   you run it, the app simply keeps stats in `localStorage`.
6. Reload the page. Email/password, email confirmation, password reset, and
   **Continue with Google** all work from there.

The anon key is designed to be public: it only grants what your Row Level
Security policies allow. Never put the `service_role` key in client code.

## How to use

- **Sign in** with email and password, create an account, or continue with
  Google. **Sign out** lives in the account menu in the top-right corner.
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
index.html            markup for the sign-in screen, test, results, and dialogs
css/styles.css        theme tokens, layout, components, animations
js/main.js            entry point: resolves the session, gates the app
js/config.js          Supabase project URL + anon key (blank by default)
js/auth.js            Supabase client loading, sign-in/up/out, error messages
js/auth-screen.js     sign-in/up UI, validation, Google + reset flows
js/sync.js            Supabase results sync (merge/push/pull, fails soft)
supabase/results.sql  results table + RLS policies (run once in SQL Editor)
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

`app.js` exports `startApp()` instead of booting itself, so nothing related to
the typing test initialises until `main.js` has a session.

## How the numbers are calculated

- **Net WPM** = (correct characters ÷ 5) ÷ minutes. Spaces count when a word is
  completed exactly.
- **Raw WPM** = (all keystrokes ÷ 5) ÷ minutes.
- **Accuracy** = correct first-attempt keystrokes ÷ total keystrokes.
- **Consistency** = 100 − (standard deviation ÷ mean) of per-second WPM,
  clamped to 0–100.

## Notes & limitations

- Authentication is handled entirely by Supabase Auth (PKCE flow for OAuth).
  The page never sees or stores your password; Supabase holds the session.
  PKCE needs a secure context, so use `http://localhost` or HTTPS (not a plain
  HTTP LAN address).
- Results live in `localStorage` under the `tt.v1.*` namespace (capped at the
  last 200) and, when signed in and `supabase/results.sql` has been run,
  also in Supabase — pushed on finish and merged on sign-in / when opening
  Stats, deduped by timestamp. Settings are still per-browser. If the table
  doesn't exist yet, sync fails soft and local stats keep working.
- If `js/config.js` is left blank, the sign-in screen shows setup instructions
  plus a local preview button; no network auth calls are made.
- Touch devices: tapping the test area opens the soft keyboard via a hidden
  input bridge (`beforeinput`/`input` events feed the same engine as hardware
  keys). Very old mobile browsers without `beforeinput` support may miss
  soft-keyboard Backspace; a physical keyboard always works.
- Backspace only edits the current word; you can't return to a completed word.
