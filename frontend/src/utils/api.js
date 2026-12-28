const apiBaseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
let pendingRefresh;

async function refreshCustomer(token) {
  if (!pendingRefresh || pendingRefresh.token !== token) {
    const request = fetch(`${apiBaseUrl}/api/auth/refresh`, {
      method: 'POST', credentials: 'include',
    }).then(async response => {
      const result = response.ok ? await response.json() : null;
      if (localStorage.getItem('user_token') !== token) return null;
      if (result?.success && result.accessToken) {
        localStorage.setItem('user_token', result.accessToken);
        window.dispatchEvent(new Event('itsaathi-auth-state-change'));
        return result.accessToken;
      }
      if ([401, 403].includes(response.status)) {
        localStorage.removeItem('user_token');
        localStorage.removeItem('user');
        window.dispatchEvent(new Event('itsaathi-auth-state-change'));
      }
      return null;
    }).finally(() => {
      if (pendingRefresh?.request === request) pendingRefresh = null;
    });
    pendingRefresh = { token, request };
  }
  return pendingRefresh.request;
}

export const apiFetch = async (path, options = {}) => {
  const url = `${apiBaseUrl}${path}`;
  const headers = new Headers(options.headers || {});
  const send = () => fetch(url, { credentials: 'include', ...options, headers });
  const response = await send();
  const auth = headers.get('Authorization');
  if (response.status !== 401 || !auth?.startsWith('Bearer ')) return response;
  const token = auth.slice(7);
  if (localStorage.getItem('user_token') !== token) return response;
  const refreshed = await refreshCustomer(token);
  if (!refreshed) return response;
  headers.set('Authorization', `Bearer ${refreshed}`);
  return send();
};
