export const extras = {
  'foreign-apostille': { title: 'אפוסטיל משרד החוץ לתעודת נישואין', price: 69 },
  'interior-apostille': { title: 'אפוסטיל משרד החוץ למסמכי משרד הפנים', price: 69 },
  'notary': { title: 'אימות נוטריוני לדרכון', price: 89 },
  'marriage-copy': { title: 'עותק נוסף של תעודת נישואין', price: 59 },
  'interior-documents': { title: 'מסמכים ממשרד הפנים', price: 55 },
  'translation-en': { title: 'תרגום נוטריוני לאנגלית', price: null },
  'translation-pt': { title: 'תרגום נוטריוני לפורטוגזית', price: null },
};

const translations = ['translation-en', 'translation-pt'];
export const extrasByService = new Map([
  ['copy', ['foreign-apostille', ...translations]],
  ['correction', ['foreign-apostille', ...translations]],
  ['interior', ['interior-apostille', ...translations]],
  ['apostille', ['marriage-copy', ...translations]],
  ['interior-apostille', ['interior-documents', ...translations]],
  ['notary', translations],
  ['marriage-translation', ['foreign-apostille', 'marriage-copy']],
  ['interior-translation', ['interior-apostille', 'interior-documents']],
  ['reader', ['notary']],
]);

const productKeys = {
  'foreign-apostille': 'apostille:self',
  'marriage-copy': 'copy',
  'interior-documents': 'interior',
};

export function serviceExtra(id, settings) {
  const key = productKeys[id] ?? id;
  const setting = settings?.[key];
  if (setting?.active === false || (key === 'apostille:self' && settings?.apostille?.active === false)) return null;
  return setting ? { ...extras[id], price: setting.price } : extras[id];
}

export function resolveServiceExtras(productId, ids = [], settings) {
  const allowed = extrasByService.get(productId) ?? [];
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.some(id => !allowed.includes(id))) return null;
  const items = ids.map(id => serviceExtra(id, settings));
  return items.every(Boolean) ? items : null;
}

export function extrasTotal(items) {
  return items.reduce((sum, item) => sum + (item.price ?? 0), 0);
}

export function extrasPriceLabel(item) {
  return item.price === null ? 'מחיר בהצעת מחיר' : `€${item.price}`;
}
