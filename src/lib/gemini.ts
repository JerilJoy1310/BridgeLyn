import { GoogleGenAI, Type, ThinkingLevel, Modality, GenerateContentResponse } from "@google/genai";

// Helper to get the correct API key
const getApiKey = () => {
  return process.env.GEMINI_API_KEY || "";
};

// Create a fresh instance of GoogleGenAI to ensure it uses the most current key
const getAI = () => {
  const apiKey = getApiKey();
  return new GoogleGenAI({ apiKey });
};

// 1. Gemini Chatbot with Thinking Mode and Tools
export const getChatResponse = async (messages: { role: string; text: string }[], systemInstruction: string, useThinking: boolean = false) => {
  const ai = getAI();
  const model = useThinking ? "gemini-3.1-pro-preview" : "gemini-3-flash-preview";
  const config: any = {
    systemInstruction,
  };

  if (useThinking) {
    config.tools = [{ googleSearch: {} }];
  }

  const response = await ai.models.generateContent({
    model,
    contents: messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })),
    config,
  });

  return response.text || "I couldn't generate a response.";
};

// 1b. Streaming Chat Response
export const getChatResponseStream = async (messages: { role: string; text: string }[], systemInstruction: string, useThinking: boolean = false) => {
  const ai = getAI();
  const model = useThinking ? "gemini-3.1-pro-preview" : "gemini-3-flash-preview";
  const config: any = {
    systemInstruction,
  };

  if (useThinking) {
    config.tools = [{ googleSearch: {} }];
  }

  return await ai.models.generateContentStream({
    model,
    contents: messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })),
    config,
  });
};

// 2. Image Analysis
export const analyzeMedia = async (file: File, prompt: string, mimeType: string) => {
  const ai = getAI();
  const base64Data = await fileToBase64(file);
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType } },
        { text: prompt }
      ]
    }
  });
  return response.text || "No analysis results.";
};

// 3. Audio Transcription
export const transcribeAudio = async (audioBlob: Blob) => {
  const ai = getAI();
  const base64Data = await blobToBase64(audioBlob);
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType: "audio/wav" } },
        { text: "Transcribe this audio accurately." }
      ]
    }
  });
  return response.text || "Transcription failed.";
};

// 4. Text to Speech
export const generateTTS = async (text: string, voiceName: string = "Kore") => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (base64Audio) {
    const binary = atob(base64Audio);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  }
  throw new Error("Failed to generate audio");
};

// 5. Image Generation with Aspect Ratio
export const generateImage = async (prompt: string, aspectRatio: string = "1:1") => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: [{ text: prompt }] },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio as any,
        imageSize: "1K"
      }
    },
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

// 6. Music Generation (Lyria)
export const generateMusic = async (prompt: string, isFullLength: boolean = false) => {
  const ai = getAI();
  const model = isFullLength ? "lyria-3-pro-preview" : "lyria-3-clip-preview";
  const response = await ai.models.generateContentStream({
    model,
    contents: prompt,
  });

  let audioBase64 = "";
  let mimeType = "audio/wav";

  for await (const chunk of response) {
    const parts = chunk.candidates?.[0]?.content?.parts;
    if (!parts) continue;
    for (const part of parts) {
      if (part.inlineData?.data) {
        if (!audioBase64 && part.inlineData.mimeType) {
          mimeType = part.inlineData.mimeType;
        }
        audioBase64 += part.inlineData.data;
      }
    }
  }

  const binary = atob(audioBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
};

// 7. Video Generation (Veo)
export const generateVideo = async (prompt: string, aspectRatio: "16:9" | "9:16" = "16:9") => {
  const ai = getAI();
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-lite-generate-preview',
    prompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await ai.operations.getVideosOperation({ operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("Video generation failed");

  const response = await fetch(downloadLink, {
    method: 'GET',
    headers: { 'x-goog-api-key': getApiKey() },
  });
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

// 8. Search & Maps Grounding
export const getGroundedResponse = async (prompt: string, useMaps: boolean = false) => {
  const ai = getAI();
  const tools: any[] = useMaps ? [{ googleMaps: {} }] : [{ googleSearch: {} }];
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: { tools },
  });
  return {
    text: response.text || "No grounded response available.",
    grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks
  };
};

// 9. Score Application
export const scoreApplication = async (applicationData: any) => {
  const ai = getAI();
  const prompt = `
    You are an expert talent scout for Bridgelyn, a curated high-potential network.
    Analyze the following student application and provide a talent score from 0 to 100.
    
    CRITERIA:
    1. Ambition & Vision (30%): Based on the "Why Bridgelyn" statement. Look for clarity, passion, and long-term thinking.
    2. Proof of Work (50%): Based on the Portfolio link/description. Look for real-world projects, technical depth, or creative execution.
    3. Academic Standing (20%): Based on college, degree, and year.
    
    Application Data:
    Name: ${applicationData.name}
    College: ${applicationData.college}
    Degree: ${applicationData.degree}
    Year: ${applicationData.year}
    Portfolio: ${applicationData.portfolio}
    Statement (Why Bridgelyn): ${applicationData.whyBridgelyn}
    
    Return a JSON object with:
    - "score": (number 0-100)
    - "reasoning": (string, brief explanation of the score)
  `;

  const runScore = async (model: string) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER, description: "The talent score from 0 to 100" },
            reasoning: { type: Type.STRING, description: "Brief explanation of the score" }
          },
          required: ["score", "reasoning"]
        }
      },
    });

    const text = response.text || "{}";
    const result = JSON.parse(text);
    return {
      score: result.score || 50,
      reasoning: result.reasoning || "No reasoning provided."
    };
  };

  try {
    return await runScore("gemini-3-flash-preview");
  } catch (e) {
    console.warn("Flash model failed for scoring:", e);
    return { score: 50, reasoning: "Evaluation failed." };
  }
};

