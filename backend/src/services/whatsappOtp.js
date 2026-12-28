export const whatsappEnabled = () => process.env.WHATSAPP_OTP_ENABLED === 'true';

export const whatsappProvider = () => process.env.WHATSAPP_OTP_PROVIDER || 'aisensy';

async function sendAiSensyOtp(mobile, otp) {
  const apiKey = process.env.AISENSY_API_KEY?.trim();
  const campaignName = process.env.AISENSY_OTP_CAMPAIGN?.trim();
  if (!apiKey || !campaignName) {
    throw Object.assign(new Error('AiSensy OTP is not configured.'), { statusCode: 503 });
  }
  try {
    const response = await fetch('https://backend.aisensy.com/campaign/t1/api/v2', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey, campaignName, destination: `+${mobile}`, userName: 'IT Saathi Customer',
        templateParams: [otp],
        buttons: [{
          type: 'button', sub_type: 'url', index: '0',
          parameters: [{ type: 'text', text: otp }],
        }],
      }),
    });
    const result = await response.json();
    if (!response.ok || ![true, 'true'].includes(result.success) || !result.submitted_message_id) {
      throw new Error();
    }
    return result.submitted_message_id;
  } catch {
    throw Object.assign(new Error('Could not send a WhatsApp code. Please try again.'), { statusCode: 503 });
  }
}

export async function sendWhatsAppOtp(mobile, otp) {
  const provider = whatsappProvider();
  if (provider === 'aisensy') return sendAiSensyOtp(mobile, otp);
  if (provider !== 'meta') {
    throw Object.assign(new Error('Invalid WhatsApp provider.'), { statusCode: 503 });
  }
  const {
    WHATSAPP_ACCESS_TOKEN: token,
    WHATSAPP_PHONE_NUMBER_ID: sender,
    WHATSAPP_GRAPH_VERSION: version,
    WHATSAPP_OTP_TEMPLATE: name,
    WHATSAPP_TEMPLATE_LANGUAGE: code,
  } = process.env;
  if (!token || !/^\d+$/.test(sender || '') || !/^v\d+\.\d+$/.test(version || '') || !name || !code) {
    throw Object.assign(new Error('WhatsApp OTP is not configured.'), { statusCode: 503 });
  }
  const parameters = [{ type: 'text', text: otp }];
  try {
    const response = await fetch(`https://graph.facebook.com/${version}/${sender}/messages`, {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp', to: mobile, type: 'template',
        template: {
          name, language: { code },
          components: [
            { type: 'body', parameters },
            { type: 'button', sub_type: 'url', index: '0', parameters },
          ],
        },
      }),
    });
    const result = await response.json();
    if (!response.ok || !result.messages?.[0]?.id) throw new Error();
  } catch {
    throw Object.assign(new Error('Could not send a WhatsApp code. Please try again.'), { statusCode: 503 });
  }
}
