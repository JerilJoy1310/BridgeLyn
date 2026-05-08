import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface Achievement {
  id: string;
  title: string;
  author: string;
  field: string;
  content: string;
  image: string;
  link: string;
}

export interface Job {
  title: string;
  company: string;
  location: string;
  experience: string;
  description: string;
  link: string;
}

export interface TechEvent {
  id: string;
  name: string;
  date: string;
  location: string;
  organizer: string;
  link: string;
  description: string;
  banner?: string;
}

export const fetchLiveAchievements = async (): Promise<Achievement[]> => {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY missing");
    return [];
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Search for the latest positive news articles (last 30 days) about Indian students achieving great things in tech, research, or social impact. Focus on real student names, specific competitions (like Google GSOC, Microsoft Imagine Cup, university awards), or breakthrough researchers. Include a high-quality relevant Unsplash image URL for each.",
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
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
            required: ["id", "title", "author", "field", "content", "link", "image"]
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (err) {
    console.error("AI Achievements Error:", err);
    return [];
  }
};

export const fetchLiveEvents = async (): Promise<TechEvent[]> => {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY missing");
    return [];
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Search for upcoming global and Indian tech conferences and events in the next 6 months focusing on major tech hubs (like Bangalore, Hyderabad, Pune, SF, London) and virtual gatherings. Ensure a mix of international and domestic Indian events. Include a high-quality relevant Unsplash banner image URL for each event that represents the theme (AI, Web, Cloud, DevFest, etc).",
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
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
              link: { type: Type.STRING },
              banner: { type: Type.STRING }
            },
            required: ["id", "name", "date", "location", "organizer", "link", "banner"]
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (err) {
    console.error("AI Events Error:", err);
    return [];
  }
};

export const fetchLiveJobs = async (customQuery: string = "Entry level software engineer india"): Promise<Job[]> => {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY missing");
    return [];
  }

  try {
    const currentDate = new Date().toISOString().split('T')[0];
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Find 5-7 distinct, current, LIVE job openings in India for "${customQuery}". Use your Google Search tool to find REAL, ACTIVE listings on professional job boards. Current Date: ${currentDate}.`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              company: { type: Type.STRING },
              location: { type: Type.STRING },
              experience: { type: Type.STRING },
              description: { type: Type.STRING },
              link: { type: Type.STRING }
            },
            required: ["title", "company", "location", "experience", "description", "link"]
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (err) {
    console.error("AI Jobs Error:", err);
    return [];
  }
};

/**
 * Interface for AI Candidate Analysis
 */
export interface AnalysisResult {
  score: number;
  reasoning: string;
}

/**
 * AI Powered Candidate Evaluation
 */
export const analyzeCandidate = async (candidateData: any): Promise<AnalysisResult> => {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY missing");
    return { score: 50, reasoning: "AI Service Unavailable" };
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash-latest",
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
    });

    return JSON.parse(response.text || "{}") as AnalysisResult;
  } catch (err) {
    console.error("AI Analysis Error:", err);
    return { score: 50, reasoning: "Analysis currently unavailable." };
  }
};
