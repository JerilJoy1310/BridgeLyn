import { GoogleGenAI, Type } from "@google/genai";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { base64Data, mimeType, jobTitle, companyName } = req.body;
  const apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API;

  if (!apiKey) {
    console.error("Gemini API Key is missing");
    return res.status(500).json({ error: "Gemini API Key is not configured." });
  }

  if (!base64Data) {
    return res.status(400).json({ error: "No resume data provided." });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    // Use Pro model first, fallback to Flash
    const runAnalysis = async (modelName: string) => {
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

      const response = await ai.models.generateContent({
        model: modelName,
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
      return JSON.parse(text.replace(/```json\n?|```/g, "").trim());
    };

    try {
      const analysis = await runAnalysis("gemini-3.1-pro-preview");
      res.status(200).json(analysis);
    } catch (proErr) {
      console.warn("Pro model failed, trying Flash:", proErr);
      const analysis = await runAnalysis("gemini-3-flash-preview");
      res.status(200).json(analysis);
    }
  } catch (err: any) {
    console.error("Gemini Resume Analysis Error:", err);
    res.status(500).json({ error: err.message });
  }
}
