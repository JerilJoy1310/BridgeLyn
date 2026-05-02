/**
 * Email service to handle notifications using Resend API.
 * 
 * NOTE: For production, these should be handled via a server-side API route.
 * For this prototype, we are demonstrating the integration.
 */

export async function sendEmail(to: string, subject: string, html: string) {
  try {
    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to, subject, html }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[Email Service] ❌ Backend Error:", data.error);
      return { success: false, error: data.error || "Failed to send email" };
    }

    console.log("[Email Service] ✅ Sync Successful:", data.data?.id || "Sent");
    return { success: true, data: data.data };
  } catch (error) {
    console.error("[Email Service] Proxy Error:", error);
    return { success: false, error: error instanceof Error ? error.message : "Backend unreachable" };
  }
}

export const ADMIN_EMAIL = 'vuegenixtech@gmail.com';
