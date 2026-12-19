import { apiClient, downloadFileFromApi, printPdfFromApi } from './client';

export async function fetchInvoices(params = {}) {
  const { data } = await apiClient.get('/invoices', { params });
  return { invoices: data.data, pagination: data.pagination };
}

export async function fetchInvoiceById(id) {
  const { data } = await apiClient.get(`/invoices/${id}`);
  return data.data;
}

export async function generateInvoiceFromOrder(orderId) {
  const { data } = await apiClient.post(`/invoices/from-order/${orderId}`);
  return data.data;
}

export async function downloadInvoicePdf(invoiceId, invoiceNumber) {
  await downloadFileFromApi(`/invoices/${invoiceId}/pdf`, `${invoiceNumber || 'invoice'}.pdf`);
}

export async function printInvoicePdf(invoiceId) {
  await printPdfFromApi(`/invoices/${invoiceId}/pdf`);
}
