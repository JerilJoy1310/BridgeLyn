import { getLiveJobFeeds } from '../lib/gemini';

// ai instance removed because service now calls server-side endpoints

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
  if (error && error.message && (error.message.includes("429") || error.message.includes("limit"))) {
    console.log(`[AI Guard] Serving cached dataset for dynamic component ${type}.`);
    // 5 minutes for quota
    localStorage.setItem(`ai_cooldown_${type.toLowerCase()}`, (Date.now() + 300000).toString());
  } else {
    console.log(`[AI Guard] Offline fallback state activated for ${type}`);
    // 30 seconds for generic errors to keep it snappy
    localStorage.setItem(`ai_cooldown_${type.toLowerCase()}`, (Date.now() + 30000).toString());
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

// Persistent Service Cache
const CACHE_DURATION = 60 * 60 * 1000; // 60 minutes for persistence
const cache: Record<string, { data: any, timestamp: number }> = {};
const activePromises: Record<string, Promise<any>> = {};

const getCachedData = (key: string) => {
  // Try in-memory memory first
  const memoryCached = cache[key];
  if (memoryCached && (Date.now() - memoryCached.timestamp < CACHE_DURATION)) {
    return memoryCached.data;
  }

  // Try localStorage
  try {
    const localStr = localStorage.getItem(`ai_cache_${key}`);
    if (localStr) {
      const { data, timestamp } = JSON.parse(localStr);
      if (Date.now() - timestamp < CACHE_DURATION) {
        // Sync to memory
        cache[key] = { data, timestamp };
        return data;
      }
    }
  } catch (e) {
    console.warn("Storage read failed", e);
  }
  return null;
};

const setCachedData = (key: string, data: any) => {
  const timestamp = Date.now();
  cache[key] = { data, timestamp };
  try {
    localStorage.setItem(`ai_cache_${key}`, JSON.stringify({ data, timestamp }));
  } catch (e) {
    console.warn("Storage write failed", e);
  }
};

export const fetchLiveAchievements = async (): Promise<Achievement[]> => {
  const cached = getCachedData("achievements");
  if (cached) return cached;

  if (isCoolingDown("Achievements")) {
    console.log("AI Achievements is cooling down, using fallback.");
    return FALLBACK_ACHIEVEMENTS;
  }

  const promiseKey = "achievements";
  if (activePromises[promiseKey]) {
    console.log("Reusing active achievements request...");
    return activePromises[promiseKey];
  }

  const fetchPromise = (async () => {
    try {
      const response = await fetch("/api/ai-news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "Achievements" }),
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);
      const result = await response.json();

      if (result && result.length > 0) {
        setCachedData("achievements", result);
      }
      return result;
    } catch (err) {
      handleAIError(err, "Achievements");
      return FALLBACK_ACHIEVEMENTS;
    } finally {
      delete activePromises[promiseKey];
    }
  })();

  activePromises[promiseKey] = fetchPromise;
  return fetchPromise;
};

export const fetchLiveEvents = async (): Promise<TechEvent[]> => {
  const cached = getCachedData("events");
  if (cached) return cached;

  if (isCoolingDown("Events")) {
    console.log("AI Events is cooling down, using fallback.");
    return FALLBACK_EVENTS;
  }

  const promiseKey = "events";
  if (activePromises[promiseKey]) {
    console.log("Reusing active events request...");
    return activePromises[promiseKey];
  }

  const fetchPromise = (async () => {
    try {
      const response = await fetch("/api/ai-news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "Events" }),
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);
      const result = await response.json();

      if (result && result.length > 0) {
        setCachedData("events", result);
      }
      return result;
    } catch (err) {
      handleAIError(err, "Events");
      return FALLBACK_EVENTS;
    } finally {
      delete activePromises[promiseKey];
    }
  })();

  activePromises[promiseKey] = fetchPromise;
  return fetchPromise;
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

// ... (existing code helper functions)

export const fetchLiveJobs = async (customQuery: string = "Entry level software engineer india"): Promise<Job[]> => {
  const cacheKey = `jobs_${customQuery.replace(/\s+/g, '_')}`;
  const cached = getCachedData(cacheKey);
  if (cached) return cached;

  if (isCoolingDown("Jobs")) {
    console.log("AI Jobs is cooling down, using fallback.");
    return FALLBACK_JOBS;
  }

  const promiseKey = `jobs_${customQuery.replace(/\s+/g, '_')}`;
  if (activePromises[promiseKey]) {
    console.log("Reusing active jobs request...");
    return activePromises[promiseKey];
  }

  const fetchPromise = (async () => {
    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          experienceLevel: "Entry Level (Auto)", 
          timeFilter: 'posted within the last 30 days', 
          customQuery 
        }),
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);
      const result = await response.json();
      
      if (result && result.length > 0) {
        setCachedData(cacheKey, result);
      }
      return result || FALLBACK_JOBS;
    } catch (err) {
      handleAIError(err, "Jobs");
      return FALLBACK_JOBS;
    } finally {
      delete activePromises[promiseKey];
    }
  })();

  activePromises[promiseKey] = fetchPromise;
  return fetchPromise;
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
  try {
    const response = await fetch("/api/analyze-candidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidateData }),
    });

    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return await response.json();
  } catch (err) {
    console.error("AI Analysis Error:", err);
    return { score: 50, reasoning: "Analysis currently unavailable." };
  }
};
