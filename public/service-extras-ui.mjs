import { serviceExtra, extrasByService, extrasPriceLabel } from './service-extras.mjs';

export function extrasPicker(productId, selected) {
  const ids = (extrasByService.get(productId) ?? []).filter(id => serviceExtra(id, window.EC_PRICING)?.price != null);
  if (!ids.length) return '';
  return `<fieldset class="service-extras"><legend>שירותים נוספים להזמנה</legend>
    ${ids.map(id => { const item = serviceExtra(id, window.EC_PRICING); return `<label><input type="checkbox" name="serviceExtra" value="${id}" ${selected.includes(id) ? 'checked' : ''}>
      <span>${item.title}</span><bdi>${extrasPriceLabel(item)}</bdi></label>`; }).join('')}
  </fieldset>`;
}

export function extrasSummary(items) {
  if (!items.length) return '';
  return `<ul class="service-extras-summary">${items.map(item => `<li><span>${item.title}</span><bdi>${extrasPriceLabel(item)}</bdi></li>`).join('')}</ul>
    ${items.some(item => item.price === null) ? '<p class="service-extras-quote">התרגום יתומחר בנפרד לאחר בדיקת המסמכים.</p>' : ''}`;
}

export function readExtras(container) {
  return [...container.querySelectorAll('input[name="serviceExtra"]:checked')].map(input => input.value);
}
