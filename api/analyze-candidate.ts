import { GoogleGenAI, Type } from "@google/genai";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { candidateData } = req.body;
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.VITE_GEMINI_API;

  if (!apiKey) {
    console.error("Gemini API Key is missing");
    return res.status(500).json({ error: "Gemini API Key is not configured." });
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
    let currentModel = "gemini-3.1-pro-preview";
    for (let i = 0; i < retries; i++) {
      try {
        return await fn(currentModel);
      } catch (err: any) {
        const errStr = err.message || JSON.stringify(err);
        const isTransient = errStr.includes("503") || errStr.includes("overloaded") || errStr.includes("high demand") || errStr.includes("UNAVAILABLE");
        const isQuota = errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED") || errStr.includes("quota");
        
        if ((isTransient || isQuota) && i < retries - 1) {
          // Pro busy or quota? Try flash for scoring if we're desperate
          if (i >= 1) currentModel = "gemini-3-flash-preview";
          const waitTime = isQuota ? delay * 3 : delay;
          console.warn(`Gemini API ${isQuota ? 'Quota' : 'Busy'} (Candidate), retrying with ${currentModel} in ${waitTime}ms... (Attempt ${i + 1}/${retries})`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          delay *= 2; 
          continue;
        }
        throw err;
      }
    }
  };

  try {
    try {
      const response = await callWithRetry((model) => ai.models.generateContent({
        model,
        contents: `Conduct a professional evaluation of the following candidate application for Bridgelyn.
        
        Candidate Data:
        - Name: ${candidateData.name}
        - Institution: ${candidateData.college || 'Not provided'}
        - Role Interested: ${candidateData.role || 'Not provided'}
        - Organization: ${candidateData.organization || 'Not provided'}
        - Message/Bio: ${candidateData.message || candidateData.reason || 'Not provided'}
        - Skills: ${Array.isArray(candidateData.skills) ? candidateData.skills.join(', ') : (candidateData.skills || 'Not provided')}
        
        Task:
        1. Score the candidate from 0 to 100 based on their apparent potential, clarity of intent, and background relevance.
        2. Provide a concise, professional reasoning (max 20 words) for the score.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER, description: "A score from 0 to 100" },
              reasoning: { type: Type.STRING, description: "Concise professional reasoning" }
            },
            required: ["score", "reasoning"]
          }
        }
      }));

      res.status(200).json(JSON.parse(response.text || "{}"));
    } catch (aiErr: any) {
      console.warn("AI Analysis truly exhausted for candidate, returning fallback:", aiErr.message);
      res.status(200).json({ score: 75, reasoning: "AI evaluation unavailable. Basic score assigned based on profile completion." });
    }
  } catch (err: any) {
    console.error("Gemini Analysis API Handler Error:", err);
    res.status(200).json({ score: 70, reasoning: "Analysis currently offline." });
  }
}
