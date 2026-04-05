import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { Resend } from "resend";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route for Resend Email
  app.post("/api/send-email", async (req, res) => {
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
        from: "Bridgelyn <onboarding@resend.dev>", // Default Resend test domain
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
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
