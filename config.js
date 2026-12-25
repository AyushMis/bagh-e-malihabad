/* =====================================================================
   SITE CONFIG: the ONLY file you need to edit for prices, stock,
   cities, contact details and photos.
   ---------------------------------------------------------------------
   * Everything in [SQUARE_BRACKETS] is a placeholder. Replace it before launch.
   * Prices are in INR, whole rupees. Prices marked TENTATIVE are working
     numbers so the page can be tested. The final prices come from the
     business/finance plan (context/02-business-ops-finance/). Replace them.
   * Set previewMode to false only after every placeholder is replaced.
     While it is true, a banner tells visitors that prices are not final.
   * Keep the syntax valid: commas between items, quotes around text.
     Test locally after editing (see site/README.md).
   ===================================================================== */

window.SITE_CONFIG = {
  previewMode: true, // true = shows a "preview, prices not final" banner

  /* What the order form does today. ONE value switches all the order copy (status line, the text
     under Send, the WhatsApp message and the confirmation steps):
       "reserve"  = free reservation, pay nothing yet; we confirm price and dispatch week on WhatsApp first
       "preorder" = pre-order; we confirm availability and dispatch week within 3 hours, then you pay in full
       "closed"   = order form hidden; visitors are sent to the waitlist */
  orderPhase: "reserve",

  /* Reply window promised on the site and in the WhatsApp templates. */
  replyHours: { within: 3, from: "9 am", to: "9 pm", nextDayBy: "10 am" },

  brand: {
    name: "Bagh-e-Malihabad",
    nameHindi: "बाग़-ए-मलीहाबाद",
    tagline: "From our family's bagh in Malihabad to your table.",
    season: "2027",
    // Optional: the name of our late father who built the orchards, e.g. "Shri ___".
    // Leave "" to keep the story without a name.
    patriarchName: "",
    email: "mishraayush945@gmail.com",              // e.g. hello@yourdomain.in
    instagram: "[INSTAGRAM_HANDLE]",     // without the @, e.g. baghemalihabad
    siteUrl: "https://baghemalihabad.in"  // the ONE public-address setting (site links, creative pipeline, QR codes)
  },

  contact: {
    // WhatsApp number in international format, digits only, no + or spaces.
    // Example format: 919XXXXXXXXX (91 = India country code)
    whatsappNumber: "919571323813",
    displayPhone: "+91 95713 23813",     // shown as text, e.g. +91 9XXXX XXXXX
    orchardArea: "Malihabad, Lucknow district, Uttar Pradesh",
    businessAddress: "16/1021, Indira Nagar, Lucknow, Uttar Pradesh" // full address for invoices/footer
  },

  payment: {
    // No payment details (UPI ID, QR, bank account) are shown on the website. After we confirm an order on WhatsApp,
    // we send payment details from our WhatsApp number only. The site tells customers this, and warns them never
    // to pay anyone else or share OTPs/PINs.
    advancePercentForPreorder: 100       // % collected at pre-order (100 = full prepay)
  },

  links: {
    // Optional Google Form for the waitlist / pre-registration. Leave "" to use WhatsApp instead.
    waitlistFormUrl: "",                 // e.g. "https://forms.gle/XXXX"
    corporateEnquiryEmail: "mishraayush945@gmail.com"
  },

  compliance: {
    // Fill these in only once you actually hold them. Empty = hidden on the site.
    fssaiNumber: "",                     // [FSSAI_REG_NO]
    giAuthorisedUser: false,             // true ONLY if registered as a GI Authorised User for Malihabadi Dussehri
    giAuthorisedUserNo: "",              // [GI_AU_NO]
    gstin: "",                           // [GSTIN], if registered
    lmPackerRegNo: ""                    // [LM_REG_NO] Legal Metrology Rule 27 packer registration (UP, ₹500); printed on box labels
  },

  /* Seller disclosure required by the Consumer Protection (E-Commerce) Rules, 2020
     (shown in the site footer and on policies.html). Empty fields stay hidden.
     Fill ALL of these before taking real orders. */
  seller: {
    legalName: "Ayush Mishra (proprietor, Bagh-e-Malihabad)",                       // [LEGAL_ENTITY_NAME], e.g. the proprietor's / LLP's / company's registered name
    address: "16/1021, Indira Nagar, Lucknow, Uttar Pradesh", // [REGISTERED_ADDRESS], principal place of business (can match contact.businessAddress)
    customerCareEmail: "mishraayush945@gmail.com",               // [BRAND_EMAIL]
    customerCarePhone: "+91 95713 23813",               // [FOUNDER_PHONE] or a business number
    grievanceOfficer: {
      name: "Ayush Mishra",              // [GRIEVANCE_OFFICER_NAME]
      designation: "Grievance Officer",
      email: "mishraayush945@gmail.com", // [GRIEVANCE_EMAIL]
      phone: "+91 95713 23813"           // [GRIEVANCE_PHONE]
    },
    countryOfOrigin: "India"             // all products: grown in Malihabad, Uttar Pradesh, India
  },

  /* Claims control. See context/03-brand-sales-digital/claims-register.md.
     Every claim on the site, labels and social posts must be true for EVERY box,
     including fruit bought back from the lessee. */
  claims: {
    // "Ripened without calcium carbide" (site, labels, social): TRUE only while we control ripening for every box
    // (no calcium carbide, no ethylene/ethephon, no ripening agent of any kind, at the orchard or in transit).
    // Bought-back fruit qualifies ONLY if received unripe (mature-green) and ripened by us. Never write "naturally ripened".
    noCarbideNoRipeningAgents: true,
    // Set true ONLY when a written spray log (date, product, dose, pre-harvest interval)
    // exists for every tree/lot we sell from. Changes the FAQ wording.
    sprayLogInPlace: false,
    // Set true and add the report link ONLY after a pesticide-residue test by an accredited lab.
    residueTested: false,               // per tested LOT only: never "residue-tested" for untested lots
    residueReportUrl: "",
    // false for 2027: every box (including bought-back Dasheri) comes from the family's own orchard.
    // Set true ONLY if fruit from neighbouring/partner orchards is ever sold. The site then says
    // "our orchard and partner orchards, each box labelled with its orchard". Adopt-a-Tree never gets substitute fruit.
    partnerOrchards: false
  },

  /* Referral programme (founder-approved). The friend gets friendDiscount off their first box.
     The referrer's reward depends on the referrer's delivery zone: extra fruit where we deliver cheaply
     (Delhi NCR, Lucknow), a rupee credit for the express zones (Bengaluru, Mumbai/Pune, Hyderabad). */
  referral: {
    friendDiscount: 100,
    referrerReward: { ncr: { extraKg: 0.5 }, lko: { extraKg: 0.5 }, sw: { credit: 100 } },
    maxPerSeason: 5
  },

  /* Order windows. Dates are YYYY-MM-DD. The page shows what is open today. */
  windows: {
    waitlistOpens:  "2027-01-01",
    earlyBirdAdoptOpens: "2027-02-01",
    earlyBirdAdoptCloses: "2027-04-15",
    preorderOpens:  "2027-01-15",        // Season Pass sells from January (finance plan). Pre-orders carry the weather refund-or-credit clause.
    seasonStarts:   "2027-05-25",        // ESTIMATE: first Dasheri dispatch, depends on weather
    seasonEnds:     "2027-07-25"
  },

  /* Delivery zones. Prices are DELIVERED prices (from the finance plan,
     context/02-business-ops-finance/unit-economics-and-financials.md), so fee is 0.
     zone picks the price column: "ncr" uses product.price; "sw" and "lko" use
     product.zonePrices. A product with no price for a zone is not sold there.
     fee = extra delivery charge per dispatch (keep 0 while prices include delivery).
     transit = typical days after dispatch. active:false hides a city.
     short = name used in the WhatsApp order message. pins = PIN-code prefixes for that city; a PIN that
     matches none of them gets a "check the city or PIN" warning (the customer can still send). */
  deliveryCities: [
    { id: "lko", zone: "lko", short: "Lucknow", pins: ["226", "227"], name: "Lucknow",     fee: 0, transit: "Same / next day (our own delivery)", active: true },
    { id: "ncr", zone: "ncr", short: "Delhi NCR", pins: ["11", "12", "201"], name: "Delhi NCR (Delhi, Noida, Gurugram, Ghaziabad, Faridabad)", fee: 0, transit: "1–2 days", active: true },
    { id: "blr", zone: "sw",  short: "Bengaluru", pins: ["56"], name: "Bengaluru",   fee: 0, transit: "2–3 days (express)", active: true },
    { id: "mum", zone: "sw",  short: "Mumbai/Pune", pins: ["40", "41"], name: "Mumbai / Pune", fee: 0, transit: "2–3 days (express)", active: true },
    { id: "hyd", zone: "sw",  short: "Hyderabad", pins: ["50"], name: "Hyderabad",   fee: 0, transit: "2–3 days (express)", active: true },
    // Not costed in the 2027 plan. Turn on only after getting a courier quote.
    { id: "chd", zone: "ncr", short: "Chandigarh", pins: ["16", "134", "140"], name: "Chandigarh Tricity", fee: 0, transit: "2 days", active: false },
    { id: "jai", zone: "ncr", short: "Jaipur", pins: ["302", "303"], name: "Jaipur",      fee: 0, transit: "2 days", active: false },
    { id: "kol", zone: "sw",  short: "Kolkata", pins: ["70", "711", "712"], name: "Kolkata",     fee: 0, transit: "2–3 days", active: false }
  ],
  freeDeliveryAbove: 0, // INR order value above which delivery is free. 0 = never free (except fee 0 cities)

  /* Varieties: used for the variety cards and the season calendar.
     window dates are ESTIMATES. Confirm with the orchard each year.
     notes = two plain sentences shown on the variety card (Build 7 voice guide: no triplets, no adjectives
     piled up). profile/taste/bestFor are kept as data but no longer shown on the page. */
  varieties: [
    {
      id: "dasheri", name: "Malihabadi Dasheri", hindi: "दशहरी",
      window: ["2027-05-25", "2027-06-30"],
      notes: "Long and slim, with a thin golden skin. It is very sweet with almost no fibre, and it is the mango Malihabad is known for.",
      taste: ["Honey-sweet", "Aromatic", "Low fibre"], accent: "#E9A819",
      profile: { sweetness: 5, fibre: 1, aroma: 5 }, bestFor: "Eating chilled, sliced or straight from the skin"
    },
    {
      id: "safeda", name: "Lucknowa / Safeda", hindi: "सफ़ेदा",
      window: ["2027-06-05", "2027-06-30"],
      notes: "A large, round, mild mango that families buy by the crate for aamras. It is not in our 2027 online boxes.",
      taste: ["Mild", "Juicy", "Big fruit"], accent: "#F2C23A",
      profile: { sweetness: 3, fibre: 2, aroma: 2 }, bestFor: "Aamras for the whole family"
    },
    {
      id: "desi", name: "Desi (Deshi) Aam", hindi: "देसी आम",
      window: ["2027-06-10", "2027-07-05"],
      notes: "Small, fibrous mangoes from a few old seedling trees, eaten by squeezing and sipping. They are not in our 2027 online boxes.",
      taste: ["Tangy-sweet", "Fibrous", "Nostalgic"], accent: "#E0835A",
      profile: { sweetness: 3, fibre: 5, aroma: 4 }, bestFor: "Squeezing and sucking, the old way"
    },
    {
      id: "langra", name: "Langra", hindi: "लंगड़ा",
      window: ["2027-06-25", "2027-07-15"],
      notes: "Its skin stays green even when the fruit is ripe. It is juicy, with a lemony sweetness and a sharp scent.",
      taste: ["Tart-sweet", "Juicy", "Green skin"], accent: "#7C9A35",
      profile: { sweetness: 3, fibre: 2, aroma: 4 }, bestFor: "Slicing, for people who like some tang"
    },
    {
      id: "chausa", name: "Chausa", hindi: "चौसा",
      window: ["2027-07-05", "2027-07-25"],
      notes: "The last mango of our season, from only one or two of our trees. It is rich and very sweet, with soft flesh.",
      taste: ["Rich", "Very sweet", "Late season"], accent: "#D98A1E",
      profile: { sweetness: 5, fibre: 2, aroma: 4 }, bestFor: "A rich dessert mango; superb aamras"
    }
  ],

  /* Products shown in the box builder. All prices are DELIVERED and prepaid.
     price = Delhi NCR price (shown by default). zonePrices.sw = Bengaluru / Mumbai /
     Pune / Hyderabad (express). zonePrices.lko = Lucknow own delivery.
     Source: founder-approved recommendation table, context/02-business-ops-finance/
     pricing-strategy-2027.md §5 (2026-12-25). The card shows the ₹/kg unit sale price under each price.
     stock = boxes you can still sell (update by hand). Starting stock is sized
     to the base case (about 5.7 t D2C) and the recommended carve-out + buy-back.
     Set stock to 0 to show "Sold out". maxPerOrder limits quantity per order. */
  // Prices revised 2026-12-25 (founder-approved): context/02-business-ops-finance/pricing-strategy-2027.md §4–§5.
  // South/West revised 2026-12-24 after the courier check (context/05-launch-kit/research-compliance/courier-quotes.md)
  products: [
    { id: "dash-5",  variety: "dasheri", name: "Malihabadi Dasheri: 5 kg", kg: 5,  price: 1299, zonePrices: { sw: 1649, lko: 699 },  stock: 400, maxPerOrder: 10, note: "Our most popular size for a family." },
    { id: "dash-10", variety: "dasheri", name: "Malihabadi Dasheri: 10 kg", kg: 10, price: 2299, zonePrices: { sw: 2899, lko: 1299 }, stock: 150, maxPerOrder: 5,  note: "For big families, or to share with neighbours." },
    { id: "gift-3",  variety: "dasheri", name: "Gift Box: size-graded Dasheri, 3 kg", kg: 3, price: 1499, zonePrices: { sw: 1799, lko: 1199 }, stock: 100, maxPerOrder: 10, note: "Fruit graded to an even size, in a gift box with a message card." },
    { id: "lang-5",  variety: "langra",  name: "Langra: 5 kg",               kg: 5,  price: 1299, zonePrices: { sw: 1749, lko: 799 },  stock: 80,  maxPerOrder: 5,  note: "Mid-season. Green-skinned when ripe." },
    { id: "lang-10", variety: "langra",  name: "Langra: 10 kg",              kg: 10, price: 2399, zonePrices: { sw: 3199, lko: 1499 }, stock: 30,  maxPerOrder: 3,  note: "For Langra lovers." },
    { id: "chau-5",  variety: "chausa",  name: "Chausa: 5 kg (limited)",   kg: 5,  price: 1599, zonePrices: { sw: 1849, lko: 1099 }, stock: 30,  maxPerOrder: 2,  note: "Very limited: one or two trees only." },
    { id: "chau-10", variety: "chausa",  name: "Chausa: 10 kg (limited)",  kg: 10, price: 2999, zonePrices: { sw: 3499, lko: 1999 }, stock: 5,   maxPerOrder: 1,  note: "Very limited: one or two trees only." },
    { id: "pass-3x5", variety: "mixed", name: "Season Pass: 3 deliveries × 5 kg", kg: 15, price: 3699, stock: 50, maxPerOrder: 3, deliveries: 3,
      note: "Three boxes through the season: Dasheri (early June) → Dasheri (late June) → Langra (July). Delhi NCR only; other cities on request.",
      schedule: "Dasheri early June, Dasheri late June, Langra July" }
  ],

  /* Waitlist early-bird protection: people who join the waitlist on or before `until` keep these (pre-rise)
     Delhi NCR prices when they order this season. We check the waitlist date when we confirm on WhatsApp.
     The line near the waitlist is built from this data and disappears after `until`. No countdowns. */
  earlyBird: {
    until: "2027-03-15",
    prices: { "dash-5": 1199, "dash-10": 2199, "pass-3x5": 3499 } // Delhi NCR only
  },

  /* Adopt a Tree: season membership paid before the season. */
  adoptTree: {
    // 10 named Dasheri trees are carved out of the lease in the recommended plan
    // (context/02-business-ops-finance/orchard-sourcing-options.md). Two half-shares use one tree.
    // Only open adoption once the carve-out is signed (Feb 2027).
    stockTrees: 10, // how many trees you are offering for adoption this season (update by hand)
    tiers: [
      { id: "adopt-half", name: "Half-Tree Share (Dasheri)", price: 4999, earlyBird: 4699, guaranteedKg: 15,
        perks: ["Your family name on a shared tree tag", "Monthly photo + video updates (flowering, fruit set, harvest)", "15 kg delivered in 2 boxes (Delhi NCR delivery included)", "Orchard visit for 2 (optional, you travel)"] },
      { id: "adopt-full", name: "Full Tree (Dasheri)", price: 8999, earlyBird: 8499, guaranteedKg: 30,
        perks: ["Your own named tree tag", "Monthly photo + video updates", "30 kg delivered as 3 × 10 kg boxes through the season (Delhi NCR delivery included)", "Orchard visit for 4 + a picking session (optional)", "Certificate of adoption (digital)"] }
    ],
    // What happens if the tree yields less than the guaranteed kg (kept within our own orchard, so "one family orchard" stays true):
    shortfallPromise: "If your tree gives less than the guaranteed kg, we make up the difference from other Dasheri trees in our own orchard. If we cannot, we refund the shortfall pro rata."
  },

  gifting: {
    minBoxes: 25,
    // Corporate 5 kg Dasheri, price per box, consolidated delivery (pricing-strategy-2027.md §4e; regular NCR price ₹1,299).
    tiers: [
      { from: 25,  price: 1149 },
      { from: 100, price: 1099 },
      { from: 250, price: 1049 }
    ],
    leadTimeDays: 10
  },

  /* "This week in the bagh": one short, dated line under the hero. Edit it whenever something happens in
     the orchard (pruning, flowering, fruit set, first picking). Keep it true and mundane: that is the point.
     The line stays hidden while sample is true. Set sample: false (with a real date) once the family writes the real line. */
  bagh: {
    thisWeek: { date: "2026-12-24", text: "Winter in the bagh. The trees rest now; flowering (baur) usually starts in February.", sample: true }
  },

  /* Photos. Put your files in site/assets/photos/ and set the path here (e.g. "assets/photos/hero.jpg").
     A set path replaces the illustration in that slot; "" keeps the illustration (or hides an optional slot).
     Shot list and framing: context/03-brand-sales-digital/photo-brief.md */
  images: {
    hero: "",            // Brief shot 1 (or 7). 1600×1200, landscape. Hand holding one Dasheri, tree behind.
    varieties: "",       // Brief shot 6. 1600×1067 (3:2). Dasheri, Langra and Chausa side by side, labelled by hand. Shown above the variety cards.
    story1: "",          // 1200×1500, portrait. The family/caretakers in the orchard (with consent).
    story2: "",          // 1200×900. Hands packing a box / sorting fruit.
    adopt: "",           // 1200×900. A tree with a name tag.
    gifting: "",         // 1200×900. A finished gift box with card.
    // Ordinary phone photos are fine (no filters). They are shown with hard edges: 4:5 on phones, 3:2 on desktop.
    handwrittenNote: "", // A photo of the family's real handwritten note (e.g. "assets/photos/handwritten-note.png"), ~1200×700, black pen on white paper. Replaces the typed quote card.
    signature: "",       // Optional: one brother's signature, black pen on white paper (e.g. "assets/photos/signature.png"), shown under the story.
    ogImage: "assets/brand/og-image.png" // 1200×630 social share image (also set in index.html <meta property="og:image">)
  }
};
