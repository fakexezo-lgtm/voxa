import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendAdminPaymentNotification(paymentData) {
  try {
    const { userEmail, amount, method, reference } = paymentData;

    const fromEmail = process.env.EMAIL_FROM || 'onboarding@resend.dev';
    const adminEmail = process.env.ADMIN_EMAIL || 'support@penvox.com';

    console.log(`[Email Helper] Sending notification From: ${fromEmail} To: ${adminEmail}`);
    
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: adminEmail,
      reply_to: userEmail,
      subject: `₨${amount} Payment Received - ${userEmail.split('@')[0]}`,
      html: `
        <div style="font-family: sans-serif; padding: 40px; background-color: #f9f9f9;">
          <div style="max-width: 600px; margin: 0 auto; background: white; padding: 40px; border-radius: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
            <h2 style="color: #111; margin-bottom: 20px; font-size: 24px;">New Payment Received</h2>
            <p style="color: #666; font-size: 16px; line-height: 1.5;">A user has submitted a payment proof for review.</p>
            
            <div style="background: #f4f4f4; padding: 25px; border-radius: 15px; margin: 30px 0;">
              <p style="margin: 0 0 10px 0;"><strong>User:</strong> <span style="color: #111;">${userEmail}</span></p>
              <p style="margin: 0 0 10px 0;"><strong>Amount:</strong> <span style="color: #111;">₨${amount}</span></p>
              <p style="margin: 0 0 10px 0;"><strong>Method:</strong> <span style="color: #111; text-transform: uppercase;">${method}</span></p>
              <p style="margin: 0;"><strong>Ref:</strong> <span style="color: #111;">${reference || 'N/A'}</span></p>
            </div>
            
            <a href="${process.env.APP_URL || 'https://penvox.com'}/admin" style="display: inline-block; background: #000; color: white; padding: 16px 32px; border-radius: 12px; text-decoration: none; font-weight: bold; margin-top: 10px;">Review in Dashboard</a>
          </div>
        </div>
      `
    });

    if (error) {
      console.error('[Email Helper] Resend error:', error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error) {
    console.error('[Email Helper] Error sending admin notification:', error);
    return { success: false, error: error.message };
  }
}
