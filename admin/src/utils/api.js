const apiBaseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
let refreshRequest = null;

const refreshAdminToken = () => {
  if (!refreshRequest) {
    refreshRequest = fetch(`${apiBaseUrl}/api/auth/admin-refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) return 'expired';
        if (!response.ok) return 'unavailable';
        const payload = await response.json().catch(() => ({}));
        if (!payload.success || !payload.accessToken) return 'unavailable';
        localStorage.setItem('admin_token', payload.accessToken);
        return 'refreshed';
      })
      .catch((error) => {
        console.error('Admin session refresh request failed:', error);
        return 'unavailable';
      })
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
};

const requestWithToken = (path, options, token) => {
  const headers = new Headers(options.headers);
  if (token && token !== 'undefined' && token !== 'null') {
    headers.set('Authorization', `Bearer ${token}`);
  } else {
    headers.delete('Authorization');
  }

  return fetch(`${apiBaseUrl}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });
};

export const apiFetch = async (path, options = {}) => {
  const token = localStorage.getItem('admin_token');
  const response = await requestWithToken(path, options, token);
  const isLoginRequest = path.startsWith('/api/auth/admin-login') ||
    path.startsWith('/api/auth/verify-admin-login-otp') ||
    path.startsWith('/api/auth/admin-refresh') ||
    path.startsWith('/api/auth/admin-logout');
  if (response.status !== 401 || !token || isLoginRequest) return response;

  const refreshStatus = await refreshAdminToken();
  if (refreshStatus !== 'refreshed') {
    if (refreshStatus !== 'expired') return response;
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    window.dispatchEvent(new Event('admin-session-expired'));
    return response;
  }

  return requestWithToken(path, options, localStorage.getItem('admin_token'));
};
