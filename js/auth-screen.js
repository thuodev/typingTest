// Owns the sign-in screen: mode tabs, validation, submit flows, and setup
// instructions when credentials are missing. main.js decides when to show it.

import {
  friendlyAuthError,
  signInWithPassword,
  signUpWithPassword,
  signInWithGoogle,
  sendPasswordReset,
} from "./auth.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const COPY = {
  signin: {
    title: "Welcome back",
    sub: "Sign in to keep your practice, stats, and progress together.",
    submit: "Sign in",
  },
  signup: {
    title: "Create your account",
    sub: "Save your results and pick up right where you left off.",
    submit: "Create account",
  },
};

export function initAuthScreen({ configured, onAuthenticated, onPreview }) {
  const screen = document.getElementById("authScreen");
  const form = document.getElementById("authForm");
  const tabsEl = document.getElementById("authTabs");
  const noticeEl = document.getElementById("authNotice");
  const titleEl = document.getElementById("authTitle");
  const subEl = document.getElementById("authSub");
  const emailInput = document.getElementById("authEmail");
  const passwordInput = document.getElementById("authPassword");
  const confirmInput = document.getElementById("authConfirm");
  const confirmField = document.getElementById("confirmField");
  const toggleBtn = document.getElementById("togglePassword");
  const submitBtn = document.getElementById("authSubmit");
  const forgotBtn = document.getElementById("forgotBtn");
  const googleBtn = document.getElementById("googleBtn");
  const dividerEl = document.getElementById("authDivider");
  const fineEl = document.getElementById("authFine");
  const setupEl = document.getElementById("authSetup");
  const previewBtn = document.getElementById("previewBtn");
  const tabs = [...document.querySelectorAll("[data-auth-tab]")];

  let mode = "signin";
  let busy = false;

  function setNotice(kind, message) {
    noticeEl.hidden = !message;
    noticeEl.dataset.kind = message ? kind : "";
    noticeEl.textContent = message || "";
  }

  function setBusy(next, label) {
    busy = next;
    submitBtn.disabled = next;
    googleBtn.disabled = next;
    forgotBtn.disabled = next;
    submitBtn.textContent = next ? label || "Please wait…" : COPY[mode].submit;
  }

  function setMode(next) {
    mode = next === "signup" ? "signup" : "signin";

    for (const tab of tabs) {
      const active = tab.dataset.authTab === mode;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    }

    titleEl.textContent = COPY[mode].title;
    subEl.textContent = COPY[mode].sub;
    submitBtn.textContent = COPY[mode].submit;

    confirmField.hidden = mode !== "signup";
    forgotBtn.hidden = mode !== "signin";
    passwordInput.autocomplete = mode === "signup" ? "new-password" : "current-password";
    passwordInput.placeholder = mode === "signup" ? "At least 6 characters" : "Your password";

    for (const input of [emailInput, passwordInput, confirmInput]) {
      input.setAttribute("aria-invalid", "false");
    }
  }

  function invalid(input, message) {
    input.setAttribute("aria-invalid", "true");
    setNotice("error", message);
    input.focus({ preventScroll: true });
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (busy) return;

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!EMAIL_RE.test(email)) return invalid(emailInput, "Enter a valid email address.");
    if (!password) return invalid(passwordInput, "Enter your password.");
    if (mode === "signup" && password.length < 6) {
      return invalid(passwordInput, "Use at least 6 characters for your password.");
    }
    if (mode === "signup" && password !== confirmInput.value) {
      return invalid(confirmInput, "Those passwords don't match.");
    }

    setNotice("", "");
    setBusy(true, mode === "signup" ? "Creating account…" : "Signing in…");

    try {
      if (mode === "signup") {
        const { data, error } = await signUpWithPassword(email, password);
        if (error) throw error;

        if (data?.session?.user) {
          onAuthenticated(data.session.user);
          return;
        }

        passwordInput.value = "";
        confirmInput.value = "";
        setMode("signin");
        emailInput.value = email;
        setNotice("ok", `Almost there — check ${email} for a confirmation link, then sign in.`);
      } else {
        const { data, error } = await signInWithPassword(email, password);
        if (error) throw error;

        const user = data?.session?.user || data?.user;
        if (!user) throw new Error("Signed in but no user was returned.");

        onAuthenticated(user);
        return;
      }
    } catch (error) {
      setNotice("error", friendlyAuthError(error));
    } finally {
      setBusy(false);
    }
  }

  async function onForgot() {
    if (busy) return;

    const email = emailInput.value.trim();
    if (!EMAIL_RE.test(email)) {
      return invalid(emailInput, "Enter your email first, then tap “Forgot password?”.");
    }

    setNotice("", "");
    setBusy(true, "Sending…");

    try {
      const { error } = await sendPasswordReset(email);
      if (error) throw error;
      setNotice("ok", `If ${email} has an account, a reset link is on its way.`);
    } catch (error) {
      setNotice("error", friendlyAuthError(error));
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    if (busy) return;

    setNotice("", "");
    setBusy(true, "Opening Google…");

    // If the redirect never leaves the page, don't strand the form in busy.
    window.setTimeout(() => {
      if (busy) setBusy(false);
    }, 8000);

    try {
      const { error } = await signInWithGoogle();
      if (error) throw error;
    } catch (error) {
      setNotice("error", friendlyAuthError(error));
      setBusy(false);
    }
  }

  function show({ notice, kind = "info" } = {}) {
    screen.hidden = false;

    if (!configured) {
      tabsEl.hidden = true;
      form.hidden = true;
      dividerEl.hidden = true;
      googleBtn.hidden = true;
      fineEl.hidden = true;
      setupEl.hidden = false;
      titleEl.textContent = "Connect your account";
      subEl.textContent =
        "TypeFlow uses Supabase for email/password and Google sign-in.";
      setNotice("", "");
      return;
    }

    setMode(mode);
    if (notice) setNotice(kind, notice);

    if (!busy) {
      const desktop = window.matchMedia("(min-width: 720px)").matches;
      requestAnimationFrame(() => {
        (desktop ? emailInput : submitBtn).focus({ preventScroll: true });
      });
    }
  }

  function hide() {
    screen.hidden = true;
    passwordInput.value = "";
    confirmInput.value = "";
    passwordInput.type = "password";
    toggleBtn.textContent = "Show";
    toggleBtn.setAttribute("aria-pressed", "false");
    toggleBtn.setAttribute("aria-label", "Show password");
    setNotice("", "");
    setBusy(false);
  }

  form.addEventListener("submit", onSubmit);
  forgotBtn.addEventListener("click", onForgot);
  googleBtn.addEventListener("click", onGoogle);
  previewBtn.addEventListener("click", () => onPreview?.());

  for (const tab of tabs) {
    tab.addEventListener("click", () => setMode(tab.dataset.authTab));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const next = mode === "signin" ? "signup" : "signin";
      setMode(next);
      tabs.find((t) => t.dataset.authTab === next)?.focus();
    });
  }

  toggleBtn.addEventListener("click", () => {
    const reveal = passwordInput.type === "password";
    passwordInput.type = reveal ? "text" : "password";
    confirmInput.type = reveal ? "text" : "password";
    toggleBtn.textContent = reveal ? "Hide" : "Show";
    toggleBtn.setAttribute("aria-pressed", String(reveal));
    toggleBtn.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
    passwordInput.focus({ preventScroll: true });
  });

  return { show, hide, setMode };
}
