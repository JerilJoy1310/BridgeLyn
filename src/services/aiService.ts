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
}

const FALLBACK_ACHIEVEMENTS: Achievement[] = [
  {
    id: "f1",
    title: "Bridgelyn Student Wins Global Hackathon",
    author: "Arjun Mehta",
    field: "Software Engineering",
    content: "IIT Bangalore student Arjun Mehta secured the top spot at the International Sustainable Tech Hackathon 2026 for his AI-driven water conservation model.",
    image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80",
    link: "#"
  },
  {
    id: "f2",
    title: "Breakthrough in Decentralized Identity",
    author: "Sara Khan",
    field: "Cybersecurity",
    content: "Sara Khan's research on zero-knowledge proofs for student identity verification was published in the 2026 IEEE Security & Privacy journal.",
    image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80",
    link: "#"
  }
];

const FALLBACK_EVENTS: TechEvent[] = [
  {
    id: "e1",
    name: "India Tech Summit 2026",
    date: "Sept 12-14, 2026",
    location: "Bangalore, India",
    organizer: "NASSCOM",
    description: "The largest gathering of tech innovators and students in Asia, focusing on AI and SaaS.",
    link: "#"
  },
  {
    id: "e2",
    name: "Global Web3 Conference",
    date: "Oct 5, 2026",
    location: "Virtual / SF",
    organizer: "Web3 Foundation",
    description: "Deep dive into the future of decentralized applications and identity.",
    link: "#"
  }
];

const handleAIError = (error: any, type: string) => {
  if (error && error.message && error.message.includes("429")) {
    console.warn(`Quota exceeded for AI ${type}, serving fallback data. Error:`, error.message);
    // Set a cool-down in localStorage to prevent spamming the API when quota is out
    localStorage.setItem(`ai_cooldown_${type.toLowerCase()}`, (Date.now() + 3600000).toString()); // 1 hour cool-down
  } else {
    console.error(`AI ${type} Error:`, error);
  }
};

const isCoolingDown = (type: string) => {
  try {
    const coolDownUntil = localStorage.getItem(`ai_cooldown_${type.toLowerCase()}`);
    if (coolDownUntil && Date.now() < parseInt(coolDownUntil)) {
      return true;
    }
  } catch (e) {
    console.warn("Storage check failed", e);
  }
  return false;
};

// Simple Service Cache
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
const cache: Record<string, { data: any, timestamp: number }> = {};

const getCachedData = (key: string) => {
  const cached = cache[key];
  if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
    return cached.data;
  }
  return null;
};

const setCachedData = (key: string, data: any) => {
  cache[key] = { data, timestamp: Date.now() };
};

export const fetchLiveAchievements = async (): Promise<Achievement[]> => {
  const cached = getCachedData("achievements");
  if (cached) return cached;

  if (isCoolingDown("Achievements")) {
    console.log("AI Achievements is cooling down, using fallback.");
    return FALLBACK_ACHIEVEMENTS;
  }

  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY missing");
    return FALLBACK_ACHIEVEMENTS;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Search for the latest positive news articles from April and May 2026 about Indian students achieving great things in tech, research, or social impact. Focus on real student names, specific competitions (like Google GSOC 2026, university awards), or breakthrough researchers. Current Date: 2026-05-11.",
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
            required: ["id", "title", "author", "field", "content", "link"]
          }
        }
      }
    });

    const result = JSON.parse(response.text || "[]");
    if (result && result.length > 0) {
      setCachedData("achievements", result);
    }
    return result;
  } catch (err) {
    handleAIError(err, "Achievements");
    return FALLBACK_ACHIEVEMENTS;
  }
};

export const fetchLiveEvents = async (): Promise<TechEvent[]> => {
  const cached = getCachedData("events");
  if (cached) return cached;

  if (isCoolingDown("Events")) {
    console.log("AI Events is cooling down, using fallback.");
    return FALLBACK_EVENTS;
  }

  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY missing");
    return FALLBACK_EVENTS;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Search for upcoming global and Indian tech conferences and events scheduled for late 2026 and 2027. Focus on major tech hubs (Bangalore, Hyderabad, Pune, SF, London) and virtual gatherings. Current Date: 2026-05-11.",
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
              link: { type: Type.STRING }
            },
            required: ["id", "name", "date", "location", "organizer", "link"]
          }
        }
      }
    });

    const result = JSON.parse(response.text || "[]");
    if (result && result.length > 0) {
      setCachedData("events", result);
    }
    return result;
  } catch (err) {
    handleAIError(err, "Events");
    return FALLBACK_EVENTS;
  }
};

const FALLBACK_JOBS: Job[] = [
  {
    title: "Junior Full Stack Developer",
    company: "TechNova Solutions",
    location: "Bangalore (Remote Friendly)",
    experience: "0-2 Years",
    description: "Looking for bright minds to join our scaling SaaS team. Proficiency in React and Node.js required.",
    link: "#"
  },
  {
    title: "AI Research Assistant",
    company: "Innovation Labs India",
    location: "Hyderabad",
    experience: "Fresher",
    description: "Join our team working on localized LLMs for Indian languages. Strong Python skills needed.",
    link: "#"
  }
];

export const fetchLiveJobs = async (customQuery: string = "Entry level software engineer india"): Promise<Job[]> => {
  const cacheKey = `jobs_${customQuery}`;
  const cached = getCachedData(cacheKey);
  if (cached) return cached;

  if (isCoolingDown("Jobs")) {
    console.log("AI Jobs is cooling down, using fallback.");
    return FALLBACK_JOBS;
  }

  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY missing");
    return FALLBACK_JOBS;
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

    const result = JSON.parse(response.text || "[]");
    if (result && result.length > 0) {
      setCachedData(cacheKey, result);
    }
    return result;
  } catch (err) {
    handleAIError(err, "Jobs");
    return FALLBACK_JOBS;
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
      model: "gemini-3-flash-preview",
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
