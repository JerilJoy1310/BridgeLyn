import { Resend } from "resend";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { to, subject, body, html } = req.body;
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error("RESEND_API_KEY is missing in environment variables");
    return res.status(500).json({ error: "RESEND_API_KEY is not configured. Please add it to your environment variables." });
  }

  try {
    const resend = new Resend(apiKey);
    console.log(`Attempting to send email to: ${to || "default recipients"}`);
    const { data, error } = await resend.emails.send({
      from: "Bridgelyn <onboarding@resend.dev>",
      to: to || ["jeriljoyjoseph2000@gmail.com", "vuegenixtech@gmail.com"],
      subject: subject || "New Application Notification",
      text: body,
      html: html || `<p>${body}</p>`,
    });

    if (error) {
      console.error("Resend API Error:", error);
      return res.status(400).json({ error });
    }

    console.log("Email sent successfully:", data);
    res.status(200).json({ data });
  } catch (err) {
    console.error("Unexpected error sending email:", err);
    res.status(500).json({ error: (err as Error).message });
  }
}
