// Thin wrapper around supabase-js: loads the SDK on demand and exposes the
// handful of auth calls the UI needs. Keeping it separate from the DOM means
// the auth flow can be reasoned about (and mocked) on its own.

import { SUPABASE_URL, SUPABASE_ANON_KEY, authConfigured } from "./config.js";

// esm.sh is the primary host; jsDelivr is a fallback if the first is blocked.
const SDK_SOURCES = [
  "https://esm.sh/@supabase/supabase-js@2",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm",
];

let clientPromise = null;

export { authConfigured };

/** Where Supabase should send users back after OAuth / email links. */
export function redirectUrl() {
  return `${window.location.origin}${window.location.pathname}`;
}

/** Lazily create (and cache) the Supabase client. */
export function getClient() {
  if (!authConfigured()) {
    return Promise.reject(new Error("Supabase is not configured."));
  }

  if (!clientPromise) {
    clientPromise = (async () => {
      let lastError = null;

      for (const source of SDK_SOURCES) {
        try {
          const mod = await import(source);
          const createClient = mod.createClient || mod.default?.createClient;
          if (typeof createClient !== "function") {
            throw new Error("Supabase SDK loaded but createClient was missing.");
          }

          return createClient(SUPABASE_URL.trim(), SUPABASE_ANON_KEY.trim(), {
            auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true,
              flowType: "pkce",
            },
          });
        } catch (error) {
          lastError = error;
        }
      }

      throw lastError || new Error("Could not load the Supabase SDK.");
    })().catch((error) => {
      // Don't cache a failed load: a retry after reconnecting should work.
      clientPromise = null;
      throw error;
    });
  }

  return clientPromise;
}

export async function getSession() {
  const supabase = await getClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session ?? null;
}

/**
 * Subscribe to auth changes. `handler` runs synchronously because Supabase
 * deadlocks if the callback awaits another auth call.
 *
 * @param {(event: string, session: object|null) => void} handler
 * @param {(error: Error) => void} [onError] called if the SDK can't load
 */
export function watchAuth(handler, onError) {
  let unsubscribe = () => {};

  getClient()
    .then((supabase) => {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        handler(event, session);
      });
      unsubscribe = () => data?.subscription?.unsubscribe?.();
    })
    .catch((error) => onError?.(error));

  return () => unsubscribe();
}

export async function signInWithPassword(email, password) {
  const supabase = await getClient();
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithPassword(email, password) {
  const supabase = await getClient();
  return supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: redirectUrl() },
  });
}

export async function signInWithGoogle() {
  const supabase = await getClient();

  // Preflight: if the Google provider isn't enabled in the Supabase
  // dashboard, the OAuth redirect strands users on a raw JSON error page.
  // Ask the authorize endpoint first (manual redirect) and surface a
  // friendly message instead. If the preflight itself fails, fall through
  // to the normal redirect rather than blocking sign-in.
  try {
    const authorizeUrl = `${SUPABASE_URL.trim()}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectUrl())}`;
    const res = await fetch(authorizeUrl, { redirect: "manual" });

    if (res.status === 400) {
      const body = await res.text().catch(() => "");
      if (/provider is not enabled|unsupported provider/i.test(body)) {
        return {
          data: {},
          error: {
            code: "provider_disabled",
            message: "Unsupported provider: provider is not enabled",
          },
        };
      }
    }
  } catch {
    // Network/CORS hiccup on the preflight only: proceed with the redirect.
  }

  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: redirectUrl() },
  });
}

export async function sendPasswordReset(email) {
  const supabase = await getClient();
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: redirectUrl(),
  });
}

/** `scope: "local"` skips the network call and just clears this browser. */
export async function signOutUser(scope = "global") {
  const supabase = await getClient();
  return supabase.auth.signOut({ scope });
}

/* ---------------- display helpers ---------------- */

export function displayName(user) {
  if (!user) return "";
  const meta = user.user_metadata || {};
  return meta.full_name || meta.name || user.email || "Account";
}

export function initials(user) {
  if (!user) return "?";
  const meta = user.user_metadata || {};
  const name = meta.full_name || meta.name;

  if (name) {
    const parts = name.trim().split(/\s+/).slice(0, 2);
    return parts.map((p) => p[0].toUpperCase()).join("");
  }

  return (user.email || "?").slice(0, 1).toUpperCase();
}

/* ---------------- error messages ---------------- */

const BY_CODE = {
  invalid_credentials: "That email and password don't match an account.",
  email_not_confirmed: "Confirm your email first — we sent you a link.",
  user_already_exists: "An account with that email already exists. Sign in instead.",
  email_exists: "An account with that email already exists. Sign in instead.",
  weak_password: "Choose a longer password (at least 6 characters).",
  email_address_invalid: "That email address doesn't look valid.",
  signup_disabled: "New sign-ups are turned off for this project.",
  over_email_send_rate_limit: "Too many emails sent. Wait a minute, then try again.",
  over_request_rate_limit: "Too many attempts. Wait a moment, then try again.",
  same_password: "Pick a password you haven't used before.",
  session_not_found: "Your session expired. Sign in again.",
  provider_disabled: "Google sign-in isn't enabled for this project yet.",
  validation_failed: "Check the email and password and try again.",
};

/** Turn a Supabase/network error into something a person can act on. */
export function friendlyAuthError(error) {
  if (!error) return "Something went wrong. Try again.";

  const code = String(error.code || "").toLowerCase();
  if (BY_CODE[code]) return BY_CODE[code];

  const message = String(error.message || error).toLowerCase();

  if (message.includes("supabase is not configured")) {
    return "Sign-in isn't configured yet. Add your Supabase keys in js/config.js.";
  }
  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("load failed")
  ) {
    return "Can't reach the sign-in service. Check your connection and try again.";
  }
  if (message.includes("invalid login credentials")) {
    return BY_CODE.invalid_credentials;
  }
  if (message.includes("email not confirmed")) {
    return BY_CODE.email_not_confirmed;
  }
  if (message.includes("already registered") || message.includes("already exists")) {
    return BY_CODE.user_already_exists;
  }
  if (message.includes("password should be at least")) {
    return BY_CODE.weak_password;
  }
  if (message.includes("unable to validate email") || message.includes("invalid email")) {
    return BY_CODE.email_address_invalid;
  }
  if (message.includes("rate limit") || message.includes("only request this after")) {
    return BY_CODE.over_request_rate_limit;
  }
  if (message.includes("provider is not enabled") || message.includes("unsupported provider")) {
    return BY_CODE.provider_disabled;
  }
  if (message.includes("could not load the supabase sdk") || message.includes("createclient")) {
    return "Couldn't load the sign-in library. Check your connection and reload.";
  }

  return error.message || "Something went wrong. Try again.";
}
