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
         RANDOMIZATION SEED: ${randomSeed}. 
         SHUFFLE RESULTS: Priority for different listings than typical search.`
      : `Find 5-7 distinct, current, LIVE, and ACTIVE job openings in India for ${experienceLevel} (e.g., software engineering, product management, data science, marketing, finance). 
         RANDOMIZATION SEED: ${randomSeed}. 
         SHUFFLE RESULTS: Priority for different listings than typical search.`;

    const prompt = `${basePrompt}
    
    Current Date: ${currentDate}
    Request Token: ${randomToken}
    
    CRITICAL: You MUST strictly source these jobs from the following platforms ONLY:
    - LinkedIn: https://www.linkedin.com/jobs/
    - Monster: https://www.monster.com/
    - Foundit: https://www.foundit.in/
    - Naukri: https://www.naukri.com/
    
    STRICT ACCURACY REQUIREMENTS:
    1. Priority for jobs posted TODAY or in the LAST 24 HOURS. 
    2. If very recent jobs are scarce, include those posted within the LAST 7-30 DAYS.
    3. Verify that the job posting is relatively recent. Use the current date (${currentDate}) as the reference.
    4. VARIABILITY: Search specifically for DIFFERENT job segments on each request. Avoid the most "popular" results if possible to provide a fresh batch.
    5. Double-check that the application link is a direct, functional link to the specific job posting on the source platform.
    6. Format the output as a JSON array of objects with keys: title, company, location, experience, description, link.
    Only return the JSON array. Do not include any other text.`;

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
