export interface CandidateAnalysis {
  score: number;
  reasoning: string;
}

export async function analyzeCandidate(candidateData: any): Promise<CandidateAnalysis> {
  try {
    const response = await fetch('/api/analyze-candidate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ candidateData }),
    });

    if (!response.ok) {
      throw new Error(`Server responded with ${response.status}`);
    }

    return await response.json();
  } catch (err) {
    console.error("AI Analysis failed:", err);
    return {
      score: 50,
      reasoning: "AI analysis encountered an error. Manual review required."
    };
  }
}
