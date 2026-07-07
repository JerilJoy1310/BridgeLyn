import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { Resend } from "resend";
import cors from "cors";

// Import API Handlers
import aiNewsHandler from "./api/ai-news.js";
import analyzeCandidateHandler from "./api/analyze-candidate.js";
import analyzeResumeHandler from "./api/analyze-resume.js";
import jobsHandler from "./api/jobs.js";

// PostgreSQL & SQL Connect API controllers
import { getPostgresFeed, createPostgresPost, togglePostgresLike } from "./api/posts-postgres.js";
import { checkPostgresStatus, initializeSchema, runPlaygroundQuery } from "./api/postgres-admin.js";
import { syncUser, saveProfile, submitRecruiterApplication, getRecruiters, getSignupStats } from "./api/users-postgres.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  const resendKey = process.env.VITE_Send_API || process.env.RESEND_API_KEY;
  const resend = resendKey ? new Resend(resendKey) : null;
  const APP_URL = process.env.VITE_APP_URL || "http://localhost:3000";

  // Generic API: Send Email
  app.post("/api/send-email", async (req, res) => {
    const { to, subject, html, from } = req.body;
    
    if (!resendKey) {
      console.error("[Backend] 🛑 VITE_Send_API missing. Please set VITE_Send_API in Vercel environment variables.");
      return res.status(500).json({ error: "Email configuration missing on server (VITE_Send_API)" });
    }

    try {
      console.log(`[Backend] Attempting to send email to: ${to}`);
      const { data, error } = await resend!.emails.send({
        from: from || "BridgeLyn Team <no-reply@bridgelyn.in>",
        to: Array.isArray(to) ? to : [to],
        subject: subject,
        html: html,
      });

      if (error) {
        console.error("[Backend] Resend API Error:", error);
        return res.status(400).json({ 
          error: error.message, 
          suggestion: "Ensure the 'from' address uses your verified domain in Resend."
        });
      }
      
      console.log("[Backend] Email sent successfully:", data?.id);
      res.json({ data });
    } catch (err) {
      console.error("[Backend] Internal Server Error during email dispatch:", err);
      res.status(500).json({ error: String(err) });
    }
  });

  // API: Send Conference Registration Email
  app.post("/api/notify-conference", async (req, res) => {
    const { email, userName, conferenceName, date } = req.body;
    
    if (!resendKey) {
      console.warn("RESEND_API_KEY not found. Skipping email.");
      return res.status(200).json({ status: "skipped", reason: "no_api_key" });
    }

    try {
      const { data, error } = await resend!.emails.send({
        from: "BridgeLyn Team <no-reply@bridgelyn.in>",
        to: [email],
        subject: `Registration Confirmed: ${conferenceName}`,
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
            <h1 style="color: #4f46e5;">Registration Confirmed!</h1>
            <p>Hi ${userName},</p>
            <p>You have successfully registered for <strong>${conferenceName}</strong>.</p>
            <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0;"><strong>Event Date:</strong> ${date}</p>
            </div>
            <p>We look forward to seeing you there!</p>
            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="font-size: 12px; color: #64748b;">This is an automated notification from Bridgelyn Platform.</p>
          </div>
        `,
      });

      if (error) return res.status(400).json({ error });
      res.json({ data });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  // API: Request Recruiter Authorization
  app.post("/api/request-authorization", async (req, res) => {
    const { recruiterEmail, recruiterId, recruiterName } = req.body;
    const adminEmail = "vuegenixtech@gmail.com";

    if (!resendKey) {
      console.warn("RESEND_API_KEY not found. Sending to console.");
      return res.json({ status: "simulated", authUrl: `${APP_URL}/dashboard?authorize=${recruiterId}` });
    }

    try {
      // Notify Admin
      await resend!.emails.send({
        from: "BridgeLyn Admin <no-reply@bridgelyn.in>",
        to: [adminEmail],
        subject: `Authorization Request: ${recruiterName}`,
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
            <h1 style="color: #4f46e5;">New Recruiter Authorization Request</h1>
            <p>A new recruiter is requesting access to download user data.</p>
            <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Name:</strong> ${recruiterName}</p>
              <p><strong>Email:</strong> ${recruiterEmail}</p>
              <p><strong>ID:</strong> ${recruiterId}</p>
            </div>
            <a href="${APP_URL}/dashboard?authorize=${recruiterId}" 
               style="display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">
              Authorize Link Here
            </a>
            <p style="margin-top: 20px; font-size: 12px; color: #64748b;">BridgeLyn Supreme Authority Portal</p>
          </div>
        `,
      });

      // Confirm to Recruiter
      const { data, error } = await resend!.emails.send({
        from: "BridgeLyn Team <no-reply@bridgelyn.in>",
        to: [recruiterEmail],
        subject: "Authorization Request Received - BridgeLyn",
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
            <h2 style="color: #4f46e5;">Hello ${recruiterName},</h2>
            <p>We have received your request for authorization to access user data on the Bridgelyn platform.</p>
            <p>Our administrators have been notified and will review your request shortly.</p>
            <p>You will receive a notification once your access is approved.</p>
            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="font-size: 12px; color: #64748b;">The Bridgelyn Team</p>
          </div>
        `,
      });

      if (error) return res.status(400).json({ error });
      res.json({ data });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });

  // AI API Handlers
  app.post("/api/ai-news", aiNewsHandler);
  app.post("/api/analyze-candidate", analyzeCandidateHandler);
  app.post("/api/analyze-resume", analyzeResumeHandler);
  app.post("/api/jobs", jobsHandler);

  // PostgreSQL & SQL Connect API Routes
  app.get("/api/postgres/status", checkPostgresStatus);
  app.post("/api/postgres/init-schema", initializeSchema);
  app.post("/api/postgres/query", runPlaygroundQuery);
  app.get("/api/postgres/posts", getPostgresFeed);
  app.post("/api/postgres/posts", createPostgresPost);
  app.post("/api/postgres/posts/like", togglePostgresLike);
  app.post("/api/postgres/users/sync", syncUser);
  app.post("/api/postgres/users/profile", saveProfile);
  app.post("/api/postgres/users/recruiter-app", submitRecruiterApplication);
  app.get("/api/postgres/users/recruiters", getRecruiters);
  app.get("/api/postgres/users/signup-stats", getSignupStats);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    // Explicit fallback for dev
    app.get("*", (req, res, next) => {
      // Logic: if it's an API route or file, let Vite/Express handle it. 
      // Otherwise, serve index.html for SPA routes.
      if (req.path.startsWith('/api') || req.path.includes('.')) {
        return next();
      }
      res.sendFile(path.join(process.cwd(), "index.html"));
    });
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
