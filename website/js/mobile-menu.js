// The one unified mobile menu (Facebook-style sheet) that replaces both
// the old top-nav mobile dropdown and dashboard.html's separate
// .dash-mobile-toggle/.dash-side drawer. Structure comes from
// data/menu.json so items can be added/reordered without touching this
// file. Desktop is untouched — everything here is gated behind the same
// 880px breakpoint the site's existing hamburger already uses.
const MOBILE_MENU_BREAKPOINT = 880;
const MM_TIER_ORDER = ["free", "starter", "everyday", "pro", "business"];

let menuDataPromise = null;
function loadMenuData() {
  if (!menuDataPromise) menuDataPromise = fetch("data/menu.json").then(r => r.json());
  return menuDataPromise;
}

function isMobileViewport() {
  return window.matchMedia(`(max-width: ${MOBILE_MENU_BREAKPOINT}px)`).matches;
}

function meetsMinTier(userTier, minTier) {
  if (!minTier) return true;
  return MM_TIER_ORDER.indexOf(userTier || "free") >= MM_TIER_ORDER.indexOf(minTier);
}

function currentPageHref() {
  return window.location.pathname.split("/").pop() || "index.html";
}

// An item is "current" if its href's page part matches this page, or —
// for dashboard.html#section links — if that section is the one actually
// showing right now (so e.g. Settings & Account highlights while any
// settings/* sub-item is open, not just on an exact hash match).
function isCurrentItem(item) {
  if (!item.href || item.href === "#logout") return false;
  const [page, hash] = item.href.split("#");
  if (page !== currentPageHref()) return false;
  if (!hash) return true;
  const currentHash = window.location.hash.replace(/^#/, "");
  const section = hash.split("/")[0];
  const currentSection = currentHash.split("/")[0] || "contracts";
  return section === currentSection;
}

function itemContainsCurrentPage(item) {
  if (isCurrentItem(item)) return true;
  return (item.children || []).some(itemContainsCurrentPage);
}

function buildIconSpan(icon) {
  if (!icon) return "";
  return `<span class="mm-icon" aria-hidden="true">${icon}</span>`;
}

function buildUpgradeBadge(minTier) {
  if (!minTier) return "";
  const label = { starter: "Starter", everyday: "Everyday", pro: "Professional", business: "Enterprise" }[minTier] || minTier;
  return `<span class="mm-tier-badge">${label}+</span>`;
}

function buildBadgeCount(item) {
  if (item.badge !== "renewals") return "";
  return `<span class="mm-badge-count" data-mm-badge="renewals" style="display:none;">0</span>`;
}

// Renders one row. Rows with children become an accordion <button>;
// leaf rows are plain links. Depth controls indent for nested Settings
// sub-items (the brief's "indented, with a thin left rule").
function renderItem(item, user, depth) {
  const hasChildren = (item.children || []).length > 0;
  const current = isCurrentItem(item);
  const locked = item.requiresLogin && !user;
  if (locked) return "";
  const gated = user && !meetsMinTier(user.tier, item.minTier);
  const rowClasses = ["mm-row"];
  if (current) rowClasses.push("mm-current");
  if (item.id === "settings-close") rowClasses.push("mm-close-account");

  if (hasChildren) {
    const open = itemContainsCurrentPage(item);
    return `
      <div class="mm-accordion" data-mm-depth="${depth}">
        <button type="button" class="${rowClasses.join(" ")} mm-accordion-toggle" aria-expanded="${open}" aria-controls="mm-panel-${item.id}" data-mm-section="${item.id}">
          ${buildIconSpan(item.icon)}<span class="mm-label">${item.label}</span>
          <span class="mm-chevron" aria-hidden="true">${open ? "▾" : "▸"}</span>
        </button>
        <div class="mm-panel" id="mm-panel-${item.id}" ${open ? "" : "hidden"}>
          ${item.children.map(c => renderItem(c, user, depth + 1)).join("")}
        </div>
      </div>`;
  }

  if (item.id === "logout") {
    return `<button type="button" class="${rowClasses.join(" ")} mm-logout-btn" data-logout>${buildIconSpan(item.icon)}<span class="mm-label">${item.label}</span></button>`;
  }

  const href = gated ? "pricing.html" : item.href;
  return `
    <a href="${href}" class="${rowClasses.join(" ")}" data-mm-depth="${depth}" data-mm-navlink="${item.href}">
      ${buildIconSpan(item.icon)}<span class="mm-label">${item.label}</span>
      ${gated ? buildUpgradeBadge(item.minTier) : buildBadgeCount(item)}
    </a>`;
}

function buildAuthFooterHTML(user) {
  if (user) return "";
  return `
    <div class="mm-auth-footer">
      <a href="login.html" class="btn btn-ghost-dark">Log In</a>
      <a href="signup.html" class="btn btn-gold">Sign Up</a>
    </div>`;
}

function buildProfileCardHTML(data, user) {
  if (!user) return "";
  const initials = (window.PactAPI && PactAPI.initials(user.name)) || "P";
  const tierLabel = (window.PactAPI && PactAPI.tierMeta(user.tier).label) || "Free";
  return `
    <a href="${data.profileCardLink.href}" class="mm-profile-card" data-mm-navlink="${data.profileCardLink.href}">
      <span class="avatar mm-profile-avatar" aria-hidden="true">${initials}</span>
      <span class="mm-profile-info">
        <strong class="mm-profile-name">${user.name || "Your profile"}</strong>
        <span class="tier-pill">${tierLabel}</span>
      </span>
      <span class="mm-profile-link">${data.profileCardLink.label} ›</span>
    </a>`;
}

function buildSheetHTML(data, user) {
  const rows = data.items.map(item => renderItem(item, user, 0)).join("");
  return `
    <div class="mm-overlay" id="mobileMenuOverlay" hidden>
      <div class="mm-sheet" id="mobileMenuSheet" role="dialog" aria-modal="true" aria-label="Menu">
        <div class="mm-sheet-head">
          <button type="button" class="mm-close-btn" id="mobileMenuCloseBtn" aria-label="Close menu">✕</button>
        </div>
        ${buildProfileCardHTML(data, user)}
        <nav class="mm-rows">${rows}</nav>
        ${buildAuthFooterHTML(user)}
      </div>
    </div>`;
}

let sheetState = { open: false, trigger: null };

function getFocusable(container) {
  return Array.from(container.querySelectorAll('a[href], button:not([hidden]), input, [tabindex]:not([tabindex="-1"])'))
    .filter(el => el.offsetParent !== null);
}

function openSheet(trigger) {
  const overlay = document.getElementById("mobileMenuOverlay");
  const sheet = document.getElementById("mobileMenuSheet");
  if (!overlay) return;
  sheetState.open = true;
  sheetState.trigger = trigger || document.activeElement;
  overlay.hidden = false;
  requestAnimationFrame(() => overlay.classList.add("mm-open"));
  document.body.classList.add("mm-scroll-lock");
  trigger && trigger.setAttribute("aria-expanded", "true");
  const closeBtn = document.getElementById("mobileMenuCloseBtn");
  closeBtn && closeBtn.focus();
  document.addEventListener("keydown", onSheetKeydown, true);
}

function closeSheet() {
  const overlay = document.getElementById("mobileMenuOverlay");
  if (!overlay || !sheetState.open) return;
  sheetState.open = false;
  overlay.classList.remove("mm-open");
  document.body.classList.remove("mm-scroll-lock");
  document.querySelectorAll("[data-mm-trigger]").forEach(t => t.setAttribute("aria-expanded", "false"));
  document.removeEventListener("keydown", onSheetKeydown, true);
  const finishClose = () => { overlay.hidden = true; };
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) finishClose();
  else setTimeout(finishClose, 220);
  if (sheetState.trigger) sheetState.trigger.focus();
}