// 10. Project Feedback
export const getProjectFeedback = async (project: { title: string; description: string; link: string; codeSnippet?: string }) => {
  const ai = getAI();
  const prompt = `
    You are an expert technical mentor and industry talent scout for Bridgelyn. 
    Analyze the following student project carefully.
    
    PROJECT DETAILS:
    Title: ${project.title}
    Description: ${project.description}
    Link: ${project.link || 'No link provided'}
    ${project.codeSnippet ? `Code Snippet: ${project.codeSnippet}` : ''}
    
    EVALUATION CRITERIA:
    1. Technical Execution: Evaluate the architecture, tool choice, and implementation logic based on the description and snippet.
    2. Potential Challenges: Identify technical hurdles, scaling issues, or implementation complexities the student might face.
    3. Industry Trends: How does this align with modern tech stacks, market needs, or emerging paradigms?
    4. UX/UI & Product Thinking: Is the solution intuitive?
    
    OUTPUT STRUCTURE (Markdown):
    - ### 🚀 Executive Summary
    - ### 🛠 Technical Deep Dive (Execution & Architecture)
    - ### ⚠️ Potential Challenges & Scaling Hurdles
    - ### 📈 Industry Alignment & Trends
    - ### 💡 Strategic Recommendations for Growth
 
    Tone: Constructive, professional, and intellectually stimulating. Focus on high-potential growth.
  `;
 
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
  });

  return response.text || "No feedback generated.";
};

// 12. AI Skill Matching
export const getMentorSkillMatch = async (studentProfile: any, studentShowcase: any, mentorRecord: any) => {
  const ai = getAI();
  const prompt = `
    Analyze the compatibility between this Student and Mentor for Bridgelyn's elite network.
    
    STUDENT PROFILE:
    Stream: ${studentProfile.stream}
    Skills: ${studentShowcase.skills?.join(', ')}
    Projects: ${studentShowcase.projects?.map((p: any) => p.title).join(', ')}
    
    MENTOR PROFILE:
    Expertise: ${mentorRecord.expertise?.join(', ')}
    Designation: ${mentorRecord.designation} at ${mentorRecord.company}
    Projects: ${mentorRecord.projects?.join(', ')}
    
    TASK:
    1. Identify specific complementary skills where the mentor can help the student grow.
    2. Identify experience overlaps in project domains.
    3. Calculate an "AI Confidence Score" (0-100) for this pairing.
    
    Return a JSON object with:
    - "confidenceScore": (number)
    - "complementaryExpertise": ["string"]
    - "experienceOverlap": ["string"]
    - "pairingSummary": "string"
  `;
 
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          confidenceScore: { type: Type.NUMBER },
          complementaryExpertise: { type: Type.ARRAY, items: { type: Type.STRING } },
          experienceOverlap: { type: Type.ARRAY, items: { type: Type.STRING } },
          pairingSummary: { type: Type.STRING }
        },
        required: ["confidenceScore", "complementaryExpertise", "experienceOverlap", "pairingSummary"]
      }
    }
  });

  const text = response.text || "{}";
  return JSON.parse(text);
};

