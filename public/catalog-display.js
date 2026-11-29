(() => {
  const pricing = window.EC_PRICING;
  if (!pricing) return;
  const readerPrices = ['reader:original', 'reader:compatible'].map(id => pricing[id]).filter(item => item?.active).map(item => item.price);
  for (const node of document.querySelectorAll('[data-catalog-price]')) {
    const id = node.dataset.catalogPrice;
    const setting = pricing[id];
    const available = setting?.active && (id !== 'reader' || readerPrices.length);
    if (available) node.textContent = `€${id === 'reader' ? Math.min(...readerPrices) : setting.price}`;
    else node.closest('.product-service, .country-product, .featured-image')?.setAttribute('hidden', '');
  }
})();
