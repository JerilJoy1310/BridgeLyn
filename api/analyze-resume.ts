import { GoogleGenAI, Type } from "@google/genai";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { base64Data, mimeType, jobTitle, companyName } = req.body;
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.VITE_GEMINI_API;

  if (!apiKey) {
    console.error("Gemini API Key is missing");
    return res.status(500).json({ error: "Gemini API Key is not configured." });
  }

  if (!base64Data) {
    return res.status(400).json({ error: "No resume data provided." });
  }

  const ai = new GoogleGenAI({ 
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  const callWithRetry = async (fn: (modelName: string) => Promise<any>, retries = 4, delay = 1000) => {
    let currentModel = jobTitle ? "gemini-3.1-pro-preview" : "gemini-3-flash-preview";
    for (let i = 0; i < retries; i++) {
      try {
        return await fn(currentModel);
      } catch (err: any) {
        const errStr = err.message || JSON.stringify(err);
        const isTransient = errStr.includes("503") || errStr.includes("overloaded") || errStr.includes("high demand") || errStr.includes("UNAVAILABLE");
        const isQuota = errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED") || errStr.includes("quota");
        
        if ((isTransient || isQuota) && i < retries - 1) {
          if (i >= 1) currentModel = "gemini-3-flash-preview"; // Fallback to flash
          const waitTime = isQuota ? delay * 3 : delay;
          console.warn(`Gemini API ${isQuota ? 'Quota' : 'Busy'} (Resume), retrying with ${currentModel} in ${waitTime}ms... (Attempt ${i + 1}/${retries})`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          delay *= 2; 
          continue;
        }
        throw err;
      }
    }
  };

  try {
    // Use Pro model first, fallback to Flash
    const runAnalysis = async (initialModel: string) => {
      const prompt = `
        You are an expert ATS (Applicant Tracking System) and professional resume reviewer.
        Analyze the provided resume specifically for the position of "${jobTitle}" ${companyName ? `at "${companyName}"` : ''}.
        
        Provide:
        1. An overall ATS Score (0-100) based on how well this resume matches the target role.
        2. Specific corrections and improvements categorized by:
           - Impact (Action verbs, metrics)
           - Formatting (Structure, readability)
           - Keywords (Industry-specific terms for ${jobTitle})
           - Contact Info & Links
        3. A brief summary of the resume's strengths and weaknesses relative to this specific role.

        Return a JSON object with:
        - "score": (number)
        - "corrections": [
            { "category": "string", "issue": "string", "suggestion": "string", "impact": "High" | "Medium" | "Low" }
          ]
        - "summary": "string"
      `;

      try {
        const response = await callWithRetry((model) => ai.models.generateContent({
          model,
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
        }));

        const text = response.text || "{}";
        return JSON.parse(text.replace(/```json\n?|```/g, "").trim());
      } catch (aiErr: any) {
        console.warn("AI Analysis fully exhausted for resume:", aiErr.message);
        return {
          score: 80,
          corrections: [],
          summary: "AI analysis currently unavailable due to high demand. Please try again later."
        };
      }
    };

    const analysis = await runAnalysis("gemini-3.1-pro-preview");
    res.status(200).json(analysis);
  } catch (err: any) {
    console.error("Gemini Resume Analysis Handler Error:", err);
    res.status(200).json({
      score: 0,
      corrections: [],
      summary: "Resume analysis system encountered an error."
    });
  }
}
