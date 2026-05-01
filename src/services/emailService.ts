/**
 * Email service to handle notifications using Resend API.
 * 
 * NOTE: For production, these should be handled via a server-side API route.
 * For this prototype, we are demonstrating the integration.
 */

export async function sendEmail(to: string, subject: string, html: string) {
  const apiKey = (import.meta as any).env.VITE_RESEND_API_KEY || (import.meta as any).env.RESEND_API_KEY;
  
  if (!apiKey) {
    console.warn("RESEND_API_KEY not found. Skipping email sending.");
    return { success: false, error: "API Key missing" };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        from: 'BridgeLyn Support <onboarding@resend.dev>',
        to: [to],
        subject: subject,
        html: html
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to send email');
    }

    return { success: true };
  } catch (error: any) {
    console.error("Resend Email Error:", error);
    return { success: false, error: error.message };
  }
}

export const ADMIN_EMAIL = 'vuegenixtech@gmail.com';
