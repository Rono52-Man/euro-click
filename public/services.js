const catalog = window.EURO_CLICK_CATALOG;
const order = ["copy", "correction", "interior", "apostille", "interior-apostille", "notary", "marriage-translation", "interior-translation"];
const grid = document.querySelector(".catalog-grid");

function cardMarkup(id) {
  const item = catalog[id];
  return `<a class="catalog-card" href="${item.page}" data-service="${id}"><img src="${item.image}" alt="${item.title}" width="480" height="439" loading="lazy"><div><h2>${item.title}</h2><p>${item.lead}</p><b data-price>${item.variants ? "החל מ־" : ""}€${item.price} · לפרטים ←</b></div></a>`;
}

if (grid && grid.dataset.staticCatalog === "true") {
  for (const id of order) {
    const card = grid.querySelector(`[data-service="${id}"]`);
    const item = catalog[id];
    if (!card || !item) continue;
    if (item.active === false) card.remove();
    else {
      const price = card.querySelector("[data-price]");
      if (price) price.textContent = `${item.variants ? "החל מ־" : ""}€${item.price} · לפרטים ←`;
    }
  }
  const premium = grid.querySelector('[data-service="premium"]');
  if (premium) {
    if (window.EC_PRICING?.premium?.active === false) premium.remove();
    else {
      const price = premium.querySelector("[data-price]");
      if (price) price.textContent = `מתחילים ב־€${window.EC_PRICING?.premium?.price ?? 299} ←`;
    }
  }
} else if (grid) {
  const premium = window.EC_PRICING?.premium?.active === false
    ? ""
    : `<a class="catalog-card featured" href="/marriage-booking"><img src="/assets/marriage-hero-v2.webp" alt="רישום נישואין בפורטוגל" width="1500" height="1000"><div><h2>המסלול המלא</h2><p>רישום נישואין בפורטוגל ובחירת כל התוספות במקום אחד.</p><b>מתחילים ב־€${window.EC_PRICING?.premium?.price ?? 299} ←</b></div></a>`;
  grid.innerHTML = order.filter((id) => catalog[id]?.active !== false).map(cardMarkup).join("") + premium;
}

grid?.querySelectorAll("[data-service]").forEach((link) => {
  link.addEventListener("click", () => {
    const id = link.dataset.service;
    if (!catalog[id]) return;
    window.ecTrack?.("select_item", { item_id: id, item_name: catalog[id].title });
  });
});

const menu = document.querySelector(".menu-button");
if (menu) {
  menu.onclick = () => {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const open = header.classList.toggle("menu-open");
    menu.setAttribute("aria-expanded", String(open));
  };
}
