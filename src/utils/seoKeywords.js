const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'with', 'in', 'on', 'of', 'to', 'by', 'from', 'is', 'at'
]);

const MAX_SEO_KEYWORDS = 15;

const cleanText = value => String(value ?? '').replace(/\s+/g, ' ').trim();

const formatCategoryLabel = value => {
  const cleaned = cleanText(value);
  if (!cleaned) return '';
  if (!cleaned.includes(' ') && cleaned.includes('-')) {
    return cleaned.replace(/-+/g, ' ').trim();
  }
  return cleaned;
};

const pushUniqueKeyword = (list, seen, candidate) => {
  const normalized = cleanText(candidate).replace(/^,+|,+$/g, '').trim();
  if (!normalized) return;
  const key = normalized.toLowerCase();
  if (seen.has(key)) return;
  seen.add(key);
  list.push(normalized);
};

/**
 * Normalize a comma-separated SEO keywords string by trimming entries and
 * removing case-insensitive duplicates while preserving original order.
 */
export const normalizeSeoKeywords = value => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const out = [];
  const seen = new Set();
  for (const part of raw.split(',')) {
    pushUniqueKeyword(out, seen, part);
  }
  return out.join(', ');
};

/**
 * Generate relevant comma-separated SEO keywords automatically from product name
 * and optional catalog context (brand, categoryName/category).
 */
export const generateSeoKeywords = ({
  name = '',
  brand = '',
  categoryName = '',
  category = ''
} = {}) => {
  const productName = cleanText(name);
  if (!productName) return '';

  const brandName = cleanText(brand);
  const categoryLabel = formatCategoryLabel(categoryName || category);

  const keywords = [];
  const seen = new Set();

  pushUniqueKeyword(keywords, seen, productName);

  if (brandName && !productName.toLowerCase().includes(brandName.toLowerCase())) {
    pushUniqueKeyword(keywords, seen, `${brandName} ${productName}`);
  }

  if (categoryLabel && !productName.toLowerCase().includes(categoryLabel.toLowerCase())) {
    pushUniqueKeyword(keywords, seen, `${productName} ${categoryLabel}`);
  }

  pushUniqueKeyword(keywords, seen, `${productName} price`);
  pushUniqueKeyword(keywords, seen, `buy ${productName} online`);
  pushUniqueKeyword(keywords, seen, `${productName} supplier`);

  if (brandName) {
    pushUniqueKeyword(keywords, seen, brandName);
  }
  if (categoryLabel) {
    pushUniqueKeyword(keywords, seen, categoryLabel);
  }

  const tokens = productName
    .split(/[\s/|()[\],]+/)
    .map(token => token.trim())
    .filter(token => token.length >= 3 && !STOPWORDS.has(token.toLowerCase()));

  for (const token of tokens) {
    if (keywords.length >= MAX_SEO_KEYWORDS - 1) break;
    pushUniqueKeyword(keywords, seen, token);
  }

  pushUniqueKeyword(keywords, seen, 'NS Stone Chemicals');

  return keywords.slice(0, MAX_SEO_KEYWORDS).join(', ');
};
