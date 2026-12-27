/** @param {string} value - Shopper's search text. */
export function searchQuery(value) {
  const query = value.trim();
  if (/[:"]/.test(query)) return query;
  return query
    .replace(/\b5\s*-?\s*in\s*-?\s*1\b/gi, '5-in-1')
    .replace(/\b7\s*-?\s*in\s*-?\s*1\b/gi, '7 in 1')
    .replace(/\bmukhwas\b/gi, 'Mukhvas')
    .replace(/\b(200|250|500)\s*(?:g|gm|grams?)\b/gi, '$1 g');
}

/** @param {FormDataEvent} event - Native GET submission from a product search form. */
export function prepareProductSearch({ formData }) {
  const query = formData.get('q');
  if (typeof query !== 'string') return;
  formData.set('q', searchQuery(query));
  formData.set('type', 'product');
  formData.set('options[prefix]', 'last');
}
