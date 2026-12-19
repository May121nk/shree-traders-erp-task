import axios from 'axios';

const TOKEN_KEY = 'shree_erp_token';
const USER_KEY = 'shree_erp_user';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const isLoginRequest = error?.config?.url?.includes('/auth/login');

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export async function downloadFileFromApi(url, fallbackFilename, params = {}) {
  const response = await apiClient.get(url, {
    params,
    responseType: 'blob',
  });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  link.href = blobUrl;
  link.setAttribute('download', match?.[1] || fallbackFilename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

// Print server-generated PDF so DevTools DOM edits cannot alter printed output
export async function printPdfFromApi(url, params = {}) {
  const response = await apiClient.get(url, {
    params,
    responseType: 'blob',
  });
  const blobUrl = window.URL.createObjectURL(
    new Blob([response.data], { type: 'application/pdf' })
  );

  await new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.src = blobUrl;

    const cleanup = () => {
      window.setTimeout(() => {
        iframe.remove();
        window.URL.revokeObjectURL(blobUrl);
      }, 60000);
    };

    iframe.onload = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        cleanup();
      } catch {
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        cleanup();
      }
      resolve();
    };

    iframe.onerror = () => {
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      cleanup();
      resolve();
    };

    document.body.appendChild(iframe);
  });
}

export { apiClient, TOKEN_KEY, USER_KEY };
