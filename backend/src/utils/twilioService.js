/**
 * Twilio SMS Service Helper
 * Uses Twilio Messages API with Basic Auth
 */

export const sendTwilioSms = async (toPhoneNumber, messageBody) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;

  if (!accountSid || !authToken || !messagingServiceSid) {
    console.warn('⚠️ Twilio credentials missing in .env. Skipping real SMS dispatch.');
    return { success: false, reason: 'Credentials not configured' };
  }

  // Ensure phone number starts with +91 (or valid E.164 country code)
  let formattedPhone = toPhoneNumber.trim();
  if (!formattedPhone.startsWith('+')) {
    if (formattedPhone.length === 10) {
      formattedPhone = `+91${formattedPhone}`;
    } else {
      formattedPhone = `+${formattedPhone}`;
    }
  }

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const basicAuth = Buffer.from(`${accountSid}:${authToken}`).toString('base64');

  const params = new URLSearchParams();
  params.append('To', formattedPhone);
  params.append('MessagingServiceSid', messagingServiceSid);
  params.append('Body', messageBody);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Twilio API Error:', data);
      return { success: false, error: data.message || 'Twilio send error' };
    }

    console.log(`✅ Twilio SMS sent to ${formattedPhone} [SID: ${data.sid}]`);
    return { success: true, sid: data.sid };
  } catch (err) {
    console.error('❌ Twilio SMS dispatch error:', err.message);
    return { success: false, error: err.message };
  }
};
