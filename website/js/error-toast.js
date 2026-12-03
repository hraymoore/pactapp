// A friendly, dismissible toast in place of the native alert() popup that
// used to show a raw error message across the site. Same call shape as
// alert() on purpose (PactToast.show(message)) so every call site was a
// mechanical swap, not a rewrite. Never blocks the page the way alert()
// does, and always offers a close button plus an auto-dismiss, since a
// toast with no way to get rid of it is its own kind of dead end.
function ensureToastRoot() {
  let root = document.getElementById("pactToastRoot");
  if (!root) {
    root = document.createElement("div");
    root.id = "pactToastRoot";
    root.setAttribute("role", "status");
    root.setAttribute("aria-live", "polite");
    document.body.appendChild(root);
  }
  return root;
}

function showToast(message, { durationMs = 6000 } = {}) {
  const root = ensureToastRoot();
  const toast = document.createElement("div");
  toast.className = "pact-toast";
  toast.innerHTML = `<span class="pact-toast-msg"></span><button type="button" class="pact-toast-close" aria-label="Dismiss">&times;</button>`;
  toast.querySelector(".pact-toast-msg").textContent = message;

  const remove = () => toast.remove();
  toast.querySelector(".pact-toast-close").addEventListener("click", remove);
  const timer = setTimeout(remove, durationMs);
  toast.addEventListener("mouseenter", () => clearTimeout(timer));

  root.appendChild(toast);
}

window.PactToast = { show: showToast };
