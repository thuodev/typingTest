// Supabase project credentials.

// Setup:
//   1. Create a free project at https://supabase.com
//   2. Project Settings -> API, copy the "Project URL" and the "anon public" key
//   3. Paste them below and reload the page.
//
// The anon key is meant to be public: it only grants what your Row Level
// Security policies allow. Never put the "service_role" key in client code.

export const SUPABASE_URL = "https://khjeesgrfzmcdaoxaedg.supabase.co"; // e.g. "https://abcdefghijklm.supabase.co"
export const SUPABASE_ANON_KEY = "sb_publishable_ol-vpDG8wRrXncIFHv44CA_JdEQ3_87"; // the long "anon public" JWT

/**
 * True once both values look like real credentials rather than placeholders.
 * The UI uses this to show setup instructions instead of a broken login form.
 */
export function authConfigured() {
  const url = (SUPABASE_URL || "").trim();
  const key = (SUPABASE_ANON_KEY || "").trim();

  if (!/^https?:\/\//.test(url) || key.length < 20) return false;
  if (url.includes("your-project") || key.includes("your-anon-key"))
    return false;

  return true;
}
