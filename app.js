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

  /* ---------- preview: one quiet line under the order heading (static in HTML; removed when previewMode is off) ---------- */
  if (!cfg.previewMode && $("#previewLine")) $("#previewLine").remove();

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
  if (BW && isSet(BW.text) && BW.date && !BW.sample) { // only a real, dated line from the family
    $("#baghText").textContent = BW.text;
    if (BW.date) { $("#baghDate").textContent = d(BW.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); $("#baghDate").setAttribute("datetime", BW.date); }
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
  /* Order phase: ONE config value (cfg.orderPhase) drives the status line, the text under Send,
     the WhatsApp message and the confirmation steps. No dates are promised in "reserve". */
  var OP = { reserve: 1, preorder: 1, closed: 1 }[cfg.orderPhase] ? cfg.orderPhase : "reserve";
  var RH = cfg.replyHours || { within: 3, from: "9 am", to: "9 pm", nextDayBy: "10 am" };
  var replyWindow = "within " + RH.within + " hours (" + RH.from + " to " + RH.to + ")";
  var PH = {
    reserve: {
      status: "Reservations for Season " + cfg.brand.season + " are open. Reserve now, pay nothing yet. We'll confirm your price and dispatch week on WhatsApp before you pay.",
      short: "Reservations for " + cfg.brand.season + " are open. Pay nothing until we confirm on WhatsApp.",
      label: "Reserve", kind: "reservation",
      fine: "Nothing is charged here. This sends a free reservation on WhatsApp. You pay only after we confirm the price and dispatch week.",
      confirm: "Your reservation now, then the final price and dispatch week on WhatsApp before you pay",
      pay: "In full, only after that confirmation. Cancel up to 7 days before dispatch for a full refund."
    },
    preorder: {
      status: "Pre-order now. We confirm availability and your dispatch week on WhatsApp " + replyWindow + ". Then you pay in full.",
      short: "Pre-orders for " + cfg.brand.season + " are open. Pay only after we confirm on WhatsApp.",
      label: "Pre-order", kind: phase === "season" ? "order" : "pre-order",
      fine: "Nothing is charged here. This sends your " + (phase === "season" ? "order" : "pre-order") + " on WhatsApp. You pay in full only after we confirm availability and your dispatch week.",
      confirm: "Availability and your dispatch week, " + replyWindow,
      pay: "In full, only after that confirmation. Cancel up to 7 days before dispatch for a full refund."
    },
    closed: {
      status: "Orders for Season " + cfg.brand.season + " are closed. Join the waitlist and we'll message you when orders open.",
      short: "Orders for " + cfg.brand.season + " are closed. Join the waitlist.",
      label: "Waitlist", kind: "order", fine: "", confirm: "", pay: ""
    }
  }[OP];
  var statusText = phase === "ended" ? "Season " + cfg.brand.season + " has ended. Join the waitlist for next summer." : PH.status;
  // hero: one short, quiet line (build 7.1); the order section keeps the full rule
  $$("[data-season-status]").forEach(function (el) { el.textContent = phase === "ended" ? statusText : PH.short; });
  var orderStatus = $("[data-order-status]");
  if (orderStatus) orderStatus.textContent = statusText + (OP === "closed" ? "" : " Boxes are limited by what our trees give.");
  $$("[data-order-label]").forEach(function (el) { el.textContent = PH.label; });
  if (PH.fine) $("#sendFine").textContent = PH.fine;
  if (PH.confirm) { $("#stepConfirm").textContent = PH.confirm; $("#stepPay").textContent = PH.pay; }

  /* ---------- variety silhouettes: flat, variety-true symbols defined once in index.html (#m-dasheri …) ---------- */
  function silhouette(v, cls) {
    var id = document.getElementById("m-" + v.id) ? v.id : "dasheri";
    return '<svg class="' + (cls || "v-sil") + '" viewBox="0 0 120 150" aria-hidden="true" focusable="false"><use href="#m-' + id + '"/></svg>';
  }
  var sellable = {};
  cfg.products.forEach(function (p) { if (p.variety !== "mixed") sellable[p.variety] = true; });

  /* ---------- varieties ---------- */
  var major = cfg.varieties.filter(function (v) { return sellable[v.id]; });
  var minor = cfg.varieties.filter(function (v) { return !sellable[v.id]; });
  // One neutral card per variety: the fruit, its window in plain words, two sentences, and a way to choose it.
  $("#varietyGrid").innerHTML = major.map(function (v, i) {
    return '<article class="v-card reveal" data-variety="' + v.id + '" style="--accent:' + v.accent + ";--i:" + i + '">' +
      '<div class="v-art">' + silhouette(v) + "</div>" +
      "<h3>" + esc(v.name) + "</h3>" +
      '<p class="v-window">Usually ripe ' + niceDate(v.window[0]) + " to " + niceDate(v.window[1]) + "</p>" +
      '<p class="v-desc">' + esc(v.notes) + "</p>" +
      '<div class="v-foot"><button type="button" class="btn btn-sm btn-ghost v-choose" data-choose="' + v.id + '">Choose ' + esc(v.name.replace("Malihabadi ", "")) + ' <span aria-hidden="true">→</span></button></div>' +
      "</article>";
  }).join("");
  $("#varietyMinor").innerHTML = minor.length ? '<p class="minor-title">Also from our orchard, not shipped in 2027</p><div class="minor-row">' + minor.map(function (v) {
    return '<article class="v-mini" data-variety="' + v.id + '" style="--accent:' + v.accent + '">' + silhouette(v, "v-sil-sm") +
      "<div><h3>" + esc(v.name) + "</h3><p>" + esc(v.notes) + "</p></div></article>";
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
    scrub.setAttribute("aria-valuetext", label);
    ripeOut.innerHTML = ripe.length
      ? "On <b>" + label + "</b> you'd get: " + ripe.map(function (v) { return esc(v.name.replace("Malihabadi ", "")) + (sellable[v.id] ? "" : " (orchard only)"); }).join(", ")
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

  // the product picture carries the chosen box size
  function sizeArt(card) {
    var row = $(".p-item:not([hidden])", card), art = $(".pv-art", card), p = row && productById[row.getAttribute("data-id")];
    if (!art || !p) return;
    art.setAttribute("data-kg", p.variety === "mixed" ? "3 × 5 kg" : p.kg + " kg");
  }
  $$(".pv", productList).forEach(function (c) { sizeArt(c); });


  // size toggle
  productList.addEventListener("change", function (e) {
    if (!e.target.matches(".seg input")) return;
    var card = e.target.closest(".pv");
    $$(".p-item", card).forEach(function (row) { row.hidden = row.getAttribute("data-id") !== e.target.value; });
    sizeArt(card);
  });

  productList.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-act]");
    if (!btn) return;
    var row = btn.closest(".p-item"), id = row.getAttribute("data-id");
    var p = productById[id];
    var max = Math.min(p.maxPerOrder || 10, p.stock || 0);
    qty[id] = Math.max(0, Math.min(max, qty[id] + (btn.getAttribute("data-act") === "inc" ? 1 : -1)));
    var out = row.querySelector("output");
    out.textContent = qty[id];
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
  var cityShort = function (c) { return c.short || shortCity(c.name); };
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
  // Lowest delivered price across the active cities: shown as "from ₹X" until a city is chosen (no price jump later)
  function minPrice(p) {
    var ps = activeCities.map(function (c) { return priceFor(p, c); }).filter(function (x) { return x !== undefined; });
    return ps.length ? Math.min.apply(null, ps) : p.price;
  }
  function refreshPrices() {
    var city = cityById(citySel.value);
    cfg.products.forEach(function (p) {
      var row = productList.querySelector('.p-item[data-id="' + p.id + '"]');
      if (!row) return;
      var price = city ? priceFor(p, city) : minPrice(p), out = !p.stock || p.stock <= 0;
      var na = price === undefined;
      row.classList.toggle("is-na", na);
      row.classList.toggle("no-city", !city);
      var priceEl = row.querySelector(".p-price"), now = na ? "" : (city ? "" : "from ") + inr(price);
      priceEl.textContent = now;
      row.querySelector(".p-unit").textContent = na ? "" : (city ? "" : "from ") + unitPrice(price, p.kg);
      row.querySelector(".p-zone").textContent = na ? "" : (city ? "Delivered to " + cityShort(city) : "Choose your city for your delivered price");
      var naEl = row.querySelector(".p-na");
      naEl.hidden = !na;
      if (!na) naEl.textContent = "";
      else if (p.variety === "mixed") {
        var ask = waLink("Namaste! Is the Season Pass available in " + cityShort(city) + "?");
        naEl.innerHTML = "Delhi NCR only this season. " + (ask ? '<a href="' + esc(ask) + '" target="_blank" rel="noopener">Ask us on WhatsApp for your city</a>' : "Ask us on WhatsApp for your city");
      } else naEl.textContent = "Not delivered to " + cityShort(city) + " this season.";
      if (na && qty[p.id]) { qty[p.id] = 0; row.querySelector("output").textContent = 0; }
      row.querySelector('[data-act="inc"]').disabled = !city || na || out || qty[p.id] >= Math.min(p.maxPerOrder || 10, p.stock || 0);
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

  /* gift: recipient fields (required while ticked), card counter, address label */
  function syncGift() {
    var on = $("#f-gift").checked;
    $("#giftNoteWrap").hidden = !on;
    $("#f-rname").required = on; $("#f-rphone").required = on;
    $("#f-address-label").textContent = on ? "Recipient's delivery address" : "Delivery address";
    if (!on) ["#f-rname", "#f-rphone"].forEach(function (s) { $(s).removeAttribute("aria-invalid"); showMsg($(s), ""); });
  }
  $("#f-gift").addEventListener("change", function () { syncGift(); syncReady(); });
  var gn = $("#f-giftnote");
  gn.addEventListener("input", function () { $("#f-giftnote-count").textContent = gn.value.length + " / 200"; });

  /* preferred delivery: only weeks inside the chosen varieties' season; hidden for a Season-Pass-only order */
  var WEEKS = [["Last week of May", "05-25"], ["First week of June", "06-01"], ["Second week of June", "06-08"], ["Third week of June", "06-15"],
    ["Last week of June", "06-22"], ["First week of July", "07-01"], ["Second week of July", "07-08"], ["Third week of July", "07-15"]];
  var weekStart = function (label) { var w = WEEKS.filter(function (x) { return x[0] === label; })[0]; return w ? d(cfg.brand.season + "-" + w[1]) : null; };
  function syncWeeks(c) {
    var sel = $("#f-week"), ids = {};
    c.lines.forEach(function (l) { if (l.p.variety !== "mixed") ids[l.p.variety] = 1; });
    var passOnly = c.lines.length > 0 && !Object.keys(ids).length;
    $("#weekField").hidden = passOnly;
    var vs = Object.keys(ids).length ? Object.keys(ids) : Object.keys(sellable);
    var s0 = Math.min.apply(null, vs.map(function (id) { return d(varietyById[id].window[0]).getTime(); }));
    var e0 = Math.max.apply(null, vs.map(function (id) { return d(varietyById[id].window[1]).getTime(); }));
    var opts = ["Earliest available"].concat(WEEKS.filter(function (w) { var st = weekStart(w[0]).getTime(); return st + 7 * DAY > s0 && st <= e0; }).map(function (w) { return w[0]; }));
    var have = $$("option", sel).map(function (o) { return o.value; });
    if (have.join("|") === opts.join("|")) return;
    var keep = sel.value;
    sel.innerHTML = opts.map(function (o) { return "<option>" + esc(o) + "</option>"; }).join("");
    sel.value = opts.indexOf(keep) >= 0 ? keep : opts[0];
  }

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
    $("#cartTotalVis").textContent = inr(c.total);
    $("#cartTotalLive").textContent = boxesCount ? boxesCount + (boxesCount === 1 ? " box, " : " boxes, ") + "total " + inr(c.total) : "";
    setCartBar();
    syncWeeks(c);
    if (typeof syncReady === "function" && errBoxReady()) $("#formError").hidden = true;
  }

  /* ---------- sticky cart bar + drawer (mobile) ---------- */
  var orderInView = false, summaryInView = false;
  var mqMobile = window.matchMedia("(max-width: 959px)");
  var summaryEl = $("#summary"), summaryHome = $("#summaryHome"), drawer = $("#cartDrawer");
  function setCartBar() {
    var show = mqMobile.matches && orderInView && !summaryInView && boxesCount > 0 && !drawer.open && $("#payPanel").hidden;
    if (show) cartBar.hidden = false;
    else cartBar.hidden = true;
    document.body.classList.toggle("has-cart-bar", show);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { orderInView = en[0].isIntersecting; setCartBar(); }, { rootMargin: "0px 0px -20% 0px" }).observe($("#order"));
    // "reached": in view OR already scrolled past (above the viewport), so the bar never flashes back below it
    new IntersectionObserver(function (en) { summaryInView = en[0].isIntersecting || en[0].boundingClientRect.top < 0; setCartBar(); }, { threshold: .25 }).observe(summaryHome);
  }
  (mqMobile.addEventListener ? mqMobile.addEventListener.bind(mqMobile, "change") : mqMobile.addListener.bind(mqMobile))(function () { if (drawer.open) closeDrawer(); setCartBar(); });

  function vt(fn) { // the confirmation panel fades in (part of the confirmation moment); a skipped transition is not an error
    if (!document.startViewTransition || reduceMotion) return fn();
    var t = document.startViewTransition(fn), quiet = function () {};
    if (t) { if (t.ready) t.ready.catch(quiet); if (t.finished) t.finished.catch(quiet); if (t.updateCallbackDone) t.updateCallbackDone.catch(quiet); }
  }
  /* Is the delivery form complete? (checked quietly: no error marks) */
  function formReady() { return activeFields().every(function (el) { return !fieldErr(el); }); }
  function errBoxReady() { return formReady() && calc().lines.length > 0; }
  function syncReady() {
    var ready = formReady(), go = $("#cartGo");
    go.classList.toggle("ready", ready);
    go.firstChild.nodeValue = ready ? "Review & send " : "Review ";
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
    var inc = card.querySelector(".p-item:not([hidden]) [data-act=inc]:not([disabled])") || (!citySel.value && $("input", chips));
    setTimeout(function () { (inc || card).focus({ preventScroll: true }); }, reduceMotion ? 0 : 450);
  });

  refreshPrices();
  if (citySel.value) citySel.dispatchEvent(new Event("change")); else update();
  syncCityField();
  pricesReady = true;

  /* validation + submit: inline messages next to each field, cleared as soon as the field is fixed */
  var form = $("#orderForm"), errBox = $("#formError");
  form.addEventListener("focusin", function () { if (deskMode()) loadQr(); }, { once: true });
  $$("input, select, textarea", form).forEach(function (el) {
    el.addEventListener("blur", function () { if (el.value && isChecked(el)) fieldOk(el); });
    el.addEventListener("input", function () {
      if (el.getAttribute("aria-invalid") === "true") fieldOk(el);
      if (el.name === "pin" && /^[1-9]\d{5}$/.test(el.value.trim())) pinWarn();
      syncReady();
      if (errBoxReady()) errBox.hidden = true;
    });
  });
  citySel.addEventListener("change", function () { if (citySel.getAttribute("aria-invalid") === "true") fieldOk(citySel); if ($("#f-pin").value) pinWarn(); });
  citySel.addEventListener("blur", syncCityField);
  syncGift();
  syncReady();

  function makeRef() {
    var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", r = "";
    for (var i = 0; i < 4; i++) r += chars[Math.floor(Math.random() * chars.length)];
    var t = new Date(), y = String(t.getFullYear()).slice(2), m = ("0" + (t.getMonth() + 1)).slice(-2), dd = ("0" + t.getDate()).slice(-2);
    return "BM-" + y + m + dd + "-" + r;
  }

  /* field rules (F1) */
  function normPhone(v) {
    var x = String(v || "").replace(/\D/g, "");
    if (x.length === 12 && x.slice(0, 2) === "91") x = x.slice(2);
    else if (x.length === 11 && x.charAt(0) === "0") x = x.slice(1);
    return /^[6-9]\d{9}$/.test(x) ? x : null;
  }
  function fmtPhone(x) { return "+91 " + x.slice(0, 5) + " " + x.slice(5); }
  function fieldMsg(n) { return ({
    name: "Please enter your name.", phone: "Enter a 10-digit Indian mobile number.", city: "Choose your delivery city.",
    rname: "Please enter the recipient's name.", rphone: "Enter the recipient's 10-digit mobile number.",
    address: "Add house/flat number, building and street.", pin: "PIN codes have 6 digits."
  })[n]; }
  function fieldErr(el) {
    var v = el.value.trim(), n = el.name;
    if (n === "name" || n === "rname" || n === "city") return v ? "" : fieldMsg(n);
    if (n === "phone" || n === "rphone") return normPhone(v) ? "" : fieldMsg(n);
    if (n === "address") return v.length >= 15 && /\d/.test(v) ? "" : fieldMsg("address");
    if (n === "pin") return /^[1-9]\d{5}$/.test(v) ? "" : fieldMsg("pin");
    return "";
  }
  function activeFields() {
    var a = ["#f-name", "#f-phone", "#f-city"];
    if ($("#f-gift").checked) a.push("#f-rname", "#f-rphone");
    return a.concat(["#f-address", "#f-pin"]).map(function (x) { return $(x); });
  }
  function isChecked(el) { return !!document.getElementById(el.id + "-msg"); }
  function showMsg(el, text, warn) {
    var m = document.getElementById(el.id + "-msg");
    if (!m) return;
    m.textContent = text; m.classList.toggle("warn", !!warn);
  }
  function fieldOk(el) {
    var err = fieldErr(el);
    el.setAttribute("aria-invalid", err ? "true" : "false");
    showMsg(el, err);
    if (!err && el.name === "pin") pinWarn();
    return !err;
  }
  // PIN vs city: a soft check (some suburbs are edge cases). Shown inline; the first Send asks once to check it.
  function pinMatches(pin, c) { return !c || !c.pins || !c.pins.length || c.pins.some(function (pre) { return pin.indexOf(pre) === 0; }); }
  function pinWarn() {
    var el = $("#f-pin"), v = el.value.trim(), c = cityById(citySel.value);
    if (!/^[1-9]\d{5}$/.test(v)) return true;
    if (c && !pinMatches(v, c)) { showMsg(el, "This PIN looks outside " + cityShort(c) + ". Check the city or PIN.", true); return false; }
    showMsg(el, "");
    return true;
  }
  var pinAck = "";

  /* reference: kept for the session (resends and reloads reuse it); last order kept on this device for 30 days */
  var sess = {
    get: function () { try { return JSON.parse(sessionStorage.getItem("bm-order") || "null"); } catch (e) { return null; } },
    set: function (v) { try { sessionStorage.setItem("bm-order", JSON.stringify(v)); } catch (e) {} },
    clear: function () { try { sessionStorage.removeItem("bm-order"); localStorage.removeItem("bm-last"); } catch (e) {} }
  };

  /* desktop (wide screen, mouse): no auto-open of wa.me; show a locally generated QR + WhatsApp Web + copy */
  function deskMode() { return window.matchMedia && matchMedia("(min-width: 960px) and (pointer: fine)").matches; }
  var qrLoading = null;
  function loadQr() {
    if (window.BMQR) return Promise.resolve();
    if (!qrLoading) qrLoading = new Promise(function (res, rej) {
      var sc = document.createElement("script"); sc.src = "qr.js"; sc.onload = res; sc.onerror = function () { qrLoading = null; rej(); };
      document.head.appendChild(sc);
    });
    return qrLoading;
  }
  var lastMsg = "";
  function showDesk(url) {
    var box = $("#deskSend"), q = $("#deskQr");
    box.hidden = false; q.hidden = false;
    loadQr().then(function () {
      var code = window.BMQR(url);
      q.innerHTML = '<svg viewBox="0 0 ' + code.size + " " + code.size + '" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><rect width="100%" height="100%" fill="#fff"/><path d="' + code.path + '" fill="#1C1A14"/></svg>';
      q.setAttribute("data-version", code.version);
    }).catch(function () { q.hidden = true; });
  }
  function msgName(p) { return shortName(p).replace(" · ", " "); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var c = calc(), problems = [];
    if (!c.lines.length) problems.push(c.city ? "add at least one box" : "choose your city and add at least one box");
    var bad = activeFields().filter(function (el) { return !fieldOk(el); });
    if (bad.length) problems.push("fix the details marked in the form");
    if (problems.length) {
      errBox.textContent = "Please " + problems.join(" and ") + ".";
      errBox.style.whiteSpace = "";
      errBox.hidden = false;
      closeDrawer();
      var target = !c.lines.length && !c.city ? $("input", chips) : bad[0] || productList.querySelector(".p-item:not([hidden]) button[data-act=inc]:not([disabled])") || productList;
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      target.focus({ preventScroll: true });
      return;
    }
    var pinEl = $("#f-pin"), pinKey = pinEl.value.trim() + "|" + citySel.value;
    if (!pinWarn() && pinAck !== pinKey) {
      pinAck = pinKey;
      errBox.textContent = "This PIN looks outside " + cityShort(c.city) + ". Check the city or PIN. If it's right, press Send again.";
      errBox.style.whiteSpace = ""; errBox.hidden = false;
      closeDrawer();
      pinEl.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      pinEl.focus({ preventScroll: true });
      return;
    }
    errBox.hidden = true;

    var f = form.elements, gift = f.gift.checked, cs = cityShort(c.city);
    var boxes = c.lines.reduce(function (a, l) { return a + l.q; }, 0);
    var pass = c.lines.filter(function (l) { return l.p.variety === "mixed"; })[0];
    var who = f.name.value.trim().replace(/\s+/g, " ") + " · " + fmtPhone(normPhone(f.phone.value));
    var cityPin = cs + " " + f.pin.value.trim();
    var card = gift ? f.giftnote.value.trim().replace(/\s+/g, " ") : "";
    var weekShown = !$("#weekField").hidden;
    var week = weekShown ? f.week.value : "Season Pass schedule";
    var body = [cs + " · " + boxes + (boxes === 1 ? " box" : " boxes") + " · " + inr(c.total) + " delivered", ""]
      .concat(c.lines.map(function (l) { return l.q + " x " + msgName(l.p) + " = " + inr(l.amt); }))
      .concat(pass && pass.p.schedule ? ["Season Pass schedule: " + pass.p.schedule] : [])
      .concat([(cfg.previewMode ? "Total at current prices: " : "Total (delivered): ") + inr(c.total) + (c.fee ? " (includes " + inr(c.fee) + " delivery)" : " (delivery included)"), ""])
      .concat(gift ? [
        "DELIVER TO (gift)",
        f.rname.value.trim().replace(/\s+/g, " ") + " · " + fmtPhone(normPhone(f.rphone.value)),
        f.address.value.trim().replace(/\s+/g, " "), cityPin,
        card ? "Card: \"" + card + "\"" : null,
        "No prices in the box: " + (f.hideprices.checked ? "yes" : "no"),
        "FROM (pays): " + who
      ] : ["DELIVER TO", who, f.address.value.trim().replace(/\s+/g, " "), cityPin])
      .concat([
        weekShown ? "Preferred: " + week.charAt(0).toLowerCase() + week.slice(1) : null,
        f.ref.value.trim() ? "Referral code: " + f.ref.value.trim().toUpperCase() : null,
        f.optin.checked ? "Next season's early access on WhatsApp: yes, please add me (I can reply STOP any time)" : null,
        "",
        "Namaste! Please confirm my " + PH.kind + ".",
        "(sent from " + cfg.brand.siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") + ")"
      ]).filter(function (line) { return line !== null; }).join("\n");

    // same reference on resend; a changed order says so on its first line
    var st = sess.get(), ref, updated = false;
    if (st && st.ref) { ref = st.ref; updated = !!st.updated || st.sig !== body; } else ref = makeRef();
    sess.set({ ref: ref, sig: body, updated: updated });
    var msg = (updated ? "Updated order " + ref + " (replaces earlier message)" : "New " + PH.kind + " " + ref) + "\n" + body;
    lastMsg = msg;

    closeDrawer();
    var url = waLink(msg), desk = deskMode();
    $("#deskSend").hidden = true;
    if (url) {
      $("#waFallback").href = url; $("#deskWeb").href = url;
      if (desk) showDesk(url); else window.open(url, "_blank", "noopener");
      store.set("bm-last", JSON.stringify({ ref: ref, url: url, total: c.total, kind: PH.kind, time: Date.now() }));
    } else {
      errBox.textContent = "Setup needed: the WhatsApp number is not set in config.js yet (contact.whatsappNumber). The message would have been:\n\n" + msg;
      errBox.style.whiteSpace = "pre-wrap";
      errBox.hidden = false;
    }
    $("#waFallback").hidden = !url || desk;
    $("#noReply").innerHTML = "No reply from us " + replyWindow + "? Your message probably didn't go. " +
      (desk ? "Scan the code again" : "Tap ‘Open WhatsApp again’") + " or message <b>" + esc(cfg.contact.displayPhone || "us on WhatsApp") + "</b> with your reference.";
    $("#lastOrder").hidden = true;
    showPay(ref, c, weekShown ? week : "");
  });

  /* expected dispatch week → .ics (all-day event spanning the week; an estimate) */
  function dispatchWeek(c, week) {
    var y = +cfg.brand.season;
    var ws = weekStart(week), s;
    if (ws) s = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate());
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

  function referrerReward(zone) {
    var r = ((cfg.referral || {}).referrerReward || {})[zone] || {};
    return r.extraKg ? r.extraKg + " kg extra in your next box" : r.credit ? inr(r.credit) + " credit on your next box" : "";
  }
  function showPay(ref, c, week) {
    var panel = $("#payPanel");
    var RF = cfg.referral || {}, rw = c.city ? referrerReward(c.city.zone) : "";
    $("#refShare").textContent = rw && RF.friendDiscount ? "Once your box arrives, we'll send you your own referral code. A friend who uses it gets " + inr(RF.friendDiscount) + " off their first box, and for each friend whose box is delivered you get " + rw + " (up to " + (RF.maxPerSeason || 5) + " a season)." : "";
    $("#orderRef").textContent = ref;
    $("#ckRef").textContent = ref;
    var now = new Date();
    $("#ckDate").textContent = ("0" + now.getDate()).slice(-2) + " / " + ("0" + (now.getMonth() + 1)).slice(-2);
    $("#icsLink").href = makeIcs(ref, c, week);
    panel.classList.remove("play");
    vt(function () { panel.hidden = false; });
    panel.hidden = false;
    void panel.offsetWidth; panel.classList.add("play");
    setCartBar();
    panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    panel.focus({ preventScroll: true });
  }

  function copyBtn(btn, text) {
    btn.addEventListener("click", function () {
      var t = typeof text === "function" ? text() : text;
      var label = btn.getAttribute("data-label") || btn.textContent;
      btn.setAttribute("data-label", label);
      if (!t) return;
      var done = function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = label; }, 1800); };
      var legacy = function () { // clipboard API refused (older browser, unfocused tab): fall back to a temporary textarea
        var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
        document.body.appendChild(ta); ta.select();
        var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta); btn.focus({ preventScroll: true });
        if (ok) done();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, legacy); else legacy();
    });
  }
  copyBtn($("#copyRef"), function () { return $("#orderRef").textContent; });
  copyBtn($("#deskCopy"), function () { return lastMsg; });

  /* after sending: edit and resend (same reference), or start a new order (new reference) */
  $("#editOrder").addEventListener("click", function () {
    $("#payPanel").hidden = true; setCartBar();
    $("#orderForm").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    $("#f-name").focus({ preventScroll: true });
  });
  function newOrder() {
    sess.clear(); pinAck = ""; lastMsg = "";
    Object.keys(qty).forEach(function (id) { qty[id] = 0; });
    $$(".qty output", productList).forEach(function (o) { o.textContent = 0; });
    var keepCity = citySel.value;
    form.reset(); citySel.value = keepCity; syncChips();
    $$("[aria-invalid]", form).forEach(function (el) { el.removeAttribute("aria-invalid"); });
    $$(".field-msg", form).forEach(function (m) { m.textContent = ""; m.classList.remove("warn"); });
    $("#f-giftnote-count").textContent = "0 / 200";
    syncGift(); refreshPrices(); update(); syncReady();
    errBox.hidden = true; $("#lastOrder").hidden = true; $("#payPanel").hidden = true; $("#deskSend").hidden = true;
    setCartBar();
    $("#order").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    var first = $("input:checked", chips) || $("input", chips);
    if (first) first.focus({ preventScroll: true });
  }
  $("#newOrder").addEventListener("click", newOrder);

  /* came back later (or the tab reloaded after WhatsApp)? show the last reference, kept on this device for 30 days */
  (function () {
    var last = null;
    try { last = JSON.parse(store.get("bm-last") || "null"); } catch (e) {}
    if (!last || !last.ref || !last.url || !/^https:\/\/wa\.me\//.test(last.url)) return;
    if (Date.now() - (last.time || 0) > 30 * DAY) { try { localStorage.removeItem("bm-last"); } catch (e) {} return; }
    var el = $("#lastOrder");
    el.innerHTML = "Your " + esc(last.kind || "order") + " <b class=\"ref\">" + esc(last.ref) + "</b> · " + inr(last.total) +
      ' · Didn\'t send it? <a href="' + esc(last.url) + '" target="_blank" rel="noopener">Open WhatsApp again</a> · <button type="button" class="linkish" id="lastNew">Start a new order</button>';
    el.hidden = false;
    $("#lastNew").addEventListener("click", newOrder);
  })();

  /* closed phase: no form, one clear path to the waitlist */
  if (OP === "closed") {
    $("#orderForm").hidden = true; $("#cityPick").hidden = true;
    var oc = $("#orderClosed");
    oc.innerHTML = esc(PH.status) + ' <a href="#waitlist">Join the waitlist</a>';
    oc.hidden = false;
  }

  /* ---------- adopt a tree ---------- */
  var A = cfg.adoptTree;
  var perKg = A.tiers.map(function (t) { return (earlyBird ? t.earlyBird : t.price) / t.guaranteedKg; });
  $("#tierGrid").innerHTML = A.tiers.map(function (t, i) {
    var price = earlyBird ? t.earlyBird : t.price;
    var text = "Namaste! I'd like to adopt a tree for Season " + cfg.brand.season + ": " + t.name + " (" + inr(price) + (earlyBird ? ", early-bird" : "") + "). Please share the details.\nName:\nCity:";
    var href = waLink(text) || "#adopt";
    return '<article class="tier reveal" style="--i:' + i + '">' +
      "<h3>" + esc(t.name) + "</h3>" +
      '<p class="tier-price">' + inr(price) + (earlyBird ? "<s>" + inr(t.price) + "</s>" : "") + "</p>" +
      '<p class="tier-kg">' + (earlyBird ? "Early-bird price until " + niceDate(w.earlyBirdAdoptCloses) + " · " : "") + "Guaranteed " + t.guaranteedKg + " kg · ₹" + Math.round(perKg[i]) + " per kg</p>" +
      "<ul>" + t.perks.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      '<a class="btn btn-ghost" href="' + href + '"' + (href.charAt(0) === "#" ? "" : ' target="_blank" rel="noopener"') + ">Adopt on WhatsApp</a></article>";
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
  if (isSet(cfg.contact.displayPhone)) { $$("[data-phone]").forEach(function (el) { el.textContent = cfg.contact.displayPhone; }); }
  if (isSet(cfg.brand.email)) $$("[data-email]").forEach(function (el) { el.textContent = cfg.brand.email; });
  $$("[data-area]").forEach(function (el) { el.textContent = cfg.contact.orchardArea; });
  var activeNames = activeCities.map(function (c) { return shortCity(c.name); });
  $("#faqCities").textContent = "This season: " + activeNames.join(", ") + ". Not on the list? Message us and we'll tell you whether we can get a box to you in good condition.";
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
  if (RF.friendDiscount) $("#refHint").textContent = "A friend's code gives you " + inr(RF.friendDiscount) + " off your first box. We apply it when we confirm your order.";
  // FAQ answer built from config: the referrer's reward depends on their delivery zone
  if (RF.friendDiscount && RF.referrerReward) {
    var byReward = [];
    activeCities.forEach(function (c) {
      var t = referrerReward(c.zone); if (!t) return;
      var g = byReward.filter(function (x) { return x.t === t; })[0];
      if (!g) { g = { t: t, names: [] }; byReward.push(g); }
      g.names.push(cityShort(c));
    });
    var orList = function (a) { return a.length > 1 ? a.slice(0, -1).join(", ") + " or " + a[a.length - 1] : a[0]; };
    $("#faqReferral").innerHTML = "Yes. Once your first box arrives, we send you your own referral code. A friend who uses it gets " + inr(RF.friendDiscount) +
      " off their first box. For each friend whose box is delivered, you get " + byReward.map(function (g) { return g.t + " in " + orList(g.names); }).join(", or ") +
      " (up to " + (RF.maxPerSeason || 5) + ' friends a season). See the <a href="policies.html#referrals">referral terms</a>.';
  }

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
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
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
    var nFar = $(".n-l-far", night), nGlow = $(".n-l-glow", night);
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

  /* Build 7: motion is limited to three moments: the street-light story (above), the carton closing on the order
     confirmation (CSS), and a plain opacity fade as sections arrive (.reveal). No rAF loops remain. */
  window.__bmLoops = {};
  var heroEl = $(".hero");
  // The CSS 3D carton needs ~15 compositor layers; drop them once the hero is well off screen
  if (heroEl && "IntersectionObserver" in window && $("#boxStage")) new IntersectionObserver(function (en) { $("#boxStage").classList.toggle("box-off", !en[0].isIntersecting); }, { rootMargin: "20% 0px" }).observe(heroEl);
})();
