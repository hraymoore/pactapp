// SSRF protection for webhook endpoint URLs, per the brief: block
// private/loopback/link-local/metadata addresses, both when the URL is
// saved AND again right before every delivery attempt (DNS can change
// between those two moments — a classic rebinding gap a save-time-only
// check would miss).
const dns = require("dns");
const { URL } = require("url");

function isValidWebhookUrlShape(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch (e) {
    return { ok: false, reason: "That is not a valid URL." };
  }
  const isLocalhostHttp = /^http:\/\/localhost(:\d+)?\//.test(rawUrl);
  if (url.protocol !== "https:" && !isLocalhostHttp) {
    return { ok: false, reason: "Webhook URLs must be https:// (http://localhost is allowed for local development)." };
  }
  return { ok: true, url };
}

function ipv4Parts(ip) {
  const parts = ip.split(".").map(Number);
  return parts.length === 4 && parts.every((p) => Number.isInteger(p) && p >= 0 && p <= 255) ? parts : null;
}

// Private, loopback, link-local (incl. the 169.254.169.254 cloud
// metadata address), and multicast/reserved IPv4 ranges.
function isPrivateOrReservedIpv4(ip) {
  const p = ipv4Parts(ip);
  if (!p) return false;
  if (p[0] === 127) return true; // loopback
  if (p[0] === 10) return true; // private
  if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true; // private
  if (p[0] === 192 && p[1] === 168) return true; // private
  if (p[0] === 169 && p[1] === 254) return true; // link-local incl. cloud metadata
  if (p[0] === 0) return true; // "this network"
  if (p[0] >= 224) return true; // multicast + reserved
  return false;
}

function isPrivateOrReservedIpv6(ip) {
  const lower = ip.toLowerCase();
  if (lower === "::1") return true; // loopback
  if (lower.startsWith("fe80:") || lower.startsWith("fe8") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb")) return true; // link-local fe80::/10
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // unique local fc00::/7
  const mappedDotted = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mappedDotted) return isPrivateOrReservedIpv4(mappedDotted[1]);
  // The same IPv4-mapped range can also appear as two hex groups
  // (::ffff:7f00:1 for 127.0.0.1) rather than the dotted form above --
  // not currently reachable through our own URL-parsing path (a literal
  // IPv6 host comes through bracketed and dns.lookup rejects it outright
  // rather than normalizing it this way), but cheap to close in case
  // resolver behavior ever differs.
  const mappedHex = lower.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1], 16);
    const lo = parseInt(mappedHex[2], 16);
    const dotted = [hi >> 8, hi & 0xff, lo >> 8, lo & 0xff].join(".");
    return isPrivateOrReservedIpv4(dotted);
  }
  return false;
}

function isPrivateOrReservedIp(ip) {
  return ip.includes(":") ? isPrivateOrReservedIpv6(ip) : isPrivateOrReservedIpv4(ip);
}

// Resolves every address a hostname currently answers to and rejects
// the whole URL if ANY of them is private/reserved — an attacker who
// controls DNS for their own domain can otherwise round-robin between
// a public IP (passes a naive check) and a private one.
// `blocked: true` on a rejection means we positively confirmed the
// target is private/reserved -- a hard stop. Without it (DNS lookup
// failure, no records), we simply don't know yet, which callers that
// only care about blocking KNOWN-bad destinations (see createWebhookEndpoint
// below) should let through rather than hard-reject -- a transient
// resolver hiccup or a not-yet-provisioned domain isn't evidence of
// anything, and delivery-time re-resolution is still the backstop either way.
function blockedError(message) {
  return Object.assign(new Error(message), { blocked: true });
}

function resolveSafeAddress(hostname) {
  return new Promise((resolve, reject) => {
    if (hostname === "localhost") return resolve({ address: "127.0.0.1", family: 4 });
    const literal = ipv4Parts(hostname) ? hostname : null;
    if (literal) {
      if (isPrivateOrReservedIp(literal)) return reject(blockedError("This address is not allowed (private/reserved IP range)."));
      return resolve({ address: literal, family: 4 });
    }
    dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
      if (err) return reject(new Error("Could not resolve this hostname."));
      if (addresses.length === 0) return reject(new Error("This hostname has no DNS records."));
      if (addresses.some((a) => isPrivateOrReservedIp(a.address))) {
        return reject(blockedError("This hostname resolves to a private/reserved address and can't be used for a webhook."));
      }
      resolve(addresses[0]);
    });
  });
}

module.exports = { isValidWebhookUrlShape, isPrivateOrReservedIp, resolveSafeAddress };
