const toStockNumber = value => {
  if (value === null || value === undefined || value === '') return null;
  const stock = Number(value);
  return Number.isSafeInteger(stock) && stock >= 0 ? stock : null;
};

const hasOwnVariantPrice = variant => {
  if (!variant || variant.price === null || variant.price === undefined || variant.price === '') return false;
  const price = Number(variant.price);
  return Number.isFinite(price) && price > 0;
};

// Mirrors website logic: variants without their own price follow the product's
// base stock, while priced variants use their own stock (falling back to base).
export const getVariantEffectiveStock = (variant, product) => {
  const productStock = toStockNumber(product?.stock);
  if (!variant) return productStock;
  if (!hasOwnVariantPrice(variant)) return productStock;
  const variantStock = toStockNumber(variant.stock);
  return variantStock !== null ? variantStock : productStock;
};

export const getProductEffectiveStock = product => {
  const productStock = toStockNumber(product?.stock);
  const activeVariants = Array.isArray(product?.variants)
    ? product.variants.filter(variant => variant && variant.isActive !== false)
    : [];
  if (activeVariants.length === 0) return productStock;
  const stocks = activeVariants
    .map(variant => getVariantEffectiveStock(variant, product))
    .filter(stock => stock !== null);
  if (stocks.length === 0) return productStock;
  return Math.max(...stocks);
};

export const getProductStockStatus = value => {
  const stock = toStockNumber(value);
  if (stock === null) return 'Stock not set';
  if (stock === 0) return 'Out of Stock';
  if (stock <= 5) return 'Critical Stock';
  if (stock <= 10) return 'Low Stock';
  return 'In Stock';
};

export const getStockStatusClass = status => ({
  'Out of Stock': 'bg-red-50 text-red-800 border-red-200',
  'Critical Stock': 'bg-orange-50 text-orange-800 border-orange-200',
  'Low Stock': 'bg-amber-50 text-amber-800 border-amber-200',
  'In Stock': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Stock not set': 'bg-slate-100 text-slate-600 border-slate-200'
}[status] || 'bg-slate-100 text-slate-600 border-slate-200');
