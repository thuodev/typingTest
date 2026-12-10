// Entry point. Resolves the session first, then shows either the sign-in
// screen or the app. The typing test only initialises after a session exists.

import {
  authConfigured,
  watchAuth,
  signOutUser,
  friendlyAuthError,
  displayName,
  initials,
} from "./auth.js";
import { initAuthScreen } from "./auth-screen.js";
import { startApp } from "./app.js";
import { getSettings } from "./storage.js";
import { applyTheme } from "./ui.js";

// Paint the saved theme before anything else so the login screen matches.
applyTheme(getSettings().theme);

const bootEl = document.getElementById("boot");
const shellEl = document.getElementById("appShell");
const chipEl = document.getElementById("userChip");
const chipBtn = document.getElementById("userBtn");
const chipMenu = document.getElementById("userMenu");
const chipAvatar = document.getElementById("userAvatar");
const chipName = document.getElementById("userName");
const chipMenuMail = document.getElementById("userMenuMail");
const signOutBtn = document.getElementById("signOutBtn");

let appStarted = false;

const authUI = initAuthScreen({
  configured: authConfigured(),
  onAuthenticated: (user) => enterApp(user),
  onPreview: () => enterApp(null),
});

/* ---------------- app shell ---------------- */

function enterApp(user) {
  bootEl.hidden = true;
  authUI.hide();
  shellEl.hidden = false;

  if (user) showChip(user);
  else hideChip();

  if (appStarted) return;
  appStarted = true;

  try {
    startApp(user);
  } catch (error) {
    console.error("TypeFlow failed to start:", error);
  }
}

/* ---------------- header account chip ---------------- */

function showChip(user) {
  chipEl.hidden = false;
  chipAvatar.textContent = initials(user);
  chipName.textContent = displayName(user);

  const address = user.email || displayName(user);
  chipMenuMail.textContent = address;
  chipMenuMail.title = address;
  chipBtn.title = address;
  chipBtn.setAttribute("aria-label", `Account menu for ${address}`);
}

function hideChip() {
  chipEl.hidden = true;
  closeMenu();
}

function closeMenu() {
  chipMenu.hidden = true;
  chipBtn.setAttribute("aria-expanded", "false");
}

chipBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const open = chipMenu.hidden;

  chipMenu.hidden = !open;
  chipBtn.setAttribute("aria-expanded", String(open));

  if (open) signOutBtn.focus({ preventScroll: true });
});

document.addEventListener("click", (event) => {
  if (!chipMenu.hidden && !chipEl.contains(event.target)) closeMenu();
});

// Capture so Escape closes the menu instead of restarting the typing test.
window.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape" || chipMenu.hidden) return;
    event.stopPropagation();
    closeMenu();
    chipBtn.focus({ preventScroll: true });
  },
  true
);

signOutBtn.addEventListener("click", async () => {
  closeMenu();
  signOutBtn.disabled = true;
  signOutBtn.textContent = "Signing out…";

  try {
    const { error } = await signOutUser();
    if (error) await signOutUser("local");
  } catch {
    // Fall through to the reload; a stale session will simply be reused.
  }

  location.replace(location.pathname);
});

/* ---------------- auth bootstrap ---------------- */

/** OAuth providers send failures back as query/hash params. */
function readRedirectError() {
  const search = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const code = search.get("error") || hash.get("error");
  const description = search.get("error_description") || hash.get("error_description");

  if (!code && !description) return "";

  // Drop the params so a refresh doesn't repeat the message.
  window.history.replaceState(null, "", window.location.pathname);

  if (code === "access_denied") return "Google sign-in was cancelled.";
  return description || "Sign-in didn't complete. Try again.";
}

async function boot() {
  if (!authConfigured()) {
    bootEl.hidden = true;
    authUI.show();
    return;
  }

  const redirectError = readRedirectError();
  if (redirectError) {
    bootEl.hidden = true;
    authUI.show({ notice: redirectError, kind: "error" });
  }

  let settled = false;

  const timeout = window.setTimeout(() => {
    if (settled) return;
    settled = true;
    bootEl.hidden = true;
    authUI.show({
      notice: "Still waiting for the sign-in service. Check your connection, then try signing in.",
    });
  }, 12000);

  watchAuth(
    (event, session) => {
      if (event === "INITIAL_SESSION") {
        settled = true;
        window.clearTimeout(timeout);
        bootEl.hidden = true;

        if (session?.user) enterApp(session.user);
        else authUI.show();
        return;
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        if (session?.user) enterApp(session.user);
        return;
      }

      if (event === "SIGNED_OUT") {
        if (!shellEl.hidden) location.replace(location.pathname);
        return;
      }

      if (event === "USER_UPDATED" && session?.user) showChip(session.user);
    },
    (error) => {
      settled = true;
      window.clearTimeout(timeout);
      bootEl.hidden = true;
      authUI.show({ notice: friendlyAuthError(error) });
    }
  );
}

boot();
