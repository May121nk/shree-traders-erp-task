import { apiClient, downloadFileFromApi, printPdfFromApi } from './client';

export async function fetchOrders(params = {}) {
  const { data } = await apiClient.get('/orders', { params });
  return { orders: data.data, pagination: data.pagination };
}

export async function fetchOrderById(id) {
  const { data } = await apiClient.get(`/orders/${id}`);
  return data.data;
}

export async function createOrder(payload) {
  const { data } = await apiClient.post('/orders', payload);
  return data.data;
}

export async function updateOrder(id, payload) {
  const { data } = await apiClient.put(`/orders/${id}`, payload);
  return data.data;
}

export async function confirmOrder(id) {
  const { data } = await apiClient.post(`/orders/${id}/confirm`);
  return data.data;
}

export async function cancelOrder(id, reason = '') {
  const { data } = await apiClient.post(`/orders/${id}/cancel`, { reason });
  return data.data;
}

export async function exportOrdersExcel(params = {}) {
  await downloadFileFromApi('/orders/export', 'shree-traders-orders.xlsx', params);
}

export async function printOrderPdf(orderId) {
  await printPdfFromApi(`/orders/${orderId}/pdf`);
}
