import { apiClient, downloadFileFromApi, printPdfFromApi } from './client';

export async function fetchStockMovements(params = {}) {
  const { data } = await apiClient.get('/inventory/movements', { params });
  return { movements: data.data, pagination: data.pagination };
}

export async function fetchProductLedger(productId) {
  const { data } = await apiClient.get(`/inventory/products/${productId}/ledger`);
  return data.data;
}

export async function printProductLedgerPdf(productId) {
  await printPdfFromApi(`/inventory/products/${productId}/ledger/pdf`);
}

export async function exportProductLedgerExcel(productId, sku) {
  await downloadFileFromApi(
    `/inventory/products/${productId}/ledger/export`,
    `ledger-${sku || 'product'}.xlsx`
  );
}
