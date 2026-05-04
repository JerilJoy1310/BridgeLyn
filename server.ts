import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { Resend } from "resend";
import cors from "cors";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  app.use(express.json({ limit: '10mb' }));
  app.use(cors());

  const resendKey = process.env.VITE_Send_API || process.env.RESEND_API_KEY;
  const resend = new Resend(resendKey);
  const APP_URL = process.env.VITE_APP_URL || "http://localhost:3000";
  const geminiApiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API;

  const ai = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;

  // API Route: Live Job Feeds
  app.post("/api/jobs", async (req, res) => {
    const { experienceLevel, customQuery } = req.body;
    
    if (!ai) {
      return res.status(500).json({ error: "Gemini API Key missing on server" });
    }

    try {
      const currentDate = new Date().toISOString().split('T')[0];
      const prompt = `Find 5-7 distinct, current, LIVE job openings in India for "${customQuery || experienceLevel}" candidates. 
         Use your Google Search tool to find REAL, ACTIVE listings on professional job boards.
         Current Date: ${currentDate}.
         
         STRICT ACCURACY REQUIREMENTS:
         1. Only include jobs that are currently ACTIVE and accept applications as of ${currentDate}.
         2. USE GOOGLE SEARCH results to identify specific job titles at specific companies. 
         3. The application link MUST be a direct link to the job posting on a major platform (LinkedIn, Foundit, Naukri, or the company's official career page).
         4. Format: JSON array. Every object MUST have "title", "company", "location", "experience", "description", and "link".
         5. Only return strictly valid JSON. No markdown blocks.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          toolConfig: {
            includeServerSideToolInvocations: true,
          },
        } as any,
      });

      const text = response.text || "[]";
      const cleanedText = text.replace(/```json\n?|```/g, "").trim();
      res.json(JSON.parse(cleanedText));
    } catch (err) {
      console.error("Job API Error:", err);
      res.status(500).json({ error: String(err) });
    }
  });

  // API Route: Analyze Resume
  app.post("/api/analyze-resume", async (req, res) => {
    const { base64Data, mimeType, jobTitle, companyName } = req.body;

    if (!ai) {
      return res.status(500).json({ error: "Gemini API Key missing on server" });
    }

    try {
      const prompt = `Analyze this resume for the role "${jobTitle}" at "${companyName || 'any company'}". 
        Return JSON with score (0-100), corrections (array of issues/suggestions), and summary.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{
          role: "user",
          parts: [
            { inlineData: { data: base64Data, mimeType: mimeType || "application/pdf" } },
            { text: prompt }
          ]
        }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              corrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    issue: { type: Type.STRING },
                    suggestion: { type: Type.STRING },
                    impact: { type: Type.STRING }
                  },
                  required: ["category", "issue", "suggestion", "impact"]
                }
              },
              summary: { type: Type.STRING }
            },
            required: ["score", "corrections", "summary"]
          }
        } as any,
      });

      const text = response.text || "{}";
      res.json(JSON.parse(text.replace(/```json\n?|```/g, "").trim()));
    } catch (err) {
      console.error("Resume API Error:", err);
      res.status(500).json({ error: String(err) });
    }
  });

  // API Route: Analyze Candidate
  app.post("/api/analyze-candidate", async (req, res) => {
    const { candidateData } = req.body;
    
    if (!ai) {
      return res.status(500).json({ error: "Gemini API Key missing on server" });
    }

    try {
      const prompt = `
        Conduct a professional evaluation of the following candidate application for Bridgelyn.
        Bridgelyn is a premier talent platform connecting top students and mentors.
        
        Candidate Data:
        - Name: ${candidateData.name}
        - Institution: ${candidateData.college || 'Not provided'}
        - Role Interested: ${candidateData.role || 'Not provided'}
        - Organization: ${candidateData.organization || 'Not provided'}
        - Message/Bio: ${candidateData.message || candidateData.reason || 'Not provided'}
        - Skills: ${Array.isArray(candidateData.skills) ? candidateData.skills.join(', ') : (candidateData.skills || 'Not provided')}
        
        Task:
        1. Score the candidate from 0 to 100 based on their apparent potential, clarity of intent, and background relevance.
        2. Provide a concise, professional reasoning (max 20 words) for the score.
        
        Output Format (JSON):
        {
          "score": number,
          "reasoning": "string"
        }
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              reasoning: { type: Type.STRING }
            },
            required: ["score", "reasoning"]
          }
        } as any,
      });

      const text = response.text || "{}";
      res.json(JSON.parse(text.replace(/```json\n?|```/g, "").trim()));
    } catch (err) {
      console.error("AI Candidate Analysis Error:", err);
      res.status(500).json({ error: String(err) });
    }
  });

  // Generic API: Send Email (Proxied to keep API key safe and avoid CORS)
  app.post("/api/send-email", async (req, res) => {
    const { to, subject, html, from } = req.body;
    
    if (!resendKey) {
      console.error("[Backend] 🛑 VITE_Send_API missing. Please set VITE_Send_API in Vercel environment variables.");
      return res.status(500).json({ error: "Email configuration missing on server (VITE_Send_API)" });
    }

    try {
      console.log(`[Backend] Attempting to send email to: ${to}`);
      const { data, error } = await resend.emails.send({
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
      const { data, error } = await resend.emails.send({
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
      await resend.emails.send({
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
      const { data, error } = await resend.emails.send({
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
