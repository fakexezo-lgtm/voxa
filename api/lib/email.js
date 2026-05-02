import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendAdminPaymentNotification(paymentData) {
  try {
    const { userEmail, amount, method, reference } = paymentData;
    
    await resend.emails.send({
      from: 'Penvox <onboarding@resend.dev>',
      to: process.env.ADMIN_EMAIL || 'support@penvox.com',
      subject: '🚀 New Payment Submitted - Penvox',
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2>New Payment Received</h2>
          <p>A user has submitted a payment proof for review.</p>
          <hr />
          <p><strong>User Email:</strong> ${userEmail}</p>
          <p><strong>Amount:</strong> ₨${amount}</p>
          <p><strong>Method:</strong> ${method}</p>
          <p><strong>Reference:</strong> ${reference || 'N/A'}</p>
          <hr />
          <p>Please log in to the <a href="${process.env.APP_URL || 'https://penvox.com'}/admin">Admin Dashboard</a> to approve or reject this payment.</p>
        </div>
      `
    });
    return { success: true };
  } catch (error) {
    console.error('[Email Helper] Error sending admin notification:', error);
    return { success: false, error: error.message };
  }
}
