/* =========================================================
   PACT — client-side app shell
   Talks to the real backend in /server over same-origin fetch
   calls (cookie-based JWT session). See /docs/PRODUCT-PLAN.md
   for what's live vs. still pluggable (AI/billing/identity
   fail closed with a clear message until their API keys are
   set in server/.env).
   ========================================================= */

const PactAPI = {
  _cache: undefined, // undefined = not yet checked, null = logged out, object = user

  async me(force) {
    if (this._cache !== undefined && !force) return this._cache;
    try {
      const r = await fetch("/api/auth/me", { credentials: "include" });
      if (!r.ok) { this._cache = null; return null; }
      const data = await r.json();
      this._cache = data.user;
      return this._cache;
    } catch (e) {
      this._cache = null;
      return null;
    }
  },

  async signup(payload) {
    const r = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Signup failed.");
    this._cache = data.user;
    return data.user;
  },

  async login({ email, password, rememberMe }) {
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password, rememberMe }),
    });
    const data = await r.json();
    if (!r.ok) {
      const err = new Error(data.error || "Login failed.");
      err.status = r.status;
      err.payload = data;
      throw err;
    }
    // MFA-enrolled accounts don't get a session on the first call — the
    // caller sees { mfaRequired, challengeToken } and must call
    // verifyMfaLogin() with a code before a real session exists.
    if (data.mfaRequired) return data;
    this._cache = data.user;
    return data.user;
  },

  async verifyMfaLogin({ challengeToken, code }) {
    const r = await fetch("/api/auth/mfa/verify-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ challengeToken, code }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Verification failed.");
    this._cache = data.user;
    return data.user;
  },

  async reactivate({ email, password }) {
    const r = await fetch("/api/auth/reactivate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Reactivation failed.");
    this._cache = data.user;
    return data.user;
  },

  async logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    this._cache = null;
  },

  async changePassword({ currentPassword, newPassword }) {
    const r = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Could not change password.");
    this._cache = data.user;
    return data.user;
  },

  isLoggedIn() { return !!this._cache; },

  tierMeta(id) {
    const tiers = {
      free:     { label: "Free",          ai: false },
      starter:  { label: "Starter",       ai: false },
      everyday: { label: "Everyday",      ai: false },
      pro:      { label: "Professional",  ai: true  },
      business: { label: "Enterprise",    ai: true  },
    };
    return tiers[id] || tiers.free;
  },

  initials(name) {
    return (name || "P").trim().split(/\s+/).map(s => s[0]).slice(0, 2).join("").toUpperCase();
  },
};

// Access tokens are short-lived on purpose now (15 min) — staying signed
// in comes from the refresh token instead, so an expired access token on
// an ordinary request is expected and recoverable, not an error. One
// shared in-flight refresh promise means N requests hitting a 401 at
// once trigger exactly one POST /api/auth/refresh, not N of them (which
// would look exactly like the token-reuse attack the server watches for
// and revoke every device over).
let refreshInFlight = null;
function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
      .then((r) => r.ok)
      .catch(() => false)
      .finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

// Routes where a 401 is the expected, correct answer for "not signed
// in" — never worth a refresh attempt, and retrying them would be either
// pointless (refresh itself) or could double-submit a credential check.
const NO_REFRESH_RETRY_PATHS = ["/api/auth/refresh", "/api/auth/login", "/api/auth/signup", "/api/auth/mfa/verify-login", "/api/auth/reactivate"];

async function apiJson(url, options, _isRetry) {
  const r = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  let data = {};
  try { data = await r.json(); } catch (e) { /* no body */ }

  if (r.status === 401 && !_isRetry && !NO_REFRESH_RETRY_PATHS.includes(url)) {
    const wasLoggedIn = !!PactAPI._cache;
    const refreshed = await refreshSession();
    if (refreshed) return apiJson(url, options, true);
    if (wasLoggedIn) {
      PactAPI._cache = null;
      window.location.href = "login.html?sessionExpired=1";
      return new Promise(() => {}); // page is navigating away
    }
  }

  if (!r.ok) {
    const err = new Error(data.error || `Request failed (${r.status})`);
    err.status = r.status;
    err.payload = data;
    throw err;
  }
  return data;
}

async function paintNav() {
  const user = await PactAPI.me();
  const loggedOutEls = document.querySelectorAll("[data-auth='out']");
  const loggedInEls = document.querySelectorAll("[data-auth='in']");

  loggedOutEls.forEach(el => el.style.display = user ? "none" : "");
  loggedInEls.forEach(el => el.style.display = user ? "" : "none");

  if (user) {
    document.querySelectorAll("[data-user-avatar]").forEach(el => el.textContent = PactAPI.initials(user.name));
    document.querySelectorAll("[data-user-name]").forEach(el => el.textContent = user.name);
    document.querySelectorAll("[data-user-tier]").forEach(el => el.textContent = PactAPI.tierMeta(user.tier).label);
  }
  return user;
}

// Wraps every password field on the page with a Show/Hide toggle so a
// typo is visible before submitting — signup and change-password have no
// second "confirm" field to catch one, so this is the only safety net
// before a wrong password locks someone out or triggers a reset.
function wirePasswordToggles() {
  document.querySelectorAll('input[type="password"]').forEach((input) => {
    if (input.closest(".password-field")) return;
    const wrap = document.createElement("div");
    wrap.className = "password-field";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "password-toggle";
    btn.textContent = "Show";
    btn.setAttribute("aria-label", "Show password");
    btn.addEventListener("click", () => {
      const revealing = input.type === "password";
      input.type = revealing ? "text" : "password";
      btn.textContent = revealing ? "Hide" : "Show";
      btn.setAttribute("aria-label", revealing ? "Hide password" : "Show password");
    });
    wrap.appendChild(btn);
  });
}

// The desktop header's "More" dropdown(s) — click the toggle to open,
// click anywhere outside (or another dropdown's toggle) to close. Only
// ever one open at a time. On mobile this never runs into anything: the
// toggle is display:none there (see style.css), so there's nothing to
// click.
function wireNavDropdowns() {
  const dropdowns = document.querySelectorAll(".nav-dropdown");
  if (!dropdowns.length) return;
  dropdowns.forEach((dropdown) => {
    const toggle = dropdown.querySelector(".nav-dropdown-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const wasOpen = dropdown.classList.contains("open");
      dropdowns.forEach((d) => d.classList.remove("open"));
      if (!wasOpen) dropdown.classList.add("open");
    });
  });
  document.addEventListener("click", (e) => {
    dropdowns.forEach((d) => { if (!d.contains(e.target)) d.classList.remove("open"); });
  });
}

function wireReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); } });
  }, { threshold: 0.15 });
  els.forEach(e => io.observe(e));
}

document.addEventListener("DOMContentLoaded", async () => {
  const user = await paintNav();
  wireNavDropdowns();
  wireReveal();
  wirePasswordToggles();
  if (window.PactMobileMenu) await window.PactMobileMenu.init(user);
  if (window.PactFooter) window.PactFooter.render();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("[pact] service worker failed:", err));
  }

  document.querySelectorAll("[data-logout]").forEach((logoutBtn) => {
    logoutBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      await PactAPI.logout();
      window.location.href = "index.html";
    });
  });
});
