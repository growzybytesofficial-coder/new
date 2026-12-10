const API_URL = 'https://backend.aisensy.com/campaign/t1/api/v2';

export const sendAiSensyTemplate = async ({ apiKey, campaignName, destination, userName, templateParams }) => {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apiKey,
      campaignName,
      destination,
      userName,
      source: 'IT SAATHI Admin',
      media: {},
      templateParams,
      tags: [],
      attributes: {},
      buttons: [],
      carouselCards: [],
      location: {},
      paramsFallbackValue: {},
    }),
    signal: AbortSignal.timeout(20000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result?.success === false || result?.success === 'false') {
    const error = new Error(result?.errorMessage || result?.message || `AiSensy request failed (${response.status})`);
    error.statusCode = response.status >= 400 && response.status < 500 ? 400 : 502;
    error.aisTraceId = result?.aisTraceId;
    throw error;
  }
  return result;
};
