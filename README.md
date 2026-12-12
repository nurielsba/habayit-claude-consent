# Claude connect — consent page

Static OAuth consent page for a private family app (Supabase OAuth 2.1 server).

- Contains only the project URL and its **publishable** key (public by design; it also ships inside the mobile app). No secrets.
- Sign-in is accepted only for the dedicated assistant account (`app_metadata.assistant = true`).
- Authorization codes are released only to Claude's callback (`https://claude.ai/api/mcp/auth_callback`).
- `assets/supabase-2.116.0.js` is the unmodified UMD build of `@supabase/supabase-js@2.116.0`, vendored so the page loads no third-party scripts.
