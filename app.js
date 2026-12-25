/* Bagh-e-Malihabad: page logic. Vanilla JS, no dependencies.
   Reads everything from window.SITE_CONFIG (config.js). */
(function () {
  "use strict";
  var cfg = window.SITE_CONFIG;
  if (!cfg) { console.error("config.js missing or has a syntax error"); return; }

  /* ---------- helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  var inr = function (n) { return fmt.format(Math.round(n || 0)); };
  var isSet = function (v) { return typeof v === "string" && v.trim() !== "" && !/^\[.*\]$/.test(v.trim()); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
  var d = function (s) { return new Date(s + "T00:00:00+05:30"); };
  var today = new Date();
  var niceDate = function (s) { return d(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); };
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var waLink = function (text) {
    var n = (cfg.contact.whatsappNumber || "").replace(/\D/g, "");
    return isSet(cfg.contact.whatsappNumber) && n ? "https://wa.me/" + n + "?text=" + encodeURIComponent(text) : null;
  };
  var varietyById = {};
  cfg.varieties.forEach(function (v) { varietyById[v.id] = v; });
  var productById = {};
  cfg.products.forEach(function (p) { productById[p.id] = p; });

  /* Developer notes (.dev-note) are hidden by CSS; the inline head script adds html.dev only with previewMode + ?dev. */

  /* ---------- preview banner (shown before paint by the inline script) ---------- */
  var pb = $("#previewBanner");
  $("#previewClose").addEventListener("click", function () { pb.hidden = true; try { sessionStorage.setItem("bm-preview-x", "1"); } catch (e) {} });

  /* ---------- mobile nav: toggle, Esc, outside click, focus return ---------- */
  var toggle = $(".nav-toggle"), list = $("#navList");
  function setNav(open) {
    list.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open);
    document.body.classList.toggle("nav-open", open);
  }
  toggle.addEventListener("click", function () { setNav(!list.classList.contains("open")); });
  $$("#navList a").forEach(function (a) { a.addEventListener("click", function () { setNav(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && list.classList.contains("open")) { setNav(false); toggle.focus(); } });
  document.addEventListener("click", function (e) { if (list.classList.contains("open") && !e.target.closest(".nav")) setNav(false); });

  /* ---------- photos from config ---------- */
  $$("[data-img]").forEach(function (fig) {
    var key = fig.getAttribute("data-img"), src = cfg.images && cfg.images[key];
    if (!isSet(src)) return;
    var img = new Image();
    img.src = src;
    img.alt = fig.getAttribute("data-img-alt") || "";
    img.decoding = "async";
    if (key !== "hero") img.loading = "lazy";
    fig.innerHTML = "";
    fig.appendChild(img);
    // Photos get hard edges and consistent crops; the handwritten note and signature keep their own styling.
    if (key !== "handwrittenNote" && key !== "signature") fig.classList.add("photo");
    var cap = fig.getAttribute("data-img-caption");
    if (cap) { var fc = document.createElement("figcaption"); fc.className = "pen-cap"; fc.textContent = cap; fig.appendChild(fc); }
    fig.hidden = false;
  });

  /* ---------- "this week in the bagh" (config.bagh.thisWeek) + orchard numbers ---------- */
  var BW = (cfg.bagh || {}).thisWeek;
  if (BW && isSet(BW.text)) {
    $("#baghText").textContent = BW.text;
    if (BW.date) { $("#baghDate").textContent = d(BW.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); $("#baghDate").setAttribute("datetime", BW.date); }
    $("#baghSample").hidden = !BW.sample;
    $("#baghWeek").hidden = false;
  }
  $$("[data-fact=varieties]").forEach(function (el) { el.textContent = cfg.varieties.length; });
  $$("[data-fact=trees]").forEach(function (el) { el.textContent = cfg.adoptTree.stockTrees; });

  /* ---------- season phase ---------- */
  var w = cfg.windows;
  var phase =
    today < d(w.waitlistOpens) ? "soon" :
    today < d(w.preorderOpens) ? "waitlist" :
    today < d(w.seasonStarts) ? "preorder" :
    today <= d(w.seasonEnds) ? "season" : "ended";
  var earlyBird = today >= d(w.earlyBirdAdoptOpens) && today <= d(w.earlyBirdAdoptCloses);
  var statusText = {
    soon: "Season " + cfg.brand.season + ": the waitlist opens " + niceDate(w.waitlistOpens) + ".",
    waitlist: "Season " + cfg.brand.season + ": waitlist open. Pre-orders open " + niceDate(w.preorderOpens) + ". You can reserve a box now.",
    preorder: "Pre-orders open. First dispatches expected around " + niceDate(w.seasonStarts) + " (weather permitting).",
    season: "In season now: we are picking and dispatching.",
    ended: "Season " + cfg.brand.season + " has ended. Join the waitlist for next summer."
  }[phase];
  $$("[data-season-status]").forEach(function (el) { el.textContent = statusText; });
  var orderStatus = $("[data-order-status]");
  if (orderStatus) orderStatus.textContent = statusText + " Boxes are limited by what our trees give.";
  var orderKind = phase === "season" ? "ORDER" : phase === "ended" ? "NEXT-SEASON RESERVATION" : (phase === "preorder" ? "PRE-ORDER" : "RESERVATION (pre-order)");

  /* ---------- variety silhouettes: flat, variety-true symbols defined once in index.html (#m-dasheri …) ---------- */
  function silhouette(v, cls) {
    var id = document.getElementById("m-" + v.id) ? v.id : "dasheri";
    return '<svg class="' + (cls || "v-sil") + '" viewBox="0 0 120 150" aria-hidden="true" focusable="false"><use href="#m-' + id + '"/></svg>';
  }
  var shortDate = function (dt) { return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }); };
  function dots(n) { var s = ""; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? "on" : "") + '"></i>'; return s; }
  var sellable = {};
  cfg.products.forEach(function (p) { if (p.variety !== "mixed") sellable[p.variety] = true; });

  /* ---------- varieties ---------- */
  var major = cfg.varieties.filter(function (v) { return sellable[v.id]; });
  var minor = cfg.varieties.filter(function (v) { return !sellable[v.id]; });
  // Full-bleed colour panels, one per variety (colours in styles.css by data-variety). No tilt, no shadows.
  $("#varietyGrid").innerHTML = major.map(function (v, i) {
    var pf = v.profile || {};
    return '<article class="v-card reveal' + (v.id === "dasheri" || v.id === "chausa" ? " v-dark" : "") + '" data-variety="' + v.id + '" style="--accent:' + v.accent + ";--i:" + i + '">' +
      '<div class="v-art">' + silhouette(v) + '<span class="ripe-pill" hidden></span></div>' +
      '<h3>' + esc(v.name) + '</h3><span class="v-hindi" lang="hi">' + esc(v.hindi) + "</span>" +
      '<p class="v-desc">' + esc(v.notes) + "</p>" +
      (v.profile ? '<dl class="taste"><div><dt>Sweetness</dt><dd aria-label="' + pf.sweetness + ' of 5">' + dots(pf.sweetness) + '</dd></div><div><dt>Fibre</dt><dd aria-label="' + pf.fibre + ' of 5">' + dots(pf.fibre) + '</dd></div><div><dt>Aroma</dt><dd aria-label="' + pf.aroma + ' of 5">' + dots(pf.aroma) + "</dd></div></dl>" : "") +
      (v.bestFor ? '<p class="best"><b>Best for</b> ' + esc(v.bestFor) + "</p>" : "") +
      '<div class="v-foot"><span class="v-window">' + niceDate(v.window[0]) + " – " + niceDate(v.window[1]) + "</span>" +
      '<button type="button" class="btn btn-sm btn-gold v-choose" data-choose="' + v.id + '">Choose ' + esc(v.name.replace("Malihabadi ", "")) + ' <span aria-hidden="true">→</span></button></div>' +
      "</article>";
  }).join("");
  $("#varietyMinor").innerHTML = minor.length ? '<p class="minor-title">Also from our orchard, not shipped in 2027</p><div class="minor-row">' + minor.map(function (v) {
    return '<article class="v-mini" data-variety="' + v.id + '" style="--accent:' + v.accent + '">' + silhouette(v, "v-sil-sm") +
      '<div><h3>' + esc(v.name) + ' <span class="v-hindi" lang="hi">' + esc(v.hindi) + "</span></h3><p>" + esc(v.taste.join(" · ")) + (v.bestFor ? ". " + esc(v.bestFor) + "." : "") + '</p></div></article>';
  }).join("") + "</div>" : "";

  /* Phone swipe row: dots that follow the visible panel and jump to a panel when tapped */
  (function () {
    var grid = $("#varietyGrid"), cards = $$(".v-card", grid);
    if (cards.length < 2) return;
    var dotsEl = document.createElement("div");
    dotsEl.className = "swipe-dots";
    dotsEl.setAttribute("aria-label", "Mango varieties");
    dotsEl.innerHTML = cards.map(function (c, i) { return '<button type="button" aria-label="Show ' + esc($("h3", c).textContent) + '"' + (i ? "" : ' aria-current="true"') + "></button>"; }).join("");
    grid.insertAdjacentElement("afterend", dotsEl);
    var hint = document.createElement("p"); hint.className = "swipe-hint"; hint.setAttribute("aria-hidden", "true"); hint.textContent = "Swipe to see all " + cards.length + " varieties";
    dotsEl.insertAdjacentElement("afterend", hint);
    var btns = $$("button", dotsEl);
    btns.forEach(function (b, i) { b.addEventListener("click", function () { grid.scrollTo({ left: cards[i].offsetLeft - parseFloat(getComputedStyle(grid).paddingLeft), behavior: reduceMotion ? "auto" : "smooth" }); }); });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.intersectionRatio > .6) { var i = cards.indexOf(e.target); btns.forEach(function (b, j) { b.setAttribute("aria-current", i === j ? "true" : "false"); }); } });
      }, { root: grid, threshold: [.6] });
      cards.forEach(function (c) { io.observe(c); });
    }
  })();

  /* ---------- calendar + ripeness scrubber ---------- */
  var calStart = d(cfg.brand.season + "-05-15"), calEnd = d(cfg.brand.season + "-07-31");
  var span = calEnd - calStart, DAY = 864e5, totalDays = Math.round(span / DAY);
  var pct = function (s) { return Math.max(0, Math.min(100, (d(s) - calStart) / span * 100)); };
  $("#calRows").innerHTML = cfg.varieties.map(function (v, i) {
    var a = pct(v.window[0]), b = pct(v.window[1]);
    return '<li class="cal-row" data-variety="' + v.id + '"><span class="cal-name">' + esc(v.name.replace("Malihabadi ", "")) + (sellable[v.id] ? "" : ' <small>orchard only</small>') + "</span>" +
      '<div class="cal-track"><div class="cal-bar" style="--accent:' + v.accent + ";--i:" + i + ";left:" + a + "%;width:" + (b - a) + '%" ' +
      'title="' + esc(v.name) + ": " + niceDate(v.window[0]) + " – " + niceDate(v.window[1]) + '"><span>' + niceDate(v.window[0]) + " – " + niceDate(v.window[1]) + "</span></div></div>" +
      '<span class="sr-only">' + niceDate(v.window[0]) + " to " + niceDate(v.window[1]) + "</span></li>";
  }).join("");
  var scrub = $("#ripeDate"), ripeOut = $("#ripeOut"), marker = $("#calMarker");
  scrub.max = totalDays;
  var inSeason = today >= calStart && today <= calEnd;
  // Out of season, start at the peak of the Dasheri window (its midpoint), not today.
  var peak = (function () { var v = varietyById.dasheri || cfg.varieties[0]; return new Date((d(v.window[0]).getTime() + d(v.window[1]).getTime()) / 2); })();
  scrub.value = Math.round(((inSeason ? today : peak) - calStart) / DAY);
  function onScrub() {
    var day = new Date(calStart.getTime() + (+scrub.value) * DAY);
    var label = day.toLocaleDateString("en-IN", { day: "numeric", month: "long" });
    var ripe = cfg.varieties.filter(function (v) { return day >= d(v.window[0]) && day <= d(v.window[1]); });
    // Same (value - min) / (max - min) as the thumb; CSS adds the thumb-radius inset on both sides.
    marker.style.setProperty("--x", ((scrub.value - scrub.min) / (scrub.max - scrub.min)).toFixed(4));
    $$(".cal-row").forEach(function (r) { r.classList.toggle("on", ripe.some(function (v) { return v.id === r.getAttribute("data-variety"); })); });
    $$("[data-variety] .ripe-pill").forEach(function (pill) {
      var id = pill.closest("[data-variety]").getAttribute("data-variety");
      pill.hidden = !ripe.some(function (v) { return v.id === id; });
      pill.textContent = "Ripe on " + shortDate(day);
    });
    scrub.setAttribute("aria-valuetext", label);
    ripeOut.innerHTML = ripe.length
      ? "On <b>" + label + "</b> you'd get: " + ripe.map(function (v) { return esc(v.name.replace("Malihabadi ", "")) + (sellable[v.id] ? "" : " (orchard only)"); }).join(" · ")
      : "On <b>" + label + "</b>: nothing ripe yet (or the season is over).";
  }
  scrub.addEventListener("input", onScrub);
  onScrub();

  /* ---------- order builder ---------- */
  var qty = {};
  var productList = $("#productList");
  // Unit sale price (Legal Metrology Rule 6(11)): ₹ per kg for the price shown.
  function unitPrice(price, kg) { return price && kg ? "₹" + (price / kg).toFixed(2) + " per kg" : ""; }
  function shortName(p) {
    if (p.variety === "mixed") return "Season Pass · 3 × 5 kg";
    var v = varietyById[p.variety];
    return (v ? v.name.replace("Malihabadi ", "") : p.name) + " · " + (p.id.indexOf("gift") === 0 ? "Gift box " : "") + p.kg + " kg";
  }
  function sizeLabel(p) { return (p.id.indexOf("gift") === 0 ? "Gift " : "") + p.kg + " kg"; }
  var groups = [];
  cfg.products.forEach(function (p) {
    var g = groups.filter(function (x) { return x.variety === p.variety; })[0];
    if (!g) { g = { variety: p.variety, items: [] }; groups.push(g); }
    g.items.push(p);
  });
  // Season Pass: three of our cartons, stacked (flat, same kraft as the real box)
  var passArt = '<svg class="v-sil" viewBox="0 0 120 150" aria-hidden="true" focusable="false"><rect x="14" y="98" width="92" height="34" rx="3" fill="#C8925A"/><rect x="20" y="62" width="84" height="34" rx="3" fill="#B5804B"/><rect x="26" y="26" width="76" height="34" rx="3" fill="#C8925A"/><rect x="66" y="34" width="28" height="18" rx="2" fill="#fff"/><rect x="66" y="106" width="28" height="18" rx="2" fill="#fff"/></svg>';
  productList.innerHTML = groups.map(function (g) {
    var v = varietyById[g.variety];
    var title = g.variety === "mixed" ? "Season Pass" : v.name;
    var sub = g.variety === "mixed" ? "3 deliveries × 5 kg" : '<span lang="hi">' + esc(v.hindi) + "</span>";
    var seg = g.items.length > 1 ? '<div class="seg" role="radiogroup" aria-label="Box size for ' + esc(title) + '">' + g.items.map(function (p, i) {
      return '<label class="seg-opt"><input type="radio" name="size-' + g.variety + '" value="' + p.id + '"' + (i === 0 ? " checked" : "") + '><span>' + sizeLabel(p) + '<b class="seg-q" data-segq="' + p.id + '" hidden>0</b></span></label>';
    }).join("") + "</div>" : "";
    return '<article class="pv" data-variety="' + g.variety + '" style="--accent:' + (v ? v.accent : "#E9A819") + '">' +
      '<div class="pv-art">' + (v ? silhouette(v, "v-sil") : passArt) + "</div>" +
      '<div class="pv-body"><div class="pv-head"><h3>' + esc(title) + '</h3><span class="pv-sub">' + sub + "</span></div>" + seg +
      g.items.map(function (p, i) {
        qty[p.id] = 0;
        var out = !p.stock || p.stock <= 0, low = !out && p.stock <= 20;
        return '<div class="p-item" data-id="' + p.id + '"' + (i === 0 ? "" : " hidden") + ">" +
          '<div class="p-info"><h4 class="sr-only" id="pn-' + p.id + '">' + esc(shortName(p)) + "</h4>" +
          '<p class="p-meta">' + esc(p.note || "") + "</p>" +
          (out ? '<span class="p-stock out">Sold out</span>' : low ? '<span class="p-stock">Only ' + p.stock + " left</span>" : "") +
          '<p class="p-na" hidden></p></div>' +
          '<div class="p-buy"><div class="p-price-wrap"><div class="p-price">' + inr(p.price) + "</div></div>" +
          '<div class="p-unit">' + unitPrice(p.price, p.kg) + "</div>" +
          '<div class="p-zone"></div>' +
          '<div class="qty" role="group" aria-labelledby="pn-' + p.id + '">' +
          '<button type="button" data-act="dec" aria-label="Remove one ' + esc(shortName(p)) + '" disabled>−</button>' +
          '<output aria-live="polite">0</output>' +
          '<button type="button" data-act="inc" aria-label="Add one ' + esc(shortName(p)) + '"' + (out ? " disabled" : "") + ">+</button>" +
          "</div></div></div>";
      }).join("") + "</div></article>";
  }).join("");

  // the product picture carries the chosen box size; on change the picture and price spring in
  function sizeArt(card, animate) {
    var row = $(".p-item:not([hidden])", card), art = $(".pv-art", card), p = row && productById[row.getAttribute("data-id")];
    if (!art || !p) return;
    art.setAttribute("data-kg", p.variety === "mixed" ? "3 × 5 kg" : p.kg + " kg");
    if (!animate || reduceMotion || !art.animate) return;
    art.animate([{ transform: "scale(.84) rotate(-7deg)" }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.34,1.7,.6,1)" });
    var pw = $(".p-price-wrap", row);
    if (pw) pw.animate([{ transform: "translateY(45%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 340, easing: "cubic-bezier(.34,1.5,.6,1)" });
  }
  $$(".pv", productList).forEach(function (c) { sizeArt(c, false); });

  // run non-urgent setup when the main thread is idle (setTimeout fallback), so the first paint is one short task
  function idle(fn) { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 1200 }); else setTimeout(fn, 200); }

  // size toggle + sliding pill indicator (the pill moves; the checked label stays put)
  function placePill(seg) {
    var pill = seg.querySelector(".seg-pill"), on = seg.querySelector("input:checked + span");
    if (!pill || !on || !on.offsetWidth) return;
    seg.style.setProperty("--sx", on.offsetLeft + "px");
    seg.style.setProperty("--sw", on.offsetWidth + "px");
    seg.classList.add("has-pill");
  }
  $$(".seg", productList).forEach(function (seg) {
    var pill = document.createElement("span"); pill.className = "seg-pill"; pill.setAttribute("aria-hidden", "true");
    seg.insertBefore(pill, seg.firstChild);
  });
  var placeAllPills = function () { // all reads first, then all writes: one layout, no thrashing
    var m = $$(".seg", productList).map(function (seg) { var on = seg.querySelector("input:checked + span"); return [seg, on && on.offsetWidth ? [on.offsetLeft, on.offsetWidth] : null]; });
    m.forEach(function (x) { if (!x[1]) return; x[0].style.setProperty("--sx", x[1][0] + "px"); x[0].style.setProperty("--sw", x[1][1] + "px"); x[0].classList.add("has-pill"); });
  };
  idle(placeAllPills);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeAllPills);
  addEventListener("resize", placeAllPills, { passive: true });
  productList.addEventListener("change", function (e) {
    if (!e.target.matches(".seg input")) return;
    var card = e.target.closest(".pv");
    $$(".p-item", card).forEach(function (row) { row.hidden = row.getAttribute("data-id") !== e.target.value; });
    placePill(e.target.closest(".seg"));
    sizeArt(card, true);
  });

  /* fly-to-cart: a flat Dasheri arcs (quadratic path) from the + button to the cart bar (mobile) or the summary total (desktop) */
  function flyToCart(from) {
    if (reduceMotion || !from.animate) return;
    var target = (mqMobile.matches && !$("#cartBar").hidden) ? $("#cartBarBtn .cart-mango") : $("#sumTotal");
    if (!target) return;
    var a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
    if (!b.width || b.bottom < 0 || b.top > innerHeight) return;
    var m = document.createElement("span");
    m.className = "fly-m"; m.setAttribute("aria-hidden", "true");
    m.innerHTML = '<svg viewBox="0 0 120 150" width="22" height="28"><use href="#m-dasheri"/></svg>';
    document.body.appendChild(m);
    var x0 = a.left + a.width / 2 - 11, y0 = a.top + a.height / 2 - 14, x2 = b.left + b.width / 2 - 11, y2 = b.top + b.height / 2 - 14;
    var x1 = (x0 + x2) / 2, y1 = Math.min(y0, y2) - 110, frames = [];
    for (var k = 0; k <= 10; k++) {
      var t = k / 10, u = 1 - t;
      frames.push({ transform: "translate(" + (u * u * x0 + 2 * u * t * x1 + t * t * x2).toFixed(1) + "px," + (u * u * y0 + 2 * u * t * y1 + t * t * y2).toFixed(1) + "px) rotate(" + (-20 + t * 40).toFixed(1) + "deg) scale(" + (1 - t * .35).toFixed(2) + ")" });
    }
    m.animate(frames, { duration: 520, easing: "cubic-bezier(.65,0,.35,1)" }).onfinish = function () { m.parentNode && m.parentNode.removeChild(m); pop($("#cartBar")); wob(target); };
    if (navigator.vibrate && navigator.userActivation && navigator.userActivation.isActive) { try { navigator.vibrate(8); } catch (err) {} }
  }
  function wob(el) { if (reduceMotion || !el || !el.classList) return; el.classList.remove("wob"); void el.getBoundingClientRect(); el.classList.add("wob"); }
  var booted = false; setTimeout(function () { booted = true; }, 0); // no restart-reflow while the page is still starting up
  function pop(el) { if (reduceMotion || !el || !booted) return; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }

  /* odometer: when the city changes, each digit of a visible price rolls to its new value (visual overlay only;
     the real text in .p-price changes immediately, so screen readers and copy/paste always get the true price) */
  function odometer(priceEl, from, to) {
    var wrap = priceEl.parentNode;
    if (reduceMotion || from === to || !wrap || !priceEl.offsetParent) return;
    var old = wrap.querySelector(".odo"); if (old) wrap.removeChild(old);
    var f = from.replace(/[^\d]/g, ""), digitsTo = to.replace(/[^\d]/g, "");
    if (!digitsTo) return;
    while (f.length < digitsTo.length) f = "0" + f;
    f = f.slice(-digitsTo.length);
    var html = "", di = 0, n = 0;
    for (var i = 0; i < to.length; i++) {
      var ch = to.charAt(i);
      if (/\d/.test(ch)) {
        html += '<span class="odo-c"><span class="odo-s" style="--from:' + f.charAt(di) + ";--to:" + ch + ";--dl:" + (n * 20) + 'ms"><i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i></span></span>';
        di++; n++;
      } else html += esc(ch);
    }
    var o = document.createElement("span"); o.className = "odo"; o.setAttribute("aria-hidden", "true"); o.innerHTML = html;
    o.style.textAlign = getComputedStyle(priceEl).textAlign;
    wrap.appendChild(o); wrap.classList.add("rolling");
    void o.offsetWidth; o.classList.add("go");
    setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); wrap.classList.remove("rolling"); }, 340 + n * 20);
  }
  productList.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-act]");
    if (!btn) return;
    var row = btn.closest(".p-item"), id = row.getAttribute("data-id");
    var p = productById[id];
    var max = Math.min(p.maxPerOrder || 10, p.stock || 0);
    qty[id] = Math.max(0, Math.min(max, qty[id] + (btn.getAttribute("data-act") === "inc" ? 1 : -1)));
    var out = row.querySelector("output");
    out.textContent = qty[id];
    pop(out); pop(row.closest(".pv"));
    if (btn.getAttribute("data-act") === "inc") flyToCart(btn);
    row.querySelector('[data-act="dec"]').disabled = qty[id] === 0;
    row.querySelector('[data-act="inc"]').disabled = qty[id] >= max;
    update();
  });

  /* city: select (form value) + chips (primary UI), kept in sync */
  var citySel = $("#f-city"), chips = $("#cityChips");
  var activeCities = cfg.deliveryCities.filter(function (c) { return c.active; });
  activeCities.forEach(function (c) {
    var o = document.createElement("option");
    o.value = c.id; o.textContent = c.name;
    citySel.appendChild(o);
  });
  var shortCity = function (n) { return n.replace(/\s*\(.*\)/, ""); };
  chips.innerHTML = activeCities.map(function (c) {
    return '<label class="chip"><input type="radio" name="cityChip" value="' + c.id + '"><span>' + esc(shortCity(c.name)) + "</span></label>";
  }).join("");
  var cityById = function (id) { return cfg.deliveryCities.filter(function (c) { return c.id === id; })[0]; };
  function syncChips() { $$("input", chips).forEach(function (r) { r.checked = r.value === citySel.value; }); }
  chips.addEventListener("change", function (e) {
    citySel.value = e.target.value;
    citySel.dispatchEvent(new Event("change"));
  });

  // Price for the selected city's zone. "ncr" (or no city yet) uses p.price;
  // other zones use p.zonePrices[zone]. undefined = not sold in that city.
  function priceFor(p, city) {
    if (!city || !city.zone || city.zone === "ncr") return p.price;
    return (p.zonePrices || {})[city.zone];
  }
  function refreshPrices() {
    var city = cityById(citySel.value);
    cfg.products.forEach(function (p) {
      var row = productList.querySelector('.p-item[data-id="' + p.id + '"]');
      if (!row) return;
      var price = priceFor(p, city), out = !p.stock || p.stock <= 0;
      var na = price === undefined;
      row.classList.toggle("is-na", na);
      var priceEl = row.querySelector(".p-price"), was = priceEl.textContent, now = na ? "-" : inr(price);
      priceEl.textContent = now;
      if (!na && was !== "-" && pricesReady) odometer(priceEl, was, now);
      row.querySelector(".p-unit").textContent = na ? "" : unitPrice(price, p.kg);
      row.querySelector(".p-zone").textContent = na ? "" : (city ? "Delivered to " + shortCity(city.name) : "Delivered, Delhi NCR");
      var naEl = row.querySelector(".p-na");
      naEl.hidden = !na;
      naEl.textContent = na ? "Not delivered to " + shortCity(city.name) + " this season." : "";
      if (na && qty[p.id]) { qty[p.id] = 0; row.querySelector("output").textContent = 0; }
      row.querySelector('[data-act="inc"]').disabled = na || out || qty[p.id] >= Math.min(p.maxPerOrder || 10, p.stock || 0);
      row.querySelector('[data-act="dec"]').disabled = qty[p.id] === 0;
    });
    $$(".pv").forEach(function (card) {
      var rows = $$(".p-item", card);
      card.classList.toggle("is-na", rows.every(function (r) { return r.classList.contains("is-na"); }));
    });
  }
  var pricesReady = false;
  // Delivery details: once a city chip is chosen, the City field collapses to "City: X · change"
  function syncCityField() {
    var c = cityById(citySel.value);
    $("#citySet").hidden = !c;
    $("#citySelect").hidden = !!c;
    if (c) $("#citySetName").textContent = shortCity(c.name);
  }
  $("#cityChange").addEventListener("click", function () { $("#citySet").hidden = true; $("#citySelect").hidden = false; citySel.focus(); });
  citySel.addEventListener("change", function () {
    syncChips();
    if (citySel.value) store.set("bm-city", citySel.value);
    if (document.activeElement !== citySel) syncCityField();
    var c = cityById(citySel.value);
    $("#cityTransit").textContent = c ? "Delivery to " + shortCity(c.name) + ": " + c.transit + ". " + (c.fee ? inr(c.fee) + " per dispatch." : "Prices include delivery.") : "Choose your city to see delivered prices.";
    refreshPrices(); update(); syncReady();
  });
  var savedCity = store.get("bm-city");
  if (savedCity && cityById(savedCity) && cityById(savedCity).active) { citySel.value = savedCity; }

  $("#f-gift").addEventListener("change", function (e) { $("#giftNoteWrap").hidden = !e.target.checked; });

  function calc() {
    var lines = [], sub = 0, varieties = {}, maxDeliveries = 0;
    cfg.products.forEach(function (p) {
      if (!qty[p.id]) return;
      var amt = qty[p.id] * priceFor(p, cityById(citySel.value));
      sub += amt;
      lines.push({ p: p, q: qty[p.id], amt: amt });
      if ((p.deliveries || 1) > 1) maxDeliveries = Math.max(maxDeliveries, p.deliveries);
      else varieties[p.variety] = true;
    });
    // Each variety ripens at a different time, so it ships separately.
    // A multi-delivery box (Season Pass) can carry the other boxes along.
    var dispatches = lines.length ? Math.max(Object.keys(varieties).length, maxDeliveries) : 0;
    var city = cityById(citySel.value);
    var fee = null;
    if (city && dispatches) {
      fee = city.fee * dispatches;
      if (cfg.freeDeliveryAbove && sub >= cfg.freeDeliveryAbove) fee = 0;
    }
    return { lines: lines, sub: sub, fee: fee, dispatches: dispatches, city: city, total: sub + (fee || 0) };
  }

  /* count-up for the cart bar (visual only; the live region gets the final value) */
  var shownTotal = 0, countRaf = 0;
  function countTo(el, to) {
    if (reduceMotion) { el.textContent = inr(to); shownTotal = to; return; }
    cancelAnimationFrame(countRaf);
    var from = shownTotal, t0 = performance.now(), dur = 380;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = inr(from + (to - from) * e);
      if (k < 1) countRaf = requestAnimationFrame(step); else shownTotal = to;
    })(t0);
  }

  var cartBar = $("#cartBar"), boxesCount = 0;
  function update() {
    var c = calc();
    $("#summaryLines").innerHTML = c.lines.length
      ? c.lines.map(function (l) { return '<li><span>' + l.q + " × " + esc(shortName(l.p)) + "</span><span>" + inr(l.amt) + "</span></li>"; }).join("")
      : '<li class="muted">No boxes yet.</li>';
    $("#sumBoxes").textContent = inr(c.sub);
    $("#sumDelivery").textContent = c.fee === null ? "-" : (c.fee === 0 ? "Included" : inr(c.fee)) + (c.dispatches > 1 ? " (" + c.dispatches + " dispatches)" : "");
    $("#sumTotal").textContent = inr(c.total);
    $("#cityHint").textContent = c.city ? "Delivery: " + c.city.transit + ". " + (c.city.fee ? inr(c.city.fee) + " per dispatch." : "Prices include delivery.") : "";
    // per-size quantity badges on the size toggles
    $$("[data-segq]").forEach(function (b) { var q = qty[b.getAttribute("data-segq")]; b.hidden = !q; b.textContent = q; });
    // cart bar
    boxesCount = c.lines.reduce(function (a, l) { return a + l.q; }, 0);
    $("#cartCount").textContent = boxesCount + (boxesCount === 1 ? " box" : " boxes");
    countTo($("#cartTotalVis"), c.total);
    $("#cartTotalLive").textContent = boxesCount ? boxesCount + (boxesCount === 1 ? " box, " : " boxes, ") + "total " + inr(c.total) : "";
    pop(cartBar);
    setCartBar();
  }

  /* ---------- sticky cart bar + drawer (mobile) ---------- */
  var orderInView = false, summaryInView = false, barTimer = 0;
  var mqMobile = window.matchMedia("(max-width: 959px)");
  var summaryEl = $("#summary"), summaryHome = $("#summaryHome"), drawer = $("#cartDrawer");
  function setCartBar() {
    var show = mqMobile.matches && orderInView && !summaryInView && boxesCount > 0 && !drawer.open && $("#payPanel").hidden;
    clearTimeout(barTimer);
    if (show) { cartBar.classList.remove("out"); cartBar.hidden = false; }
    else if (!cartBar.hidden) {
      if (reduceMotion) cartBar.hidden = true;
      else { cartBar.classList.add("out"); barTimer = setTimeout(function () { cartBar.hidden = true; cartBar.classList.remove("out"); }, 260); } // slide out, then hide
    }
    document.body.classList.toggle("has-cart-bar", show);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { orderInView = en[0].isIntersecting; setCartBar(); }, { rootMargin: "0px 0px -20% 0px" }).observe($("#order"));
    // "reached": in view OR already scrolled past (above the viewport), so the bar never flashes back below it
    new IntersectionObserver(function (en) { summaryInView = en[0].isIntersecting || en[0].boundingClientRect.top < 0; setCartBar(); }, { threshold: .25 }).observe(summaryHome);
  }
  (mqMobile.addEventListener ? mqMobile.addEventListener.bind(mqMobile, "change") : mqMobile.addListener.bind(mqMobile))(function () { if (drawer.open) closeDrawer(); setCartBar(); });

  function vt(fn) { if (document.startViewTransition && !reduceMotion) document.startViewTransition(fn); else fn(); }
  /* Is the delivery form complete? (checked quietly: no error marks) */
  var REQUIRED = ["#f-name", "#f-phone", "#f-city", "#f-address", "#f-pin"];
  function quietOk(el) {
    var v = el.value.trim();
    if (el.required && !v) return false;
    if (el.name === "phone") return v.replace(/\D/g, "").length >= 10;
    if (el.name === "pin") return /^\d{6}$/.test(v);
    return true;
  }
  function formReady() { return REQUIRED.every(function (s) { return quietOk($(s)); }); }
  function syncReady() {
    var ready = formReady(), go = $("#cartGo");
    go.classList.toggle("ready", ready);
    go.firstChild.nodeValue = ready ? "Send " : "Review ";
    drawer.classList.toggle("needs-details", !ready);
  }
  var afterClose = null;
  function openDrawer() {
    if (!drawer.showModal) { summaryHome.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); return; }
    syncReady();
    $("#drawerSlot").appendChild(summaryEl);
    drawer.showModal();
    document.body.classList.add("drawer-open"); document.documentElement.classList.add("drawer-open");
    setCartBar();
    // Primary action first: "Continue to delivery details" until the form is complete, then "Send on WhatsApp"
    var primary = drawer.classList.contains("needs-details") ? $("#drawerDetails") : $("#sendBtn");
    primary.focus({ preventScroll: true });
  }
  function closeDrawer() {
    if (drawer.open) drawer.close();
  }
  drawer.addEventListener("close", function () {
    summaryHome.appendChild(summaryEl);
    document.body.classList.remove("drawer-open"); document.documentElement.classList.remove("drawer-open");
    setCartBar();
    var then = afterClose; afterClose = null;
    if (then) then();
    else if (!cartBar.hidden) $("#cartBarBtn").focus({ preventScroll: true }); // Esc / ×: back to where you were
  });
  $("#cartBarBtn").addEventListener("click", openDrawer);
  $("#drawerClose").addEventListener("click", closeDrawer);
  drawer.addEventListener("click", function (e) { if (e.target === drawer) closeDrawer(); }); // backdrop tap
  $("#drawerDetails").addEventListener("click", function () {
    var f = $("#f-name");
    afterClose = function () {
      f.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      f.focus({ preventScroll: true });
    };
    closeDrawer();
  });

  /* "Choose this" on a variety card preselects it in the builder */
  $("#varietyGrid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-choose]");
    if (!b) return;
    var card = productList.querySelector('.pv[data-variety="' + b.getAttribute("data-choose") + '"]');
    if (!card) return;
    var firstRadio = card.querySelector(".seg input");
    if (firstRadio && !card.querySelector(".seg input:checked")) firstRadio.checked = true;
    card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    card.classList.add("chosen");
    setTimeout(function () { card.classList.remove("chosen"); }, 1600);
    var inc = card.querySelector(".p-item:not([hidden]) [data-act=inc]");
    setTimeout(function () { (inc || card).focus({ preventScroll: true }); }, reduceMotion ? 0 : 450);
  });

  refreshPrices();
  if (citySel.value) citySel.dispatchEvent(new Event("change")); else update();
  syncCityField();
  pricesReady = true;

  /* validation + submit */
  var form = $("#orderForm"), errBox = $("#formError");
  function fieldOk(el) {
    var v = el.value.trim(), ok = true;
    if (el.required && !v) ok = false;
    if (ok && el.name === "phone") ok = v.replace(/\D/g, "").length >= 10;
    if (ok && el.name === "pin") ok = /^\d{6}$/.test(v);
    el.setAttribute("aria-invalid", ok ? "false" : "true");
    return ok;
  }
  $$("input, select, textarea", form).forEach(function (el) {
    el.addEventListener("blur", function () { if (el.value) fieldOk(el); });
    el.addEventListener("input", syncReady);
  });
  citySel.addEventListener("blur", syncCityField);
  syncReady();

  function makeRef() {
    var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", r = "";
    for (var i = 0; i < 4; i++) r += chars[Math.floor(Math.random() * chars.length)];
    var t = new Date(), y = String(t.getFullYear()).slice(2), m = ("0" + (t.getMonth() + 1)).slice(-2), dd = ("0" + t.getDate()).slice(-2);
    return "BM-" + y + m + dd + "-" + r;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var c = calc(), problems = [];
    if (!c.lines.length) problems.push("add at least one box");
    var bad = ["#f-name", "#f-phone", "#f-city", "#f-address", "#f-pin"].map(function (s) { return $(s); }).filter(function (el) { return !fieldOk(el); });
    if (bad.length) problems.push("check the highlighted delivery details");
    if (problems.length) {
      errBox.textContent = "Please " + problems.join(" and ") + ".";
      errBox.style.whiteSpace = "";
      errBox.hidden = false;
      if (bad.length || !c.lines.length) closeDrawer();
      var target = bad[0] || productList.querySelector(".p-item:not([hidden]) button[data-act=inc]:not([disabled])") || productList;
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      target.focus({ preventScroll: true });
      return;
    }
    errBox.hidden = true;

    var f = form.elements, ref = makeRef();
    var advance = Math.round(c.total * (cfg.payment.advancePercentForPreorder || 100) / 100);
    var msg = [
      "Namaste! I'd like to place a " + orderKind + ": " + cfg.brand.name + ", Season " + cfg.brand.season + ".",
      "Ref: " + ref, "",
      "Boxes:"
    ].concat(c.lines.map(function (l) { return "- " + l.q + " x " + l.p.name + " = " + inr(l.amt); }))
     .concat([
      "Boxes total: " + inr(c.sub),
      "Delivery (" + c.city.name + (c.dispatches > 1 ? ", " + c.dispatches + " dispatches" : "") + "): " + (c.fee ? inr(c.fee) : "Included"),
      "Estimated total: " + inr(c.total), "",
      "Name: " + f.name.value.trim(),
      "Phone: " + f.phone.value.trim(),
      "Address: " + f.address.value.trim().replace(/\s+/g, " "),
      "PIN: " + f.pin.value.trim(),
      "City: " + c.city.name,
      "Preferred delivery: " + f.week.value,
      f.gift.checked ? "Gift: Yes. Card message: \"" + f.giftnote.value.trim() + "\"" : "Gift: No",
      f.ref.value.trim() ? "Referral code: " + f.ref.value.trim().toUpperCase() : null,
      f.optin.checked ? "Next season's early access on WhatsApp: YES, please add me (I can reply STOP any time)" : null,
      "",
      "Please confirm availability and my dispatch date."
    ]).filter(function (line) { return line !== null; }).join("\n");

    closeDrawer();
    var url = waLink(msg);
    if (url) {
      window.open(url, "_blank", "noopener");
      $("#waFallback").href = url;
    } else {
      errBox.textContent = "Setup needed: the WhatsApp number is not set in config.js yet (contact.whatsappNumber). The message would have been:\n\n" + msg;
      errBox.style.whiteSpace = "pre-wrap";
      errBox.hidden = false;
    }
    showPay(ref, advance, c, f.week.value);
  });

  /* expected dispatch week → .ics (all-day event spanning the week; an estimate) */
  function dispatchWeek(c, week) {
    var y = +cfg.brand.season;
    var starts = { "First week of June": [5, 1], "Second week of June": [5, 8], "Third week of June": [5, 15], "Last week of June": [5, 22], "July": [6, 1] }[week];
    var s;
    if (starts) s = new Date(y, starts[0], starts[1]);
    else {
      var first = c.lines.map(function (l) { var v = varietyById[l.p.variety === "mixed" ? "dasheri" : l.p.variety]; return d(v.window[0]); }).sort(function (a, b) { return a - b; })[0];
      s = new Date(first.getFullYear(), first.getMonth(), first.getDate());
    }
    var e = new Date(s.getTime() + 7 * DAY);
    return { s: s, e: e };
  }
  function icsDate(x) { return x.getFullYear() + ("0" + (x.getMonth() + 1)).slice(-2) + ("0" + x.getDate()).slice(-2); }
  function makeIcs(ref, c, week) {
    var wk = dispatchWeek(c, week), stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bagh-e-Malihabad//Order//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      "UID:" + ref + "@baghemalihabad.in", "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + icsDate(wk.s), "DTEND;VALUE=DATE:" + icsDate(wk.e),
      "SUMMARY:Mangoes from Bagh-e-Malihabad: expected dispatch week (" + ref + ")",
      "DESCRIPTION:Estimated week only. We confirm the exact dispatch date on WhatsApp. Order reference " + ref + ".",
      "END:VEVENT", "END:VCALENDAR"];
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n"));
  }

  function showPay(ref, amount, c, week) {
    var panel = $("#payPanel");
    $("#orderRef").textContent = ref;
    $("#ckRef").textContent = ref;
    var now = new Date();
    $("#ckDate").textContent = ("0" + now.getDate()).slice(-2) + " / " + ("0" + (now.getMonth() + 1)).slice(-2);
    $("#icsLink").href = makeIcs(ref, c, week);
    panel.classList.remove("play");
    vt(function () { panel.hidden = false; });
    panel.hidden = false;
    void panel.offsetWidth; panel.classList.add("play");
    setTimeout(function () { burst($(".confirm-art")); }, 1050);
    setCartBar();
    panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    panel.focus({ preventScroll: true });
  }

  function copyBtn(btn, text) {
    btn.addEventListener("click", function () {
      var t = typeof text === "function" ? text() : text;
      if (navigator.clipboard && t) navigator.clipboard.writeText(t).then(function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy"; }, 1800); });
    });
  }
  copyBtn($("#copyRef"), function () { return $("#orderRef").textContent; });

  /* ---------- adopt a tree ---------- */
  var A = cfg.adoptTree;
  // "Best value" = lowest price per guaranteed kg (computed, not a popularity claim)
  var perKg = A.tiers.map(function (t) { return (earlyBird ? t.earlyBird : t.price) / t.guaranteedKg; });
  var bestIdx = perKg.indexOf(Math.min.apply(null, perKg));
  $("#tierGrid").innerHTML = A.tiers.map(function (t, i) {
    var price = earlyBird ? t.earlyBird : t.price;
    var text = "Namaste! I'd like to adopt a tree for Season " + cfg.brand.season + ": " + t.name + " (" + inr(price) + (earlyBird ? ", early-bird" : "") + "). Please share the details.\nName:\nCity:";
    var href = waLink(text) || "#adopt";
    var best = i === bestIdx && A.tiers.length > 1;
    return '<article class="tier reveal' + (best ? " featured" : "") + '" style="--i:' + i + '">' +
      (best ? '<p class="badge">Best value <span class="circ">₹' + Math.round(perKg[i]) + '/kg<svg class="pen" viewBox="0 0 120 50" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M14 30C8 18 26 7 58 6C92 5 114 13 113 25C112 38 86 45 56 45C26 45 7 38 9 26C10 18 20 12 34 9"/></svg></span></p>' : "") +
      "<h3>" + esc(t.name) + "</h3>" +
      '<p class="tier-price">' + inr(price) + (earlyBird ? "<s>" + inr(t.price) + "</s>" : "") + "</p>" +
      '<p class="tier-kg">' + (earlyBird ? "Early-bird price until " + niceDate(w.earlyBirdAdoptCloses) + " · " : "") + "Guaranteed " + t.guaranteedKg + " kg · ₹" + Math.round(perKg[i]) + " per kg</p>" +
      "<ul>" + t.perks.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      '<a class="btn ' + (best ? "btn-gold" : "btn-ghost") + '" href="' + href + '"' + (href.charAt(0) === "#" ? "" : ' target="_blank" rel="noopener"') + ">Adopt on WhatsApp</a></article>";
  }).join("");
  $("#shortfallNote").textContent = "Only " + A.stockTrees + " trees are open for adoption this season. " + A.shortfallPromise + " Visits are optional; you arrange your own travel.";
  if ($("#faqShortfall")) $("#faqShortfall").textContent = A.shortfallPromise; // moved to policies.html#more

  /* ---------- gifting ---------- */
  var G = cfg.gifting;
  $$("[data-gift-min]").forEach(function (el) { el.textContent = G.minBoxes; });
  $$("[data-gift-lead]").forEach(function (el) { el.textContent = G.leadTimeDays; });
  $("#giftTiers").innerHTML = G.tiers.map(function (t) { return "<span>" + t.from + "+ boxes: " + inr(t.price) + " a box</span>"; }).join("");
  if (isSet(cfg.compliance.gstin)) $$("[data-gst-note]").forEach(function (el) { el.textContent = " with GST"; });
  var giftText = "Namaste! I'm interested in corporate/festive mango gifting.\nCompany:\nNumber of boxes (approx.):\nCities:\nPreferred dispatch date:\nBox size (3/5/10 kg):";
  var giftWa = waLink(giftText);
  if (giftWa) $("#giftWa").href = giftWa; else $("#giftWa").removeAttribute("target");
  var mail = cfg.links.corporateEnquiryEmail;
  if (isSet(mail)) $("#giftMail").href = "mailto:" + mail + "?subject=" + encodeURIComponent("Mango gifting enquiry: Season " + cfg.brand.season) + "&body=" + encodeURIComponent(giftText);
  else $("#giftMail").remove();

  /* ---------- waitlist ---------- */
  var wl = $("#waitlistBtn");
  if (isSet(cfg.links.waitlistFormUrl)) {
    wl.href = cfg.links.waitlistFormUrl;
    $("#waitlistHint").textContent = "Opens a short Google Form (name, city, WhatsApp number).";
  } else {
    var wlHref = waLink("Namaste! Please add me to the " + cfg.brand.name + " waitlist for Season " + cfg.brand.season + ".\nName:\nCity:");
    if (wlHref) wl.href = wlHref; else wl.removeAttribute("target");
    wl.textContent = "Join on WhatsApp";
    $("#waitlistHint").textContent = "Opens WhatsApp with a ready message. Reply STOP any time to leave.";
  }

  /* waitlist early-bird protection: built from config.earlyBird, shown only until its date (no countdown) */
  var EB = cfg.earlyBird, ebNote = $("#ebNote");
  if (EB && EB.prices && ebNote && today <= new Date(EB.until + "T23:59:59+05:30")) {
    var ebName = { "dash-5": "Dasheri 5 kg", "dash-10": "Dasheri 10 kg", "pass-3x5": "Season Pass" };
    var ebList = Object.keys(EB.prices).filter(function (id) { return productById[id]; }).map(function (id) {
      return (ebName[id] || productById[id].name) + " " + inr(EB.prices[id]) + " (regular " + inr(productById[id].price) + ")";
    });
    if (ebList.length) {
      ebNote.textContent = "Join by " + d(EB.until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) + " and you keep our pre-order prices for this season’s Delhi NCR orders: " + ebList.join(", ") + ". We check your waitlist date when we confirm your order.";
      ebNote.hidden = false;
    }
  }

  /* ---------- footer, FAQ, misc ---------- */
  var footWa = waLink("Namaste! I have a question about your mangoes.");
  if (footWa) $("#footWa").href = footWa; else $("#footWa").parentNode.remove();
  if (isSet(cfg.brand.email)) $("#footMail").href = "mailto:" + cfg.brand.email; else $("#footMail").parentNode.remove();
  if (isSet(cfg.brand.instagram)) $("#footIg").href = "https://instagram.com/" + cfg.brand.instagram.replace(/^@/, ""); else $("#footIg").parentNode.remove();
  if (!$("#footContact").children.length) $("#footContact").innerHTML = '<li class="fine">Contact details are being added before launch.</li>';
  if (isSet(cfg.contact.displayPhone)) { $$("[data-phone]").forEach(function (el) { el.textContent = cfg.contact.displayPhone; }); $("#phoneWrap").hidden = false; }
  $$("[data-area]").forEach(function (el) { el.textContent = cfg.contact.orchardArea; });
  var activeNames = activeCities.map(function (c) { return shortCity(c.name); });
  $("#faqCities").textContent = "This season: " + activeNames.join(", ") + ". Not on the list? Message us and we'll tell you honestly whether we can get a box to you in good condition.";
  var legal = [];
  var C = cfg.compliance;
  if (isSet(C.fssaiNumber)) legal.push("FSSAI Reg. No. " + C.fssaiNumber);
  if (isSet(C.gstin)) legal.push("GSTIN " + C.gstin);
  if (C.giAuthorisedUser && isSet(C.giAuthorisedUserNo)) legal.push("GI Authorised User (Malihabadi Dussehri): " + C.giAuthorisedUserNo);
  if (isSet(cfg.contact.businessAddress)) legal.push(cfg.contact.businessAddress);
  $("#legalLine").textContent = legal.join(" · ");
  $("#year").textContent = cfg.brand.season;

  /* ---------- referral hint ---------- */
  var RF = cfg.referral || {};
  if (RF.referrerCredit) $("#refShare").textContent = "Once your box arrives, you'll get your own referral code: friends get " + inr(RF.friendDiscount) + " off their first box, and you get " + inr(RF.referrerCredit) + " credit for each one (up to " + (RF.maxPerSeason || 5) + " a season).";
  if (RF.friendDiscount) $("#refHint").textContent = "A friend's code gives you " + inr(RF.friendDiscount) + " off your first box. We apply it when we confirm your order.";

  /* ---------- FAQ spray wording (driven by claims flags) ---------- */
  var CL = cfg.claims || {};
  if (CL.sprayLogInPlace) {
    $("#faqSpray").textContent = "No. We don't claim to be organic or pesticide-free. Like most orchards in Malihabad, ours is looked after with fertilisers and pest sprays during the year. We keep a written spray log for the trees we sell from (what was used, when, and the waiting period before harvest), and you can ask us for the record behind your batch." +
      (CL.residueTested ? " We have also had our fruit tested for pesticide residues by a lab." : "");
  }
  if (CL.residueTested && isSet(CL.residueReportUrl)) {
    var a = document.createElement("a"); a.href = CL.residueReportUrl; a.textContent = " See the residue test report."; a.target = "_blank"; a.rel = "noopener";
    $("#faqSpray").appendChild(a);
  }

  /* ---------- seller disclosure (Consumer Protection (E-Commerce) Rules, 2020) ---------- */
  var SL = cfg.seller || {}, GO = SL.grievanceOfficer || {}, parts = [];
  // Brand-to-legal-name link (corporate buyers): "Bagh-e-Malihabad is a brand of <proprietor> (proprietor)", from seller.legalName
  if (isSet(SL.legalName)) {
    var prop = SL.legalName.match(/^(.+?)\s*\(proprietor\b/i);
    parts.push("Seller: " + cfg.brand.name + " is a brand of " + (prop ? prop[1] + " (proprietor)" : SL.legalName));
  }
  var packerAddr = isSet(SL.address) ? SL.address : (isSet(cfg.contact.businessAddress) ? cfg.contact.businessAddress : "");
  if (packerAddr) parts.push("Packed & marketed by Bagh-e-Malihabad, " + packerAddr);
  var care = [SL.customerCareEmail, SL.customerCarePhone].filter(isSet);
  if (care.length) parts.push("Customer care: " + care.join(", "));
  if (isSet(GO.name)) parts.push(GO.designation + ": " + GO.name + [GO.email, GO.phone].filter(isSet).map(function (x) { return ", " + x; }).join("") + " (complaints acknowledged within 48 hours, resolved within one month)");
  parts.push("Country of origin: " + (SL.countryOfOrigin || "India"));
  var sellerLine = $("#sellerLine");
  sellerLine.textContent = parts.join(" · ") + " · ";
  var pl = document.createElement("a"); pl.href = "policies.html#seller"; pl.textContent = "Seller details, returns & refunds";
  sellerLine.appendChild(pl);

  /* ---------- partner orchards switch (claims register 2.1) ---------- */
  if (CL.partnerOrchards) {
    $$("[data-orchard-claim]").forEach(function (el) { el.textContent = el.getAttribute("data-orchard-partner"); });
  }

  if (isSet(cfg.brand.patriarchName)) $$("[data-patriarch]").forEach(function (el) { el.textContent = ", " + cfg.brand.patriarchName; });

  /* ---------- structured data (JSON-LD) from config ---------- */
  (function () {
    var site = (cfg.brand.siteUrl || "").replace(/\/$/, "");
    var org = { "@type": "Organization", "@id": site + "/#org", name: cfg.brand.name, alternateName: cfg.brand.nameHindi, slogan: "the orchard of Malihabad",
      description: (document.querySelector('meta[name="description"]') || {}).content || "", url: site + "/", logo: site + "/assets/brand/icon-app-512.png",
      address: { "@type": "PostalAddress", addressLocality: "Malihabad", addressRegion: "Uttar Pradesh", addressCountry: "IN" } };
    var same = [];
    if (isSet(cfg.brand.instagram)) same.push("https://instagram.com/" + cfg.brand.instagram.replace(/^@/, ""));
    if (same.length) org.sameAs = same;
    var avail = phase === "season" ? "https://schema.org/InStock" : (phase === "ended" ? "https://schema.org/OutOfStock" : "https://schema.org/PreOrder");
    var prods = groups.filter(function (g) { return g.variety !== "mixed"; }).map(function (g) {
      var v = varietyById[g.variety], prices = [];
      g.items.forEach(function (p) { prices.push(p.price); Object.keys(p.zonePrices || {}).forEach(function (k) { prices.push(p.zonePrices[k]); }); });
      return { "@type": "Product", name: v.name + " mangoes", description: v.notes, brand: { "@id": site + "/#org" }, countryOfOrigin: "IN",
        offers: { "@type": "AggregateOffer", priceCurrency: "INR", lowPrice: Math.min.apply(null, prices), highPrice: Math.max.apply(null, prices), offerCount: g.items.length, availability: avail, url: site + "/#order" } };
    });
    var faq = { "@type": "FAQPage", mainEntity: $$(".faq details").map(function (dt) {
      return { "@type": "Question", name: dt.querySelector("summary").textContent.trim(), acceptedAnswer: { "@type": "Answer", text: dt.querySelector(".faq-a").textContent.trim().replace(/\s+/g, " ") } };
    }) };
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": [org].concat(prods, [faq]) });
    document.head.appendChild(s);
  })();

  /* ---------- reveals: one-shot, time-based (IntersectionObserver adds .in once, then forgets the element).
     Never tied to scroll position, so nothing is left half-faded when you stop scrolling. ---------- */
  if (matchMedia("(max-width: 640px)").matches) $$(".gift-art.reveal:not(.photo)").forEach(function (el) { el.classList.remove("reveal"); });
  var reveals = $$(".reveal");
  if (!reduceMotion && "IntersectionObserver" in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        // In a swipeable row (variety panels, adopt tiers on phones) the off-screen cards reveal with the first one,
        // so the peeking card is never left blank.
        var group = en.target.closest(".variety-grid, .tier-grid");
        (group ? $$(".reveal", group) : [en.target]).forEach(function (el) { el.classList.add("in"); ro.unobserve(el); });
      });
    }, { threshold: .15, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
    var calEl = $(".calendar");
    var co = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { calEl.classList.add("grown"); co.disconnect(); } }, { threshold: .3 });
    co.observe(calEl);
    // the hand tick on the carbide promise draws once, when the promises come into view
    var pl = $(".promise-list");
    if (pl) { var po = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { pl.classList.add("in"); po.disconnect(); } }, { threshold: .5 }); po.observe(pl); }
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
    if ($(".promise-list")) $(".promise-list").classList.add("in");
    $(".calendar").classList.add("grown");
  }

  /* ---------- street-light night: one rAF-throttled scroll handler computes progress p and writes transform/opacity
     straight onto ~14 composited elements (no inherited custom property, so no page-wide style recalc).
     p uses stable lengths (section minus sticky stage, both in svh) and ignores toolbar-sized height changes,
     so the story does not jump when a phone's address bar shows or hides. ---------- */
  var night = $(".night");
  if (night && !reduceMotion) {
    var ticking = false, active = false, lastP = -1, resolved = false, dist = 1, vw = 0, vh = 0, gScale = 1;
    var stage = $(".night-stage", night), groundEl = $(".n-ground", night);
    var nLight = $(".n-light", night), nLamp = $(".n-lamp", night), nPost = $(".n-post", night);
    var nFar = $(".n-l-far", night), nGlow = $(".n-l-glow", night), nDrop = $(".n-drop", night);
    var nNear = $(".n-l-near", night);
    var nLines = $$(".n-line", night).map(function (el) { return [el, parseFloat(el.style.getPropertyValue("--a")) || 0, parseFloat(el.style.getPropertyValue("--b")) || 2]; });
    var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var measure = function () { dist = Math.max(1, night.offsetHeight - stage.offsetHeight); gScale = (groundEl.offsetHeight || 240) / 240; vw = innerWidth; vh = innerHeight; };
    var render = function (p) {
      var ty = ((.5 - p) * 36).toFixed(1) + "px", i, k, L, inn, out;
      nLight.style.transform = "translate(0," + ty + ") scaleX(" + (.6 + p * .4).toFixed(4) + ")";
      nLight.style.opacity = (.45 + p * .55).toFixed(3);
      nLamp.style.transform = nPost.style.transform = "translate(0," + ty + ")"; // 2D: layers come only from .near (will-change)
      nFar.style.transform = "translate(0," + ((1 - p) * 10).toFixed(1) + "px)";
      k = clamp01((p - .05) * 2.5); // the row rises into place over the first part of the story (one layer, transform only)
      nNear.style.transform = "translate(0," + ((1 - k) * 24 * gScale + (1 - p) * 20).toFixed(1) + "px)";
      k = clamp01((p - .7) * 3.4); // the horizon light spreads out from the centre and brightens (one layer)
      nGlow.style.transform = "scaleX(" + k.toFixed(4) + ")";
      nGlow.style.opacity = clamp01((p - .72) * 3.6).toFixed(3);
      k = clamp01((p - .84) * 6.25);
      nDrop.style.transform = "translateY(" + (k * k * 150).toFixed(1) + "px) rotate(" + (k * 220).toFixed(1) + "deg)";
      // the payoff, with hysteresis: on at 0.92, off only below 0.86 (no flicker when resting near the threshold)
      if (!resolved && p >= .92) resolved = true; else if (resolved && p < .86) resolved = false;
      night.classList.toggle("resolved", resolved);
      night.classList.toggle("lines-live", !resolved && p > 0 && p < 1); // promote the story lines only while they animate
      for (i = 0; i < nLines.length; i++) {
        L = nLines[i];
        if (resolved) { L[0].style.opacity = "1"; L[0].style.transform = "none"; continue; }
        inn = clamp01((p - L[1]) * 8); out = clamp01((p - L[2]) * 8);
        L[0].style.opacity = (inn * (1 - out * .42)).toFixed(3);
        L[0].style.transform = "translateY(" + ((1 - inn) * 16).toFixed(1) + "px)"; // 2D: text is not given its own layer
      }
    };
    var setP = function () {
      ticking = false;
      var p = clamp01(-night.getBoundingClientRect().top / dist);
      if (Math.abs(p - lastP) < .0004) return;
      lastP = p; render(p);
    };
    var onScroll = function () { if (active && !ticking) { ticking = true; requestAnimationFrame(setP); } };
    var onResize = function () {
      // a toolbar showing/hiding changes only the height, by < 160 px: keep the old lengths so p does not jump
      if (innerWidth === vw && Math.abs(innerHeight - vh) < 160) return;
      measure(); lastP = -1; onScroll();
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        active = en[0].isIntersecting; if (active) onScroll();
        // the lamp flickers once, the first time the story comes into view
        if (active && !night.classList.contains("lit") && en[0].intersectionRatio > 0) setTimeout(function () { night.classList.add("lit"); }, 250);
      }, { rootMargin: "100px 0px", threshold: [0, .2] }).observe(night);
      // promote the moving layers one viewport before entry; release them after exit
      new IntersectionObserver(function (en) { night.classList.toggle("near", en[0].isIntersecting); }, { rootMargin: "50% 0px" }).observe(night);
    } else active = true;
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    night.classList.add("staged");
    measure(); lastP = -1; setP();
    window.__bmNight = function () { return { p: lastP, resolved: resolved, dist: dist }; };
  }
  /* ---------- header: gains a hairline once you scroll past the top (sentinel, no scroll handler; its height never changes) ---------- */
  var header = $(".site-header"), sentinel = document.createElement("div");
  sentinel.className = "top-sentinel"; sentinel.setAttribute("aria-hidden", "true");
  document.body.insertBefore(sentinel, document.body.firstChild);
  if ("IntersectionObserver" in window && header) {
    new IntersectionObserver(function (en) { header.classList.toggle("scrolled", !en[0].isIntersecting); }).observe(sentinel);
  }

  /* ---------- magnetic hover on primary buttons (precise pointers only) ---------- */
  if (finePointer && !reduceMotion) {
    $$(".btn-gold, .btn-wa, .nav .btn").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5) * 8 + "px");
        b.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5) * 8 + "px");
      });
      b.addEventListener("pointerleave", function () { b.style.removeProperty("--mx"); b.style.removeProperty("--my"); });
    });
  }

  /* ================= Build 4 effects. Transform/opacity only; every rAF loop stops when idle, off-screen or the tab is hidden ================= */
  var loops = window.__bmLoops = {};
  function loop(name, step) { // calls step(now) every frame until it returns false
    if (loops[name]) return;
    loops[name] = true;
    requestAnimationFrame(function f(now) { if (document.hidden || step(now) === false) { delete loops[name]; return; } requestAnimationFrame(f); });
  }
  var heroEl = $(".hero"), heroOn = true;
  if (heroEl && "IntersectionObserver" in window) new IntersectionObserver(function (en) { heroOn = en[0].isIntersecting; }).observe(heroEl);
  // The CSS 3D carton needs ~15 compositor layers; drop them once the hero is well off screen (rebuilt a fifth of a screen before it returns)
  if (heroEl && "IntersectionObserver" in window && $("#boxStage")) new IntersectionObserver(function (en) { $("#boxStage").classList.toggle("box-off", !en[0].isIntersecting); }, { rootMargin: "20% 0px" }).observe(heroEl);

  /* 1. the carton: pointer tilt (desktop), scroll tilt (phones, no gyroscope), drag/swipe spin with inertia and a spring back */
  var box = $("#box3d"), stage = $("#boxStage");
  if (box && stage && !reduceMotion) {
    var cur = { x: 0, y: 0 }, tgt = { x: 0, y: 0 }, spin = 0, vel = 0, drag = null, SPIN = 40; // ±40° drag (tested: no corner leaves the panel)
    var boxStep = function () {
      cur.x += (tgt.x - cur.x) * .09; cur.y += (tgt.y - cur.y) * .09;
      if (!drag) { vel += -spin * .05; vel *= .87; spin = Math.max(-SPIN, Math.min(SPIN, spin + vel)); }
      box.style.transform = "rotateX(" + (cur.x - 13).toFixed(2) + "deg) rotateY(" + (cur.y + spin - 15).toFixed(2) + "deg)";
      return !!drag || Math.abs(tgt.x - cur.x) + Math.abs(tgt.y - cur.y) + Math.abs(spin) + Math.abs(vel) > .03;
    };
    var kick = function () { if (heroOn) loop("box", boxStep); };
    var clamp1 = function (v) { return Math.max(-1, Math.min(1, v)); };
    if (finePointer && !mqMobile.matches) {
      heroEl.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect();
        tgt.y = clamp1((e.clientX - r.left - r.width / 2) / r.width) * 12;
        tgt.x = -clamp1((e.clientY - r.top - r.height / 2) / r.height) * 9;
        kick();
      });
      heroEl.addEventListener("pointerleave", function () { tgt.x = tgt.y = 0; kick(); });
    } else addEventListener("scroll", function () {
      if (!heroOn) return;
      var t = Math.min(1, scrollY / (heroEl.offsetHeight || 1));
      tgt.x = t * 10; tgt.y = -t * 10; kick();
    }, { passive: true });
    stage.addEventListener("pointerdown", function (e) { drag = { last: e.clientX }; vel = 0; kick(); });
    addEventListener("pointermove", function (e) { if (!drag) return; var dx = e.clientX - drag.last; drag.last = e.clientX; spin = Math.max(-SPIN, Math.min(SPIN, spin + dx * .5)); vel = dx * .5; }, { passive: true });
    var endDrag = function () { if (drag) { drag = null; kick(); } };
    addEventListener("pointerup", endDrag); addEventListener("pointercancel", endDrag);
    stage.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault(); vel += e.key === "ArrowLeft" ? -10 : 10; kick();
    });
  }
  idle(function () {
  /* 3. night: fireflies drifting in the lamp light and a few twinkling stars (one small canvas, only while the story is on screen) */
  var fxc = $(".n-fx");
  if (fxc && night && !reduceMotion && fxc.getContext && "IntersectionObserver" in window) {
    var g2 = fxc.getContext("2d"), FW = 0, FH = 0, flies = [], twinkle = [], nightOn = false;
    var dot = document.createElement("canvas"), dg; dot.width = dot.height = 12; dg = dot.getContext("2d"); // one soft-dot sprite
    var grd = dg.createRadialGradient(6, 6, 0, 6, 6, 6); grd.addColorStop(0, "rgba(255,206,130,1)"); grd.addColorStop(.35, "rgba(255,196,107,.75)"); grd.addColorStop(1, "rgba(255,196,107,0)");
    dg.fillStyle = grd; dg.fillRect(0, 0, 12, 12); window.__bmFlies = function () { return flies; };
    var sizeFx = function () {
      var s = fxc.getBoundingClientRect(), b = $(".n-bulb").getBoundingClientRect();
      FW = fxc.width = Math.round(s.width); FH = fxc.height = Math.round(s.height);
      var lx = b.left - s.left, ly = b.top - s.top, i, k, x, y, pad = 44;
      var txt = $$(".night .n-line").map(function (e) { var r = e.getBoundingClientRect(); return [r.left - s.left - pad, r.top - s.top - pad, r.right - s.left + pad, r.bottom - s.top + pad]; });
      var inText = function (x, y) { return txt.some(function (r) { return x > r[0] && x < r[2] && y > r[1] && y < r[3]; }); };
      flies = []; twinkle = [];
      for (k = 0; k < 400 && flies.length < 5; k++) { // in the lamp light, never over the words
        x = lx + 10 + Math.random() * Math.min(FW * .8, 760); y = ly + 40 + Math.random() * FH * .62;
        if (x > 8 && x < FW - 8 && y < FH - 40 && !inText(x, y)) flies.push({ x: x, y: y, a: Math.random() * 6.28, s: .3 + Math.random() * .4 });
      }
      for (i = 0; i < 6; i++) twinkle.push({ x: Math.random() * FW, y: Math.random() * FH * .4, a: Math.random() * 6.28 });
    };
    var drawFx = function (now) {
      if (!nightOn) { g2.clearRect(0, 0, FW, FH); return false; }
      var t = now / 1000, i, f, x, y, al;
      g2.clearRect(0, 0, FW, FH);
      for (i = 0; i < flies.length; i++) {
        f = flies[i]; x = f.x + Math.sin(t * f.s + f.a) * 26; y = f.y + Math.cos(t * f.s * .8 + f.a) * 18; al = .45 + .45 * Math.sin(t * 1.7 + f.a);
        g2.globalAlpha = al; g2.drawImage(dot, x - 6, y - 6);
      }
      g2.fillStyle = "#E8E4D8";
      for (i = 0; i < twinkle.length; i++) { f = twinkle[i]; g2.globalAlpha = .2 + .6 * (.5 + .5 * Math.sin(t * 1.3 + f.a)); g2.fillRect(f.x, f.y, 1.8, 1.8); }
      g2.globalAlpha = 1;
    };
    var fxTimer = 0;
    new IntersectionObserver(function (en) {
      nightOn = en[0].isIntersecting; clearTimeout(fxTimer);
      if (nightOn) fxTimer = setTimeout(function () { idle(function () { if (nightOn) { if (!FW) sizeFx(); loop("night", drawFx); } }); }, 300);
    }).observe(night);
    addEventListener("resize", function () { FW = 0; if (nightOn) sizeFx(); }, { passive: true });
    document.addEventListener("visibilitychange", function () { if (!document.hidden && nightOn) loop("night", drawFx); });
  }

  /* 2. the mango journey, part two: it falls into the little carton beside "Build your box" as you scroll in */
  var dropM = $(".drop-m"), orderH = $(".order-title");
  if (dropM && orderH && !reduceMotion && "IntersectionObserver" in window) {
    var dropOn = false, dTick = false, orderSec = $("#order");
    var dropH = function () { var b = dropM.parentNode.getBoundingClientRect(); return Math.max(40, b.top - orderSec.getBoundingClientRect().top - 24); };
    var dropUpd = function () {
      dTick = false;
      var vh = innerHeight, p = Math.max(0, Math.min(1, (vh * .95 - orderH.getBoundingClientRect().top) / (vh * .6)));
      // phones: a longer fall from above; desktop: only from the top of the order band, so it never crosses the calendar
      var y = mqMobile.matches ? (-90 + 60 * p + 30 * p * p) * vh / 100 : -dropH() * (1 - p * p);
      dropM.style.transform = "translate3d(0," + y.toFixed(1) + "px,0) rotate(" + ((1 - p) * -260).toFixed(1) + "deg)";
      dropM.style.opacity = Math.min(1, p * 10).toFixed(2);
    };
    new IntersectionObserver(function (en) { dropOn = en[0].isIntersecting; if (dropOn) dropUpd(); }, { rootMargin: "0px 0px 25% 0px" }).observe(orderH);
    addEventListener("scroll", function () { if (dropOn && !dTick) { dTick = true; requestAnimationFrame(dropUpd); } }, { passive: true });
    dropUpd();
  }

  /* 5. variety panels: the mango lifts on hover (CSS); a tap pulse on touch */
  if (!reduceMotion && !finePointer) $$(".v-card").forEach(function (c) {
    c.addEventListener("click", function (e) {
      if (e.target.closest("button, a")) return;
      c.classList.remove("tap"); void c.offsetWidth; c.classList.add("tap");
    });
  });

  /* 7. colour bands wipe in as they arrive */
  if (!reduceMotion && "IntersectionObserver" in window) {
    var wo = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("wiped"); wo.unobserve(e.target); } }); }, { rootMargin: "0px 0px 30% 0px" });
    $$(".wipe").forEach(function (sct) { wo.observe(sct); });
  }

  });

  /* 6. order confirmation: a short burst of mango leaves and a few mangoes (canvas, ~1.2 s, then removed) */
  function burst(el) {
    if (reduceMotion || !el || !el.getBoundingClientRect().width) return;
    var c = document.createElement("canvas"), g = c.getContext && c.getContext("2d");
    if (!g) return;
    c.className = "burst"; c.setAttribute("aria-hidden", "true");
    var r = el.getBoundingClientRect(); // the canvas is the art card itself, so leaves never cover the header or heading
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); el.appendChild(c); g.scale(dpr, dpr);
    var ox = r.width / 2, oy = r.height * .5, ps = [], t0 = performance.now(), i;
    var done = function () { if (c.parentNode) c.parentNode.removeChild(c); };
    setTimeout(done, 1600);
    for (i = 0; i < 30; i++) {
      var a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 3 + Math.random() * 4.5;
      ps.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.3, vr: (Math.random() - .5) * .3, m: i % 5 === 0, c: i % 2 ? "#0B6E3F" : "#1E9E5A" });
    }
    loop("burst", function (now) {
      var k = (now - t0) / 1200;
      g.clearRect(0, 0, r.width, r.height);
      if (k >= 1) { done(); return false; }
      g.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
      ps.forEach(function (p) {
        p.vy += .2; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.m ? "#FFB21A" : p.c;
        g.beginPath(); if (p.m) g.ellipse(0, 0, 6, 8, 0, 0, 6.283); else g.ellipse(0, 0, 9, 3.6, 0, 0, 6.283); g.fill(); g.restore();
      });
    });
  }
})();
