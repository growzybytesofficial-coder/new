# Mandatory signup verification

New customers and wholesalers verify their mobile number with a six-digit OTP sent via AiSensy WhatsApp. Signup and resend work with email delivery disabled. Resending replaces the code without extending the ten-minute expiry.

OTP_AUTH_ENABLED controls customer login only. Preserve its current value for unchanged login behavior.

Create an approved Authentication template with a copy-code button and a ten-minute expiry. In AiSensy, launch an API Campaign using that template and set it live. Use its exact campaign name, which can differ from the template name.

Add these settings to the root .env or server environment. Keep the API key private. Do not include it in frontend variables, screenshots or chat.

```dotenv
WHATSAPP_OTP_PROVIDER=aisensy
AISENSY_API_KEY=
AISENSY_OTP_CAMPAIGN=
WHATSAPP_OTP_ENABLED=true
```

Set WHATSAPP_OTP_ENABLED=true after configuring the API key and live campaign name and restart the backend. Test signup, login and resend with a consenting test recipient. Confirm that the latest code works and a previous code fails. Check Customers Directory → OTP Activity. Never share the token or a login code in support tickets.

When customer login OTP is enabled, WhatsApp replaces SMS and email for login. Disabling WhatsApp or choosing Meta blocks signup. Staff login uses its existing settings.

The activity list requires customer view permission. Accepted means the provider acknowledged the request. Delivery receipts require a separate trusted integration as described below. Pending can also mean a request was interrupted. Failed may include partial delivery for SMS and email. Activity older than 30 days is hidden and deleted on the next customer OTP request.

For the previous direct Meta integration, explicitly set WHATSAPP_OTP_PROVIDER=meta and configure WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_GRAPH_VERSION, WHATSAPP_OTP_TEMPLATE and WHATSAPP_TEMPLATE_LANGUAGE.

## Activity and delivery receipts

New attempts track code verification and expiry separately from delivery. Older attempts have no verification history. Staff with customer manage permission can resend to the original recipient after 30 seconds. Resends share the customer limit of two per challenge and do not extend its ten-minute lifetime.

Receipt tracking is off by default. A trusted server-side adapter must verify the provider event and map its identifier to the original AiSensy submitted_message_id. Configure a separate random AISENSY_RECEIPT_SECRET on both servers and restart. The adapter posts JSON to /api/auth/otp-receipts over HTTPS with Authorization: Bearer <secret>. Do not use the AiSensy API key here. This endpoint expects normalized receipts and does not directly validate native provider events.

```json
{"submitted_message_id":"<original submission ID>","status":"delivered"}
```

Supported statuses are sent, delivered, read and failed. Read counts as delivered. Without an adapter use AiSensy campaign reports to check delivery.
