/**
 * Email service to handle notifications using Resend API.
 * 
 * NOTE: For production, these should be handled via a server-side API route.
 * For this prototype, we are demonstrating the integration.
 */

export async function sendEmail(to: string, subject: string, html: string) {
  // Try to find the API key in various possible locations
  // VITE_ prefix is required for client-side access in Vite
  const env = (import.meta as any).env;
  const apiKey = env.VITE_Send_API || env.VITE_RESEND_API_KEY || env.RESEND_API_KEY;
  
  if (!apiKey) {
    console.error("[Email Service] CRITICAL ERROR: VITE_Send_API not found in environment.");
    console.warn("[Email Service] To fix: Go to Settings -> Secrets and add VITE_Send_API with your Resend.com API key.");
    return { success: false, error: "API Key missing" };
  }

  // Redacted log for developer feedback
  console.log(`[Email Service] Relaying payload to ${to}...`);

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: 'Bridgelyn Team <onboarding@resend.dev>',
        to: [to],
        subject: subject,
        html: html,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("[Email Service] Resend API Error:", errorData);
      return { success: false, error: errorData.message || "Failed to send email" };
    }

    const data = await response.json();
    console.log("[Email Service] Transmission Successful:", data.id || 'OK');
    return { success: true, data };
  } catch (error) {
    console.error("[Email Service] Relay Error:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

export const ADMIN_EMAIL = 'vuegenixtech@gmail.com';
