// OAuth consent page for the family app's Claude assistant (Supabase OAuth 2.1 server).
// Public by design: contains only the project URL and the publishable (anon) key,
// which already ship inside the mobile app. No secrets live here.
(function () {
  'use strict';

  var SUPABASE_URL = 'https://gndkhwehcdcfilkfypur.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_bVALpscg3KebJ9OdCfomyQ_u7Hj-DiW';
  // Only Claude's OAuth callback may receive an authorization code.
  var ALLOWED_REDIRECTS = [
    'https://claude.ai/api/mcp/auth_callback',
    'https://claude.com/api/mcp/auth_callback'
  ];

  var $ = function (id) { return document.getElementById(id); };
  var status = function (text, isError) {
    $('status').textContent = text || '';
    $('status').className = isError ? 'error' : '';
  };

  function redirectAllowed(url) {
    try {
      var u = new URL(url);
      var base = u.origin + u.pathname;
      return ALLOWED_REDIRECTS.indexOf(base) !== -1;
    } catch (e) {
      return false;
    }
  }

  var authorizationId = new URLSearchParams(window.location.search).get('authorization_id');
  if (!authorizationId || !/^[A-Za-z0-9_-]{8,200}$/.test(authorizationId)) {
    status('קישור לא תקין. התחילו את החיבור מחדש מתוך Claude.', true);
    return;
  }

  var client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });

  function go(url) {
    if (!redirectAllowed(url)) {
      status('כתובת החזרה אינה של Claude — החיבור נחסם.', true);
      return;
    }
    // End the temporary sign-in session of this page (the OAuth grant stays).
    client.auth.signOut({ scope: 'local' }).finally(function () {
      window.location.replace(url);
    });
  }

  async function loadDetails() {
    status('טוען את בקשת החיבור…');
    var res = await client.auth.oauth.getAuthorizationDetails(authorizationId);
    if (res.error) {
      status('לא ניתן לטעון את הבקשה (ייתכן שפג תוקפה). התחילו מחדש מתוך Claude.', true);
      return;
    }
    var data = res.data;
    if (data.redirect_url) {
      go(data.redirect_url);
      return;
    }
    if (!redirectAllowed(data.redirect_uri)) {
      status('הבקשה לא הגיעה מ-Claude — החיבור נחסם.', true);
      await client.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
      return;
    }
    $('client-name').textContent = (data.client && data.client.name) || 'Claude';
    $('redirect-uri').textContent = data.redirect_uri;
    $('step-signin').hidden = true;
    $('step-consent').hidden = false;
    status('');
  }

  $('signin-form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    $('signin-btn').disabled = true;
    status('מתחבר…');
    var res = await client.auth.signInWithPassword({
      email: $('email').value.trim(),
      password: $('password').value
    });
    $('password').value = '';
    if (res.error || !res.data.user) {
      $('signin-btn').disabled = false;
      status('ההתחברות נכשלה. בדקו את פרטי חשבון Claude.', true);
      return;
    }
    var meta = res.data.user.app_metadata || {};
    if (meta.assistant !== true) {
      await client.auth.signOut({ scope: 'local' });
      $('signin-btn').disabled = false;
      status('זה לא חשבון Claude. יש להתחבר עם חשבון Claude בלבד.', true);
      return;
    }
    await loadDetails();
  });

  $('approve-btn').addEventListener('click', async function () {
    $('approve-btn').disabled = true;
    $('deny-btn').disabled = true;
    status('מאשר…');
    var res = await client.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true });
    if (res.error) {
      status('האישור נכשל. התחילו מחדש מתוך Claude.', true);
      return;
    }
    go(res.data.redirect_url);
  });

  $('deny-btn').addEventListener('click', async function () {
    $('approve-btn').disabled = true;
    $('deny-btn').disabled = true;
    var res = await client.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
    if (res.error) {
      status('הדחייה נכשלה, אבל שום גישה לא ניתנה.', true);
      return;
    }
    go(res.data.redirect_url);
  });

  $('step-signin').hidden = false;
})();
