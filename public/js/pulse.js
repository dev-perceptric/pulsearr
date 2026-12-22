/* PulseARR website script. <script defer data-site="pa_..." src="https://app.pulsearr.com/js/pulse.js"></script>
 *
 *   pulsearr("identify", { user_id, email, name, ...up to 10 more })   who is signed in
 *   pulsearr("goal", "trial_started", { plan: "pro" })                 something they did
 *   pulsearr("reset")                                                  they signed out
 *   pulsearr("consent") / pulsearr("revoke")                           with data-consent="wait": start / stop and forget
 *   <button data-pulsearr-goal="demo_clicked">                         a goal on click
 *
 * Cookies, on the site's own domain: pulsearr_visitor_id (a random id, a year), pulsearr_visit (this visit and where
 * it came from, 30 minutes after the last page), pulsearr_person (a short hash that tells two people on one browser
 * apart). Query strings stay in the browser except campaign tags, and the referrer is cut to its website.
 */
(function () {
  "use strict";
  var w = window, d = document, s = d.currentScript || d.querySelector("script[data-site][src*='pulse.js']");
  var queued = (w.pulsearr && w.pulsearr.q) || [];
  if (!s || (w.pulsearr && w.pulsearr.on)) return;
  var site = s.getAttribute("data-site");
  var api = s.getAttribute("data-api") || new URL("/api/collect", s.src).href;
  var TAGS = ["utm_source", "utm_medium", "utm_campaign", "ref", "source", "via", "gclid", "gbraid", "wbraid", "msclkid", "ttclid", "twclid", "li_fat_id", "rdt_cid", "ScCid", "epik"];
  var VISITOR = "pulsearr_visitor_id", VISIT = "pulsearr_visit", PERSON = "pulsearr_person", CONSENT = "pulsearr_consent";
  var YEAR = 31536000, root = null, on = false, lastPath = null, told = null, arrived = false;
  var UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

  function get(k) {
    var m = d.cookie.match(new RegExp("(?:^|; )" + k + "=([^;]*)"));
    try { return m ? decodeURIComponent(m[1]) : ""; } catch { return ""; }
  }
  function put(k, v, age, domain) {
    d.cookie = k + "=" + encodeURIComponent(v) + "; path=/; max-age=" + age + "; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "") + (domain ? "; domain=" + domain : "");
  }
  // The widest domain this browser lets us set a cookie on, so app.acme.com and acme.com share one visitor.
  function rootDomain() {
    if (root !== null) return root;
    var p = location.hostname.split(".");
    for (var i = p.length - 2; i >= 0; i--) {
      var c = p.slice(i).join(".");
      put("pulsearr_t", "1", 10, c);
      if (get("pulsearr_t")) { put("pulsearr_t", "", 0, c); return (root = c); }
    }
    return (root = "");
  }
  function set(k, v, age) { put(k, v, age, rootDomain()); }
  function uuid() {
    if (w.crypto.randomUUID) return w.crypto.randomUUID();
    var b = w.crypto.getRandomValues(new Uint8Array(16)), h = "";
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    for (var i = 0; i < 16; i++) h += (i === 4 || i === 6 || i === 8 || i === 10 ? "-" : "") + (b[i] + 256).toString(16).slice(1);
    return h;
  }
  function hash(t) {
    var h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }
  function here(tags) {
    var u = location.origin + location.pathname, q = [];
    if (tags) {
      var p = new URLSearchParams(location.search);
      TAGS.forEach(function (k) { if (p.get(k)) q.push(k + "=" + encodeURIComponent(p.get(k).slice(0, 100))); });
    }
    return (u.slice(0, 600) + (q.length ? "?" + q.join("&") : "")).slice(0, 1500);
  }
  function visitor() {
    var v = get(VISITOR);
    if (!UUID.test(v)) v = uuid();
    set(VISITOR, v, YEAR);
    return v;
  }
  // This visit: its id, the first page and the website it came from. Every event carries them, so a lost first event
  // never loses where someone came from.
  function visit() {
    var v = get(VISIT).split("|");
    if (!UUID.test(v[0])) {
      var from = "";
      // The referrer and tags belong to the visit this page was opened in. A later visit on the same open page (back
      // after an hour, or someone else signing in) came from nowhere new.
      if (!arrived) try { from = d.referrer ? new URL(d.referrer).origin : ""; if (from === "null") from = d.referrer.split("/").slice(0, 3).join("/"); } catch {}
      v = [uuid(), here(!arrived), from];
    }
    arrived = true;
    set(VISIT, v.join("|"), 1800);
    return v;
  }
  function send(body, tries) {
    var again = function () { if (tries < 3) setTimeout(function () { send(body, tries + 1); }, tries * 1500); };
    fetch(api, { method: "POST", body: body, keepalive: true, credentials: "omit", mode: "cors" }).then(function (r) { if (r.status >= 500) again(); }, again);
  }
  function event(kind, more) {
    var v = visit(), b = { site: site, kind: kind, vid: visitor(), sid: v[0], eid: uuid(), url: here(false), landing: v[1], ref: v[2] };
    for (var k in more) b[k] = more[k];
    send(JSON.stringify(b), 1);
  }
  function page() {
    if (!on || location.pathname === lastPath) return;
    lastPath = location.pathname;
    event("pageview");
  }
  function forget() { [VISITOR, VISIT, PERSON].forEach(function (k) { set(k, "", 0); }); told = null; }

  var does = {
    identify: function (who) {
      if (!who || who.user_id === undefined || who.user_id === null || who.user_id === "") return;
      var id = hash(String(who.user_id)), had = get(PERSON), all = JSON.stringify(who);
      // Someone else signed in on this browser: they get their own visitor, so two people never mix.
      if (had && had !== id) forget();
      set(PERSON, id, YEAR);
      if (told === all) return;
      told = all;
      var props = {};
      for (var k in who) if (k !== "user_id" && k !== "email" && k !== "name") props[k] = who[k];
      event("identify", { user_id: who.user_id, email: who.email, person: who.name, props: props });
    },
    goal: function (name, props) { if (name) event("goal", { name: String(name).toLowerCase(), props: props }); },
    reset: function () { forget(); }
  };
  function call(a) {
    var what = a[0];
    if (what === "consent") { set(CONSENT, "1", YEAR); start(); }
    else if (what === "revoke") { set(CONSENT, "", 0); forget(); on = false; lastPath = null; }
    else if (!on) queued.push(a);
    else if (does[what]) does[what](a[1], a[2]);
  }
  function start() {
    if (on) return;
    on = true;
    page();
    queued.splice(0).forEach(call);
  }

  var api_ = function () { call(arguments); };
  api_.on = true;
  /** The id to put on a Stripe checkout; empty before consent. */
  api_.visitorId = function () { return on ? visitor() : ""; };
  w.pulsearr = api_;

  if (!site || navigator.webdriver || !/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return;

  ["pushState", "replaceState"].forEach(function (k) {
    var was = history[k];
    history[k] = function () { var r = was.apply(this, arguments); setTimeout(page, 0); return r; };
  });
  w.addEventListener("popstate", page);
  // A page brought back from the browser's memory is a page view again.
  w.addEventListener("pageshow", function (e) { if (e.persisted) { lastPath = null; page(); } });
  d.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest("[data-pulsearr-goal]");
    if (t) call(["goal", t.getAttribute("data-pulsearr-goal")]);
  }, true);

  var early = queued.filter(function (a) { return a[0] === "consent"; }).length;
  if (s.getAttribute("data-consent") === "wait" && !get(CONSENT) && !early) return;
  start();
})();
