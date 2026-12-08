// One shared footer, rendered the same way on every page, instead of the
// copy-pasted <footer> block each page used to carry on its own (which had
// drifted: several pages were missing the Dashboard link, and two were
// missing the Security link entirely). A page opts in with an empty
// <footer class="footer"></footer> placeholder plus this script tag --
// render() fills it in. The "Free · Starter · ... · Enterprise" tier line
// is exactly the protected text from every prior version; this is the only
// place it's now defined.
function footerHtml() {
  return `
    <div class="wrap">
      <div class="footer-grid">
        <div>
          <div class="brand" style="margin-bottom:14px;"><img src="/static/brand/pact-logo.svg?v=2" alt="Pact" width="34" height="34"> Pact</div>
          <p style="max-width:280px;">The contract platform built for how modern business actually gets agreed to — draft, sign, track and store every agreement in one place.</p>
          <div class="tag-row">
            <span class="mini-tag">Encrypted in transit</span>
            <span class="mini-tag">Audit-trail native</span>
            <span class="mini-tag">AI-assisted</span>
          </div>
        </div>
        <div>
          <h4>Product</h4>
          <a href="templates.html">Templates</a>
          <a href="forms.html">Tax &amp; Government Forms</a>
          <a href="packets.html">Packets</a>
          <a href="quotes.html">Quotes</a>
          <a href="intake-forms.html">Intake Forms</a>
          <a href="document-requests.html">Requests</a>
          <a href="calendar.html">Calendar</a>
          <a href="contractor-payments.html">Payment Tracker</a>
          <a href="wishlist.html">Suggestions</a>
          <a href="pricing.html">Pricing</a>
          <a href="features.html">Security &amp; AI</a>
          <a href="dashboard.html">Dashboard</a>
        </div>
        <div>
          <h4>Company</h4>
          <a href="about.html">About</a>
          <a href="careers">Careers</a>
          <a href="help.html">Help Center</a>
          <a href="https://status.pactappstore.com" target="_blank" rel="noopener">Status</a>
          <a href="contact.html">Contact</a>
          <a href="signup.html">Create a Profile</a>
          <a href="login.html">Log In</a>
        </div>
        <div>
          <h4>Legal</h4>
          <a href="terms.html">Terms of Service</a>
          <a href="privacy.html">Privacy Policy</a>
          <a href="security.html">Security</a>
          <a href="esignature-disclosure.html">e-Signature Disclosure</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; 2026 Pact. All rights reserved.</span>
        <span>Free &middot; Starter &middot; Everyday &middot; Professional &middot; Enterprise</span>
      </div>
    </div>`;
}

function renderFooter() {
  const footer = document.querySelector("footer.footer");
  if (footer) footer.innerHTML = footerHtml();
}

window.PactFooter = { render: renderFooter };
