import api from './apiClient';

export { API_BASE_URL, resolveImageUrl } from './apiClient';

const responseData = response => response.data;

export const loginAdminApi = (email, password) =>
  api.post('/admin/auth/login', { email, password }).then(responseData);

export const verifyAdminSession = () =>
  api.get('/admin/auth/me').then(responseData);

export const fetchAdminCategories = () =>
  api.get('/categories', { params: { all: true } }).then(responseData);

export const createAdminCategory = categoryData =>
  api.post('/categories', categoryData).then(responseData);

export const updateAdminCategory = (id, categoryData) =>
  api.put(`/categories/${encodeURIComponent(id)}`, categoryData).then(responseData);

export const deleteAdminCategory = id =>
  api.delete(`/categories/${encodeURIComponent(id)}`).then(responseData);

export const fetchAdminCustomers = (params = {}) =>
  api.get('/admin/customers', { params }).then(responseData);

export const fetchAdminCustomerById = id =>
  api.get(`/admin/customers/${encodeURIComponent(id)}`).then(responseData);

export const fetchAdminEnquiries = (params = {}) =>
  api.get('/admin/enquiries/admin', { params }).then(responseData);

export const fetchAdminEnquiryById = id =>
  api.get(`/admin/enquiries/admin/${encodeURIComponent(id)}`).then(responseData);

export const updateAdminEnquiryStatus = (id, status) =>
  api.patch(`/admin/enquiries/admin/${encodeURIComponent(id)}/status`, { status }).then(responseData);

export const updateAdminEnquiryNotes = (id, adminNotes) =>
  api.patch(`/admin/enquiries/admin/${encodeURIComponent(id)}/notes`, { adminNotes }).then(responseData);

export const deleteAdminEnquiry = id =>
  api.delete(`/admin/enquiries/admin/${encodeURIComponent(id)}`).then(responseData);

export const fetchAdminBrands = (params = {}) =>
  api.get('/brands', { params: { activeOnly: false, ...params } }).then(responseData);

export const createAdminBrand = brandData =>
  api.post('/brands', brandData).then(responseData);

export const updateAdminBrand = (id, brandData) =>
  api.put(`/brands/${encodeURIComponent(id)}`, brandData).then(responseData);

export const deleteAdminBrand = id =>
  api.delete(`/brands/${encodeURIComponent(id)}`).then(responseData);

export const uploadAdminBrandImage = (id, file) => {
  const formData = new FormData();
  formData.append('image', file);
  return api.post(`/brands/${encodeURIComponent(id)}/image`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000
  }).then(responseData);
};

export const deleteAdminBrandImage = id =>
  api.delete(`/brands/${encodeURIComponent(id)}/image`).then(responseData);

export const fetchAdminProducts = (params = {}) =>
  api.get('/products', {
    params: { activeOnly: false, limit: 300, fields: 'admin', ...params }
  }).then(responseData);

export const fetchAdminProductById = id =>
  api.get(`/products/admin/${encodeURIComponent(id)}`).then(responseData);

export const createAdminProduct = productData =>
  api.post('/products', productData, { timeout: 120000 }).then(responseData);

export const updateAdminProduct = (id, productData) =>
  api.put(`/products/${encodeURIComponent(id)}`, productData, { timeout: 120000 }).then(responseData);

export const updateAdminProductPrice = (id, pricingData) =>
  api.patch(`/products/${encodeURIComponent(id)}/price`, pricingData).then(responseData);

export const updateAdminProductStock = (id, stock) =>
  api.patch(`/products/${encodeURIComponent(id)}/stock`, { stock }).then(responseData);

export const bulkUpdateAdminProductsPricingStock = items =>
  api.patch('/products/bulk-pricing-stock', { items }).then(responseData);

export const updateAdminProductDescription = (id, descriptionData) =>
  api.patch(`/products/${encodeURIComponent(id)}/description`, descriptionData).then(responseData);

export const deleteAdminProduct = id =>
  api.delete(`/products/${encodeURIComponent(id)}`).then(responseData);

export const fetchAdminOrders = (params = {}) =>
  api.get('/orders', { params }).then(responseData);

export const fetchAdminOrderById = id =>
  api.get(`/orders/${encodeURIComponent(id)}`).then(responseData);

export const updateAdminOrderStatus = (id, data) =>
  api.put(`/orders/${encodeURIComponent(id)}/status`, data).then(responseData);

export const deleteAdminOrder = id =>
  api.delete(`/orders/${encodeURIComponent(id)}`).then(responseData);

export const previewCatalogImportApi = (payload = {}) =>
  api.post('/catalog/preview', payload).then(responseData);

export const confirmCatalogImportApi = payload =>
  api.post('/catalog/confirm-import', payload, { timeout: 120000 }).then(responseData);

// Delivery & Pincode Management
export const fetchAdminDeliverySettings = () =>
  api.get('/pincodes/settings').then(responseData);

export const updateAdminDeliverySettings = settingsData =>
  api.put('/pincodes/settings', settingsData).then(responseData);

export const fetchAdminDeliveryZones = () =>
  api.get('/pincodes/zones').then(responseData);

export const createAdminDeliveryZone = zoneData =>
  api.post('/pincodes/zones', zoneData).then(responseData);

export const updateAdminDeliveryZone = (id, zoneData) =>
  api.put(`/pincodes/zones/${encodeURIComponent(id)}`, zoneData).then(responseData);

export const deleteAdminDeliveryZone = id =>
  api.delete(`/pincodes/zones/${encodeURIComponent(id)}`).then(responseData);

export const fetchAdminPincodes = () =>
  api.get('/pincodes').then(responseData);

export const upsertAdminPincode = pincodeData =>
  api.post('/pincodes', pincodeData).then(responseData);

export const deleteAdminPincode = id =>
  api.delete(`/pincodes/${encodeURIComponent(id)}`).then(responseData);

// Coupon Management
export const fetchAdminCoupons = () =>
  api.get('/coupons/admin').then(responseData);

export const createAdminCoupon = couponData =>
  api.post('/coupons', couponData).then(responseData);

export const updateAdminCoupon = (id, couponData) =>
  api.put(`/coupons/${encodeURIComponent(id)}`, couponData).then(responseData);

export const deleteAdminCoupon = id =>
  api.delete(`/coupons/${encodeURIComponent(id)}`).then(responseData);

export const fetchAdminCouponUsage = code =>
  api.get(`/coupons/${encodeURIComponent(code)}/usage`).then(responseData);
