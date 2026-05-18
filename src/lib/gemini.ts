import { GoogleGenAI, Type, ThinkingLevel, Modality, GenerateContentResponse } from "@google/genai";

// Helper to get the correct API key
const getApiKey = () => {
  return process.env.GEMINI_API_KEY || "";
};

// Create a fresh instance of GoogleGenAI to ensure it uses the most current key
const getAI = () => {
  const apiKey = getApiKey();
  return new GoogleGenAI({ 
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build-bridgelyn',
      }
    }
  });
};

/**
 * Robust caller with retries and model switching for mission-critical Gemini features
 */
const callWithRetry = async (
  op: (model: string) => Promise<any>,
  retries = 3,
  delay = 2000,
  context = "General"
) => {
  let lastError: any = null;
  const models = ["gemini-3-flash-preview", "gemini-3.1-flash-lite", "gemini-2.0-flash-exp"];
  
  for (let i = 0; i < retries; i++) {
    const currentModel = models[Math.min(i, models.length - 1)];
    try {
      return await op(currentModel);
    } catch (err: any) {
      lastError = err;
      const errStr = JSON.stringify(err).toLowerCase();
      const isQuota = errStr.includes("429") || errStr.includes("quota") || errStr.includes("exhausted");
      const isTransient = errStr.includes("503") || errStr.includes("500") || errStr.includes("busy") || errStr.includes("overloaded");

      if ((isQuota || isTransient) && i < retries - 1) {
        const waitTime = isQuota ? delay * 4 : delay;
        console.warn(`[Gemini ${context}] ${isQuota ? 'Quota' : 'Busy'}, retrying with ${models[i+1] || currentModel} in ${waitTime}ms...`);
        await new Promise(r => setTimeout(r, waitTime));
        delay *= 2;
        continue;
      }
      throw err;
    }
  }
  throw lastError;
};

// 1. Gemini Chatbot with Thinking Mode and Tools
export const getChatResponse = async (messages: { role: string; text: string }[], systemInstruction: string, useThinking: boolean = false) => {
  const ai = getAI();
  const config: any = { systemInstruction };
  if (useThinking) config.tools = [{ googleSearch: {} }];

  return await callWithRetry(async (modelName) => {
    // If thinking is requested, we stick to pro if possible, but allow fallback for quota
    const model = useThinking ? "gemini-3.1-pro-preview" : modelName;
    const response = await ai.models.generateContent({
      model,
      contents: messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })),
      config,
    });
    return response.text || "I couldn't generate a response.";
  }, 3, 2000, "Chat");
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
  return await callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { data: base64Data, mimeType } },
          { text: prompt }
        ]
      }
    });
    return response.text || "No analysis results.";
  }, 2, 2000, "ImageAnalysis");
};

// 3. Audio Transcription
export const transcribeAudio = async (audioBlob: Blob) => {
  const ai = getAI();
  const base64Data = await blobToBase64(audioBlob);
  return await callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { data: base64Data, mimeType: "audio/wav" } },
          { text: "Transcribe this audio accurately." }
        ]
      }
    });
    return response.text || "Transcription failed.";
  }, 2, 2000, "AudioTranscribe");
};

// 4. Text to Speech
export const generateTTS = async (text: string, voiceName: string = "Kore") => {
  const ai = getAI();
  return await callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
            prebuiltVoiceConfig: { voiceName: voiceName as any },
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
  }, 2, 3000, "TTS");
};

// 5. Image Generation with Aspect Ratio
export const generateImage = async (prompt: string, aspectRatio: string = "1:1") => {
  const ai = getAI();
  return await callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio as any,
        }
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  }, 2, 3000, "ImageGen");
};

// 6. Music Generation (Lyria)
export const generateMusic = async (prompt: string, isFullLength: boolean = false) => {
  const ai = getAI();
  const model = isFullLength ? "gemini-3.1-pro-preview" : "gemini-3-flash-preview";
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
    You are an expert technical mentor and industry talent scout. 
    Analyze the following student project carefully.
    
    PROJECT DETAILS:
    Title: ${project.title}
    Description: ${project.description}
    Link: ${project.link || 'No link provided'}
    ${project.codeSnippet ? `Code Snippet: ${project.codeSnippet}` : ''}
    
    EVALUATION CRITERIA:
    1. Technical Execution: Evaluate the architecture and tool choice.
    2. Scaling: Identify potential hurdles or complexities.
    3. Trends: How does this align with modern tech stacks?
    
    OUTPUT STRUCTURE (Markdown):
    - ### 🚀 Executive Summary
    - ### 🛠 Technical Deep Dive
    - ### ⚠️ Potential Challenges
    - ### 📈 Industry Alignment
    - ### 💡 Strategic Recommendations
 
    Tone: Constructive, professional, and stimulating.
  `;
 
  return await callWithRetry(async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });
    return response.text || "No feedback generated.";
  }, 2, 2000, "ProjectFeedback");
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
      return data;
    }
  }

  const ai = getAI();
  const currentDate = new Date().toISOString().split('T')[0];
  const randomSeed = Math.random().toString(36).substring(7);
  const basePrompt = customQuery 
    ? `Find 5-7 distinct, current, LIVE, and ACTIVE job openings in India for "${customQuery}" specifically for ${experienceLevel} candidates. 
       RANDOMIZATION SEED: ${randomSeed}.`
    : `Find 5-7 distinct, current, LIVE, and ACTIVE job openings in India for ${experienceLevel} (e.g., software engineering, product management, data science). 
       RANDOMIZATION SEED: ${randomSeed}.`;

  const prompt = `${basePrompt}
  Current Date: ${currentDate}
   platforms: LinkedIn, Naukri, Monster, Foundit.
  Format the output as a JSON array of objects with keys: title, company, location, experience, description, link.
  Only return the JSON array.`;

  try {
    return await callWithRetry(async (modelName) => {
      console.log(`[Jobs Fetch] Scanning with ${modelName}...`);
      const response = await ai.models.generateContent({
        model: modelName, 
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          includeServerSideToolInvocations: true,
          temperature: 0.9,
        } as any,
      });

      const text = response.text || "[]";
      const cleanedText = text.replace(/```json\n?|```/g, "").trim();
      return JSON.parse(cleanedText);
    }, retries, 3000, "JobsSearch");
  } catch (err) {
    console.error("Failed to fetch jobs after all retries:", err);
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