function onSheetKeydown(e) {
  if (!sheetState.open) return;
  const sheet = document.getElementById("mobileMenuSheet");
  if (e.key === "Escape") {
    e.preventDefault();
    closeSheet();
    return;
  }
  if (e.key === "Tab") {
    const focusable = getFocusable(sheet);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}

function wireAccordions(overlay) {
  overlay.querySelectorAll(".mm-accordion-toggle").forEach(btn => {
    btn.addEventListener("click", () => {
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      const willOpen = btn.getAttribute("aria-expanded") !== "true";
      // Only one section open at a time, at each nesting depth's own level.
      const depth = btn.closest(".mm-accordion").dataset.mmDepth;
      const parent = btn.closest(".mm-panel") || overlay.querySelector(".mm-rows");
      parent.querySelectorAll(`.mm-accordion[data-mm-depth="${depth}"] > .mm-accordion-toggle`).forEach(other => {
        if (other !== btn) {
          other.setAttribute("aria-expanded", "false");
          other.querySelector(".mm-chevron").textContent = "▸";
          document.getElementById(other.getAttribute("aria-controls")).hidden = true;
        }
      });
      btn.setAttribute("aria-expanded", String(willOpen));
      btn.querySelector(".mm-chevron").textContent = willOpen ? "▾" : "▸";
      panel.hidden = !willOpen;
    });
  });
}

function wireLinkClose(overlay) {
  overlay.querySelectorAll("a[data-mm-navlink], .mm-profile-card").forEach(a => {
    a.addEventListener("click", (e) => {
      const href = a.dataset.mmNavlink || a.getAttribute("href");
      if (href && href.startsWith("dashboard.html#") && currentPageHref() === "dashboard.html") {
        e.preventDefault();
        window.location.hash = href.split("#")[1];
        if (window.PactDash) window.PactDash.deepLink("#" + href.split("#")[1]);
      }
      closeSheet();
    });
  });
}

async function initMobileMenu(user) {
  const data = await loadMenuData();

  const wrapper = document.createElement("div");
  wrapper.innerHTML = buildSheetHTML(data, user);
  document.body.appendChild(wrapper.firstElementChild);
  const overlay = document.getElementById("mobileMenuOverlay");

  document.getElementById("mobileMenuCloseBtn").addEventListener("click", closeSheet);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeSheet(); });
  wireAccordions(overlay);
  wireLinkClose(overlay);

  const hamburger = document.querySelector(".nav-toggle");
  const avatarTrigger = document.querySelector(".nav-actions [data-user-avatar]");

  if (user) {
    if (hamburger) hamburger.style.display = "none";
    if (avatarTrigger) {
      avatarTrigger.setAttribute("data-mm-trigger", "");
      avatarTrigger.setAttribute("role", "button");
      avatarTrigger.setAttribute("aria-haspopup", "dialog");
      avatarTrigger.setAttribute("aria-expanded", "false");
      avatarTrigger.setAttribute("aria-controls", "mobileMenuSheet");
      avatarTrigger.setAttribute("aria-label", "Open menu");
      avatarTrigger.addEventListener("click", (e) => {
        if (!isMobileViewport()) return; // desktop keeps its normal link behavior
        e.preventDefault();
        openSheet(avatarTrigger);
      });
    }
  } else if (hamburger) {
    hamburger.setAttribute("data-mm-trigger", "");
    hamburger.setAttribute("aria-haspopup", "dialog");
    hamburger.setAttribute("aria-expanded", "false");
    hamburger.setAttribute("aria-controls", "mobileMenuSheet");
    hamburger.addEventListener("click", (e) => {
      e.stopPropagation();
      openSheet(hamburger);
    }, true);
  }
}

window.PactMobileMenu = { init: initMobileMenu, close: closeSheet };
