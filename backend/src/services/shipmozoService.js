import { deleteIntegrationRecord, getIntegrationRecord, saveIntegrationRecord, updateIntegrationSettings } from './integrationCredentialStore.js';

const PROVIDER = 'shipmozo';
const BASE_URL = 'https://shipping-api.com/app/api/v1';

export const getShipmozoRecord = () => getIntegrationRecord(PROVIDER);

export const saveShipmozoConnection = async (credentials, settings = {}) => {
  return saveIntegrationRecord(PROVIDER, credentials, settings);
};

export const updateShipmozoSettings = (settings) => updateIntegrationSettings(PROVIDER, settings);

export const disconnectShipmozo = () => deleteIntegrationRecord(PROVIDER);

export const shipmozoRequest = async (credentials, endpoint, { method = 'GET', body, queryParams } = {}) => {
  const url = new URL(`${BASE_URL}/${endpoint.replace(/^\/+/, '')}`);
  Object.entries(queryParams || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  });

  const response = await fetch(url, {
    redirect: 'error',
    method,
    headers: {
      'Content-Type': 'application/json',
      'public-key': credentials.publicKey,
      'private-key': credentials.privateKey,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(30000),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || typeof payload !== 'object' || !Object.keys(payload).length ||
      String(payload.result) === '0' || payload.result === false || payload.success === false) {
    const details = payload?.data?.error ?? payload?.errors ?? payload?.error;
    const messages = (typeof details === 'string' ? [details] : Object.values(details || {}).flat())
      .filter(value => typeof value === 'string' && value.trim());
    const error = new Error(messages.join(' ') || payload?.message || `Shipmozo request failed (${response.status})`);
    error.statusCode = response.status >= 400 && response.status < 500 ? 400 : 502;
    throw error;
  }
  return payload;
};

export const shipmozoData = (payload) => payload?.data ?? payload;

