const services = window.EURO_CLICK_CATALOG || {};
const key = document.body.dataset.service;
const service = services[key];
if (!service || service.active === false) {
  location.replace("/services");
  throw new Error("Unavailable product");
}

let selectedVariant = service.variants?.[0]?.id || "";
let selectedPrice = service.variants?.[0]?.price || service.price || 0;
const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"></use></svg>`;

document.title = `${service.title} | Euro Click Portugal`;
window.ecTrack?.("view_item", { item_id: key, item_name: service.title, value: selectedPrice });

function money(value) {
  return `€${value}`;
}

function syncPrices() {
  const variant = service.variants?.find((item) => item.id === selectedVariant);
  selectedPrice = variant?.price || service.price || selectedPrice;
  const price = document.getElementById("price");
  const mobile = document.getElementById("mobilePrice");
  if (price) price.textContent = money(selectedPrice);
  if (mobile) mobile.textContent = money(selectedPrice);
  document.querySelectorAll("[data-variant-price]").forEach((node) => {
    const match = service.variants?.find((item) => item.id === node.dataset.variantPrice);
    if (match) node.textContent = money(match.price);
  });
  const from = document.querySelector("[data-from-price]");
  if (from) from.textContent = money(service.price);
}

function bindCommerce() {
  document.querySelectorAll(".variant").forEach((label) => {
    label.addEventListener("click", () => {
      document.querySelectorAll(".variant").forEach((item) => item.classList.remove("selected"));
      label.classList.add("selected");
      const id = label.querySelector("input").value;
      const variant = service.variants.find((item) => item.id === id);
      selectedVariant = id;
      selectedPrice = variant.price;
      syncPrices();
      window.ecTrack?.("select_variant", { item_id: key, variant: id, value: selectedPrice });
    });
  });
  document.querySelectorAll("[data-buy]").forEach((button) => {
    button.addEventListener("click", () => {
      window.ecTrack?.("begin_checkout", { item_id: key, variant: selectedVariant, value: selectedPrice });
      const variantQuery = selectedVariant ? `&variant=${encodeURIComponent(selectedVariant)}` : "";
      location.href = `/service-checkout?service=${encodeURIComponent(key)}${variantQuery}`;
    });
  });
  const menu = document.querySelector(".site-header .menu-button");
  if (menu) {
    menu.addEventListener("click", () => {
      const open = document.querySelector(".site-header").classList.toggle("menu-open");
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "סגירת תפריט" : "פתיחת תפריט");
    });
  }
}

if (document.body.dataset.staticProduct === "true") {
  syncPrices();
  bindCommerce();
} else {
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", service.lead);
  let canonicalEl = document.querySelector('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement("link");
    canonicalEl.rel = "canonical";
    document.head.append(canonicalEl);
  }
  const site = (window.EURO_CLICK_SITE_URL || location.origin).replace(/\/$/, "");
  const page = String(service.page || "").replace(/^\//, "").replace(/\.html$/, "");
  canonicalEl.href = `${site}/${page}`;
  document.getElementById("app").innerHTML = `<header class="site-header"><a class="brand" href="/"><i></i><span>Euro Click<small>PORTUGAL</small></span></a><nav id="mainMenu"><a href="/marriage-booking">${icon("doc")}הגשת הבקשה בפורטוגל</a><a href="/services">${icon("bank")}כל שירותי פורטוגל</a><a href="#support">${icon("headset")}ליווי אישי</a></nav><span class="price-chip">החל מ־ <b data-from-price>€${service.price}</b></span><button class="menu-button" aria-label="פתיחת תפריט" aria-controls="mainMenu" aria-expanded="false"><span></span><span></span><span></span></button></header><main><nav class="steps" aria-label="שלבי ההזמנה"><button class="active" aria-current="step"><i>1</i><span>בחירת שירות</span></button><span></span><button disabled><i>2</i><span>פרטים אישיים</span></button><span></span><button disabled><i>3</i><span>סיכום ושליחה</span></button></nav><div class="sp-shell"><article class="sp-hero"><div class="sp-art"><img src="${service.image}" alt="${service.imageAlt || service.title}">${service.imageCredit ? `<div class="sp-photo-credit">צילום: <a href="https://commons.wikimedia.org/wiki/File:Portuguese_Passport_Cover.jpg">Arenawise</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · הוקטן והומר ל־WebP</div>` : ""}</div><div class="sp-copy"><span class="eyebrow">${service.tag}</span><h1>${service.title}</h1><p class="sp-lead">${service.lead}</p><div class="fit-title">האם השירות מתאים לכם?</div><div class="fit-list">${service.fit.map((item) => `<div class="fit-item"><i>✓</i><span>${item}</span></div>`).join("")}</div>${service.variants ? `<div class="variant-box">${service.variants.map((variant, index) => `<label class="variant ${index ? "" : "selected"}"><input type="radio" name="variant" value="${variant.id}" ${index ? "" : "checked"}><span><b>${variant.label}</b><small>${variant.time}</small></span><strong data-variant-price="${variant.id}">€${variant.price}</strong></label>`).join("")}</div>` : ""}<a class="sp-more" href="/marriage-booking">צריכים גם תרגום, אפוסטיל או רישום בפורטוגל? ←</a></div><div class="offer"><div class="offer-price"><small>מחיר השירות</small><strong id="price">€${selectedPrice}</strong></div><div class="offer-info"><b>${service.title}</b><small>${service.included.join(" · ")} · ${service.time}</small></div><button class="primary" data-buy>מתחילים עכשיו <span>←</span></button></div></article></div></main><footer id="support"><div class="trust"><span>${icon("shield")}<b>רכישה בטוחה</b><small>תהליך מאובטח ופרטי</small></span><span>${icon("info")}<b>מידע ועזרה</b><small><a href="mailto:info@euroclick.co.il">יצירת קשר</a></small></span><span>${icon("doc")}<b>שירות מקצועי</b><small>מסמכים מותאמים לדרישות</small></span><span class="footer-brand"><i></i><b>Euro Click</b><small>PORTUGAL</small></span></div><div class="legal-links"><a href="/privacy">מדיניות פרטיות</a><a href="/terms">תנאי שימוש</a><a href="/accessibility">נגישות</a></div></footer><div class="mobile-offer"><span><small>מחיר השירות</small><b id="mobilePrice">€${selectedPrice}</b></span><button class="primary" data-buy>מתחילים עכשיו <span>←</span></button></div>`;
  bindCommerce();
}
