import { GoogleGenAI } from "@google/genai";

// Simple in-memory cache
const cache: Record<string, { data: any; expiry: number }> = {};
const CACHE_TTL = 12 * 60 * 60 * 1000; // 12 hours in milliseconds

// Cooldown state to prevent overloading rate-limited APIs
const cooldowns: Record<string, number> = {};
const COOLDOWN_DURATION = 15 * 60 * 1000; // 15 mins block on hit of 429

// In-flight request de-duplicator on server
const activeRequests: Record<string, Promise<any>> = {};

const JOBS_FALLBACKS = [
  {
    title: "Software Development Engineer (SDE-1)",
    company: "Amazon India",
    location: "Bangalore, India",
    experience: "Entry Level",
    description: "Work on large scale distributed systems and customer-facing features.",
    link: "https://amazon.jobs"
  },
  {
    title: "Associate Product Manager",
    company: "Zomato",
    location: "Gurgaon, India",
    experience: "0-2 years",
    description: "Own product features from ideation to launch in a high-growth environment.",
    link: "https://zomato.com/careers"
  }
];

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { experienceLevel, timeFilter, customQuery } = req.body;
  const cacheKey = `jobs_${experienceLevel}_${timeFilter}_${customQuery || 'none'}`;

  // 1. Check server-side cooldown
  if (cooldowns[cacheKey] && Date.now() < cooldowns[cacheKey]) {
    console.warn(`[Server Cooldown active] Serving cached/fallback jobs due to quota protection.`);
    const fallbackVal = cache[cacheKey]?.data || JOBS_FALLBACKS;
    return res.status(200).json(fallbackVal);
  }

  // 2. Check cache
  if (cache[cacheKey] && Date.now() < cache[cacheKey].expiry) {
    console.log(`Serving cached jobs for ${cacheKey}`);
    return res.status(200).json(cache[cacheKey].data);
  }

  // 3. Consolidated request checks (pooling)
  if (activeRequests[cacheKey]) {
    console.log(`[Consolidation] Parallel jobs lookup detected for ${cacheKey}, reusing core promise.`);
    try {
      const waitResult = await activeRequests[cacheKey];
      return res.status(200).json(waitResult);
    } catch (conErr) {
      console.warn("Consolidated server request failed, returning fallback:", conErr);
      return res.status(200).json(cache[cacheKey]?.data || JOBS_FALLBACKS);
    }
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
          if (i >= 1) currentModel = "gemini-3.1-flash-lite";
          const waitTime = isQuota ? delay * 3 : delay;
          console.warn(`Gemini API ${isQuota ? 'Quota' : 'Busy'} (Jobs), retrying with ${currentModel} in ${waitTime}ms... (Attempt ${i + 1}/${retries})`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          delay *= 2; 
          continue;
        }
        throw err;
      }
    }
  };

  const fetchPromise = (async () => {
    try {
      const currentDate = new Date().toISOString().split('T')[0];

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

      const response = await callWithRetry((model) => ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          toolConfig: {
            includeServerSideToolInvocations: true,
          },
        } as any,
      }));

      const text = response.text || "[]";
      const cleanedText = text.replace(/```json\n?|```/g, "").trim();
      const jobs = JSON.parse(cleanedText);
      const outputData = Array.isArray(jobs) && jobs.length > 0 ? jobs : JOBS_FALLBACKS;

      cache[cacheKey] = {
        data: outputData,
        expiry: Date.now() + CACHE_TTL
      };

      return outputData;
    } catch (aiErr: any) {
      const errStr = (aiErr.message || JSON.stringify(aiErr)).toLowerCase();
      if (errStr.includes("429") || errStr.includes("quota") || errStr.includes("exhausted") || errStr.includes("rate_limit")) {
        console.warn(`[Quota Triggered Cooldown] Setting 15-minute server cooldown for jobs API to safe-keep quota.`);
        cooldowns[cacheKey] = Date.now() + COOLDOWN_DURATION;
      }
      console.warn("AI Generation exhausted/failed for jobs, using fallback:", aiErr.message);
      return cache[cacheKey]?.data || JOBS_FALLBACKS; 
    }
  })();

  activeRequests[cacheKey] = fetchPromise;

  try {
    const finalJobs = await fetchPromise;
    return res.status(200).json(finalJobs);
  } catch (err: any) {
    console.error("Gemini Jobs API Handler Error:", err);
    return res.status(200).json(cache[cacheKey]?.data || JOBS_FALLBACKS);
  } finally {
    delete activeRequests[cacheKey];
  }
}