// 8. Live Job Feeds using Google Search Grounding with Retry Logic & Cache
export const getLiveJobFeeds = async (experienceLevel: string, timeFilter: string = 'posted within the last 30 days', customQuery: string = '', retries = 2) => {
  const cacheKey = `jobs_cache_${experienceLevel}_${customQuery}`.replace(/\s+/g, '_');
  const cached = localStorage.getItem(cacheKey);
  if (cached) {
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp < 30 * 60 * 1000) { // 30 minute cache
      // Async revalidate
      setTimeout(() => {
        fetchWithRetry(0).then(fresh => {
          if (fresh && fresh.length > 0) {
            localStorage.setItem(cacheKey, JSON.stringify({ data: fresh, timestamp: Date.now() }));
          }
        }).catch(() => {});
      }, 0);
      return data;
    }
  }

  const ai = getAI();
  const currentDate = new Date().toISOString().split('T')[0];
  
  const randomSeed = Math.random().toString(36).substring(7);
  const basePrompt = customQuery 
    ? `Find 5-7 distinct, current, LIVE, and ACTIVE job openings in India for "${customQuery}" specifically for ${experienceLevel} candidates. 
       RANDOMIZATION SEED: ${randomSeed}. 
       SHUFFLE RESULTS: Priority for different listings than typical search.`
    : `Find 5-7 distinct, current, LIVE, and ACTIVE job openings in India for ${experienceLevel} (e.g., software engineering, product management, data science, marketing, finance). 
       RANDOMIZATION SEED: ${randomSeed}. 
       SHUFFLE RESULTS: Priority for different listings than typical search.`;

  const randomToken = Math.random().toString(36).substring(7);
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

  const fetchWithRetry = async (attempt: number): Promise<any> => {
    try {
      console.log(`Fetching jobs (Attempt ${attempt + 1})...`);
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview", 
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          includeServerSideToolInvocations: true,
          temperature: 0.9,
          // Controlled generation (JSON mode) is NOT supported with Search tool.
          // We must rely on the prompt and manual parsing.
        } as any,
      });

      const text = response.text || "[]";
      console.log("Raw job feed response:", text);
      
      // Clean up markdown blocks if present
      const cleanedText = text.replace(/```json\n?|```/g, "").trim();
      
      try {
        return JSON.parse(cleanedText);
      } catch (parseErr) {
        console.error("JSON Parse Error on search result:", parseErr);
        // Attempt one more time without search if it fails, or return empty
        return [];
      }
    } catch (err: any) {
      console.error(`Job fetch error (Attempt ${attempt + 1}):`, err);
      if (attempt < retries && (err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED'))) {
        const delay = Math.pow(2, attempt) * 2000;
        await new Promise(resolve => setTimeout(resolve, delay));
        return fetchWithRetry(attempt + 1);
      }
      throw err;
    }
  };

  try {
    return await fetchWithRetry(0);
  } catch (err) {
    console.error("Failed to fetch jobs after retries:", err);
    return [];
  }
};

// 11. Resume Checker (ATS Score & Corrections)
export const checkResume = async (file: File, jobTitle: string, companyName: string) => {
  const ai = getAI();
  const base64Data = await fileToBase64(file);
  const mimeType = file.type || "application/pdf";
  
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

  const analyze = async (model: string) => {
    console.log(`Analyzing resume with ${model}: ${file.name} (${mimeType})`);
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { data: base64Data, mimeType } },
          { text: prompt }
        ]
      },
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
      }
    });

    const text = response.text || "{}";
    console.log(`${model} response:`, text);
    const cleanedText = text.replace(/```json\n?|```/g, '').trim();
    return JSON.parse(cleanedText);
  };

  try {
    return await analyze("gemini-3-flash-preview");
  } catch (e: any) {
    console.error("Analysis model failed:", e);
    throw e;
  }
};

// Helper functions
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });
};

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(blob);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });
};
