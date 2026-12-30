const cleanText = value => String(value ?? '').replace(/\s+/g, ' ').trim();

export const normalizeSearchText = value =>
  cleanText(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const tokenizeSearchQuery = query => {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  const tokens = [];
  const seen = new Set();
  const add = token => {
    if (!token || seen.has(token)) return;
    seen.add(token);
    tokens.push(token);
  };
  for (const rawToken of normalized.split(' ')) {
    const parts = rawToken.match(/[a-z]+|\d+/g) || [rawToken];
    (parts.length > 1 ? parts : [rawToken]).forEach(add);
  }
  return tokens;
};

const getVariantSearchText = product =>
  (Array.isArray(product?.variants) ? product.variants : [])
    .map(variant => {
      const attributes = variant?.attributes;
      const attributeText = Array.isArray(attributes)
        ? attributes.map(attr => attr?.label ?? attr?.value ?? attr?.name ?? '').join(' ')
        : attributes && typeof attributes === 'object'
          ? Object.values(attributes).join(' ')
          : '';
      return [variant?.name, variant?.sku, attributeText].filter(Boolean).join(' ');
    })
    .filter(Boolean)
    .join(' ');

export const buildProductSearchText = product =>
  normalizeSearchText([
    product?.name,
    product?.brandName,
    product?.brand,
    product?.categoryName,
    product?.category,
    product?.subcategory,
    product?.sku,
    product?.seoKeywords,
    product?.shortDescription,
    product?.description,
    getVariantSearchText(product)
  ].filter(Boolean).join(' '));

export const matchesProductSearch = (product, query) => {
  const tokens = tokenizeSearchQuery(query);
  if (tokens.length === 0) return true;
  const haystack = buildProductSearchText(product);
  return tokens.every(token => haystack.includes(token));
};
