import test from 'node:test';
import assert from 'node:assert/strict';
import { sendWhatsAppOtp, whatsappEnabled } from './whatsappOtp.js';

test('WhatsApp OTP uses the configured authentication template and fails closed', async t => {
  const config = {
    WHATSAPP_OTP_ENABLED: 'true', WHATSAPP_OTP_PROVIDER: 'meta', WHATSAPP_GRAPH_VERSION: 'v23.0',
    WHATSAPP_PHONE_NUMBER_ID: '123', WHATSAPP_ACCESS_TOKEN: 'test',
    WHATSAPP_OTP_TEMPLATE: 'login_code', WHATSAPP_TEMPLATE_LANGUAGE: 'en_US',
  };
  for (const [key, value] of Object.entries(config)) {
    const previous = process.env[key];
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
    process.env[key] = value;
  }
  assert.equal(whatsappEnabled(), true);
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ messages: [{ id: 'test' }] }));
  await sendWhatsAppOtp('919000000000', '123456');
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, 'https://graph.facebook.com/v23.0/123/messages');
  const message = JSON.parse(options.body);
  assert.equal(message.to, '919000000000');
  assert.equal(message.template.name, 'login_code');
  assert.deepEqual(message.template.components.map(c => c.parameters[0].text), ['123456', '123456']);
  request.mock.mockImplementation(async () => Response.json({ error: '123456' }, { status: 400 }));
  await assert.rejects(sendWhatsAppOtp('919000000000', '123456'), { statusCode: 503, message: 'Could not send a WhatsApp code. Please try again.' });
  delete process.env.WHATSAPP_ACCESS_TOKEN;
  await assert.rejects(sendWhatsAppOtp('919000000000', '123456'), /not configured/);
  assert.equal(request.mock.callCount(), 2);
});

test('AiSensy submits matching copy-code and body parameters and checks acknowledgement', async t => {
  const saved = process.env;
  process.env = { ...saved, AISENSY_API_KEY: 'test-key', AISENSY_OTP_CAMPAIGN: 'test-login' };
  delete process.env.WHATSAPP_OTP_PROVIDER;
  t.after(() => { process.env = saved; });
  const request = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ success: 'true', submitted_message_id: 'test-message' }));
  await sendWhatsAppOtp('919000000000', '123456');
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, 'https://backend.aisensy.com/campaign/t1/api/v2');
  const payload = JSON.parse(options.body);
  assert.equal(payload.destination, '+919000000000');
  assert.equal(payload.campaignName, 'test-login');
  assert.equal(payload.apiKey, 'test-key');
  assert.deepEqual(payload.templateParams, ['123456']);
  assert.equal(payload.buttons[0].parameters[0].text, '123456');
  for (const result of [{success:false}, {success:'true'}, {error:'123456'}]) {
    request.mock.mockImplementation(async () => Response.json(result));
    await assert.rejects(sendWhatsAppOtp('919000000000', '123456'), {
      statusCode: 503, message: 'Could not send a WhatsApp code. Please try again.',
    });
  }
  delete process.env.AISENSY_API_KEY;
  await assert.rejects(sendWhatsAppOtp('919000000000', '123456'), /not configured/);
  assert.equal(request.mock.callCount(), 4);
});
