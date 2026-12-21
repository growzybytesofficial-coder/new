const apiBaseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const apiFetch = async (path, options = {}) => {
  const url = `${apiBaseUrl}${path}`;
  const headers = new Headers(options.headers || {});
  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  if (response.status !== 401 || !headers.get('Authorization')?.startsWith('Bearer ')) {
    return response;
  }

  const refreshResponse = await fetch(`${apiBaseUrl}/api/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!refreshResponse.ok) return response;

  const refreshData = await refreshResponse.json();
  if (!refreshData.success || !refreshData.accessToken) return response;

  localStorage.setItem('user_token', refreshData.accessToken);
  window.dispatchEvent(new Event('itsaathi-auth-state-change'));
  headers.set('Authorization', `Bearer ${refreshData.accessToken}`);

  return fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });
};
