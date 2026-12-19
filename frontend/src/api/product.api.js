import { apiClient } from './client';

export async function fetchProducts(params = {}) {
  const { data } = await apiClient.get('/products', { params });
  return { products: data.data, pagination: data.pagination };
}

export async function createProduct(payload) {
  const { data } = await apiClient.post('/products', payload);
  return data.data;
}

export async function updateProduct(id, payload) {
  const { data } = await apiClient.put(`/products/${id}`, payload);
  return data.data;
}

export async function deleteProduct(id) {
  const { data } = await apiClient.delete(`/products/${id}`);
  return data;
}
