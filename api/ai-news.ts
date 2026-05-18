import { GoogleGenAI, Type } from "@google/genai";

// Simple in-memory cache
const cache: Record<string, { data: any; expiry: number }> = {};
const CACHE_TTL = 12 * 60 * 60 * 1000; // 12 hours in milliseconds

// Fallback data for when everything fails
const STATIC_FALLBACKS: Record<string, any[]> = {
  Achievements: [
    {
      id: "fallback-1",
      title: "Indian Students Top Global Hackathon 2026",
      author: "Tech News Network",
      field: "Artificial Intelligence",
      content: "A team of researchers from IIT Bangalore secured the first position at the International AI Summit 2026 for their work on sustainable energy optimization.",
      link: "https://google.com"
    },
    {
      id: "fallback-2",
      title: "Breakthrough in Low-Cost Medical Imaging",
      author: "Science Daily India",
      field: "Bio-Tech",
      content: "Student researchers have developed a mobile-based imaging system to help rural clinics diagnose early-stage complications.",
      link: "https://google.com"
    }
  ],
  Events: [
    {
      id: "evt-f-1",
      name: "Global Tech Summit 2026",
      date: "Nov 15-18, 2026",
      location: "Bangalore, India",
      organizer: "GTS Union",
      description: "A premier gathering of industry leaders and students to discuss the future of decentralized computing.",
      link: "https://google.com"
    },
    {
      id: "evt-f-2",
      name: "Research Expo 2026",
      date: "Dec 05, 2026",
      location: "Virtual",
      organizer: "Academic Alliance",
      description: "Showcasing the best student research papers from across Asia.",
      link: "https://google.com"
    }
  ]
};

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { type } = req.body;
  
  // Check cache first
  const cacheKey = `news_${type}`;
  if (cache[cacheKey] && Date.now() < cache[cacheKey].expiry) {
    console.log(`Serving cached data for ${type}`);
    return res.status(200).json(cache[cacheKey].data);
  }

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
    let currentModel = "gemini-3-flash-preview";
    for (let i = 0; i < retries; i++) {
      try {
        return await fn(currentModel);
      } catch (err: any) {
        const errStr = err.message || JSON.stringify(err);
        const isTransient = errStr.includes("503") || errStr.includes("overloaded") || errStr.includes("high demand") || errStr.includes("UNAVAILABLE");
        const isQuota = errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED") || errStr.includes("quota");
        
        if ((isTransient || isQuota) && i < retries - 1) {
          // Fallback to flash-lite on repeated failures
          if (i >= 1) currentModel = "gemini-3.1-flash-lite";
          
          const waitTime = isQuota ? delay * 3 : delay;
          console.warn(`Gemini API ${isQuota ? 'Quota' : 'Busy'} (${type}), retrying with ${currentModel} in ${waitTime}ms... (Attempt ${i + 1}/${retries})`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          delay *= 2; 
          continue;
        }
        throw err;
      }
    }
  };

  try {
    let prompt = "";
    let schema: any = {};

    if (type === "Achievements") {
      prompt = "Search for the latest positive news articles from April and May 2026 about Indian students achieving great things in tech, research, or social impact. Focus on real student names, specific competitions (like Google GSOC 2026, university awards), or breakthrough researchers. Current Date: 2026-05-18.";
      schema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            field: { type: Type.STRING },
            content: { type: Type.STRING },
            image: { type: Type.STRING },
            link: { type: Type.STRING }
          },
          required: ["id", "title", "author", "field", "content", "link"]
        }
      };
    } else if (type === "Events") {
      prompt = "Search for upcoming global and Indian tech conferences and events scheduled for late 2026 and 2027. Focus on major tech hubs (Bangalore, Hyderabad, Pune, SF, London) and virtual gatherings. Current Date: 2026-05-11.";
      schema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            date: { type: Type.STRING },
            location: { type: Type.STRING },
            organizer: { type: Type.STRING },
            description: { type: Type.STRING },
            link: { type: Type.STRING }
          },
          required: ["id", "name", "date", "location", "organizer", "link"]
        }
      };
    } else {
      return res.status(400).json({ error: "Invalid type requested" });
    }

    try {
      const response = await callWithRetry((model) => ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          toolConfig: {
            includeServerSideToolInvocations: true,
          },
          responseMimeType: "application/json",
          responseSchema: schema
        } as any,
      }));

      const text = response.text || "[]";
      const cleanedText = text.replace(/```json\n?|```/g, "").trim();
      const data = JSON.parse(cleanedText);
      
      // Update cache
      cache[cacheKey] = {
        data: Array.isArray(data) && data.length > 0 ? data : (STATIC_FALLBACKS[type] || []),
        expiry: Date.now() + CACHE_TTL
      };

      res.status(200).json(cache[cacheKey].data);
    } catch (aiErr: any) {
      console.warn(`AI Generation exhausted for ${type}, using static fallback:`, aiErr.message);
      res.status(200).json(STATIC_FALLBACKS[type] || []); 
    }
  } catch (err: any) {
    console.error("Gemini News API Handler Error:", err);
    res.status(200).json([]); // Always return successful empty array on errors
  }
}
