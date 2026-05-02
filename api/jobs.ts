import { GoogleGenAI } from "@google/genai";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { experienceLevel, timeFilter, customQuery } = req.body;
  const apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API;

  if (!apiKey) {
    console.error("Gemini API Key is missing");
    return res.status(500).json({ error: "Gemini API Key is not configured." });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    const currentDate = new Date().toISOString().split('T')[0];
    const randomSeed = Math.random().toString(36).substring(7);
    const randomToken = Math.random().toString(36).substring(7);

    const basePrompt = customQuery 
      ? `Find 5-7 distinct, current, LIVE, and ACTIVE job openings in India for "${customQuery}" specifically for ${experienceLevel} candidates. 
         Use your Google Search tool to find REAL, ACTIVE listings on professional job boards.`
      : `Find 5-7 distinct, current, LIVE, and ACTIVE job openings in India for ${experienceLevel} (e.g., software engineering, product management, data science, marketing, finance). 
         Use your Google Search tool to find REAL, ACTIVE listings on professional job boards.`;

    const prompt = `${basePrompt}
    
    Current Date: ${currentDate}
    
    STRICT ACCURACY REQUIREMENTS:
    1. Only include jobs that are currently ACTIVE and accept applications as of ${currentDate}.
    2. USE GOOGLE SEARCH results to identify specific job titles at specific companies. 
    3. The application link MUST be a direct link to the job posting on a major platform (LinkedIn, Foundit, Naukri, or the company's official career page).
    4. Format: JSON array. Every object MUST have "title", "company", "location", "experience", "description", and "link".
    5. Description should be a 2-3 sentence summary of the role.
    
    Example output format:
    [
      {
        "title": "Software Engineer",
        "company": "Google",
        "location": "Bangalore, India",
        "experience": "0-2 years",
        "description": "Building scalable cloud infrastructure using modern technologies.",
        "link": "https://www.google.com/about/careers/applications/jobs/results/..."
      }
    ]
    
    DO NOT provide placeholders or dead links. Every link must be a valid job destination.`;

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
    
    try {
      const jobs = JSON.parse(cleanedText);
      res.status(200).json(jobs);
    } catch (parseErr) {
      console.error("JSON Parse Error:", parseErr, text);
      res.status(200).json([]);
    }
  } catch (err: any) {
    console.error("Gemini API Error:", err);
    res.status(500).json({ error: err.message });
  }
}
