import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Image, Video, Music, Search, MapPin, Sparkles, Download, Loader2, Play, Pause, ChevronDown } from 'lucide-react';
import { generateImage, generateVideo, generateMusic, getGroundedResponse } from '../lib/gemini';
import { auth, signInWithGoogle } from '../firebase';

type Tool = 'image' | 'video' | 'music' | 'search' | 'maps';

export default function AIGenerator() {
  const [activeTool, setActiveTool] = useState<Tool>('image');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [grounding, setGrounding] = useState<any[]>([]);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    // Check for authentication
    if (!auth.currentUser) {
      try {
        await signInWithGoogle();
        return;
      } catch (error) {
        console.error("Login failed:", error);
        return;
      }
    }

    // Check for API key if using paid models (only in AI Studio)
    const paidTools: Tool[] = ['image', 'video', 'music'];
    if (paidTools.includes(activeTool)) {
      const aistudio = (window as any).aistudio;
      if (aistudio) {
        const hasKey = await aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await aistudio.openSelectKey();
          return;
        }
      }
    }

    setIsGenerating(true);
    setResult(null);
    setGrounding([]);

    try {
      window.open('https://gemini.google.com/', '_blank');
    } catch (error) {
      console.error("Redirect error:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="py-16 px-6 bg-[#020617]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight font-display">AI Assistant</h2>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto font-medium leading-relaxed">
            Access the world's most capable AI models directly through Bridgelyn.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 md:gap-12">
          {/* Sidebar Tools */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 md:gap-4">
            {[
              { id: 'image', icon: Image, label: 'Image Generation', desc: 'Create professional headshots or portfolio assets.' },
              { id: 'video', icon: Video, label: 'Video (Veo)', desc: 'Generate cinematic intros or project demos.' },
              { id: 'music', icon: Music, label: 'Music (Lyria)', desc: 'Create background tracks for your presentations.' },
              { id: 'search', icon: Search, label: 'Search Grounding', desc: 'Get real-time industry insights.' },
              { id: 'maps', icon: MapPin, label: 'Maps Grounding', desc: 'Find top companies and networking events.' },
            ].map((tool, i) => (
              <motion.button
                key={tool.id}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                onClick={() => { window.open('https://gemini.google.com/', '_blank'); }}
                className={`w-full p-3 md:p-4 rounded-xl md:rounded-2xl text-left transition-all flex items-start gap-3 border ${activeTool === tool.id ? 'bg-blue-600/10 border-blue-500/50 shadow-2xl shadow-blue-500/10' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}
              >
                <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center flex-shrink-0 ${activeTool === tool.id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                  <tool.icon className="w-4 h-4 md:w-5 md:h-5" />
                </div>
                <div>
                  <h4 className={`font-bold text-sm md:text-base ${activeTool === tool.id ? 'text-white' : 'text-slate-300'}`}>{tool.label}</h4>
                  <p className="text-[10px] md:text-xs text-slate-500 leading-relaxed font-medium line-clamp-2">{tool.desc}</p>
                </div>
              </motion.button>
            ))}
          </div>

          {/* Main Interface */}
          <div className="lg:col-span-8 bg-slate-900/50 p-6 md:p-12 rounded-[24px] md:rounded-[48px] border border-white/5 shadow-2xl flex flex-col backdrop-blur-xl">
            <div className="space-y-6 md:space-y-10 flex-grow">
              {/* Prompt Input */}
              <div className="space-y-3 md:space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 md:gap-4">
                  <label className="text-[10px] md:text-sm font-bold text-slate-500 uppercase tracking-widest">Prompt</label>
                  <div className="flex flex-wrap gap-1.5 md:gap-2">
                    {[
                      { tool: 'image', ideas: ['Professional LinkedIn headshot', 'Modern portfolio hero image', 'Abstract tech background'] },
                      { tool: 'video', ideas: ['Cinematic project intro', '3D product showcase', 'Futuristic city flyover'] },
                      { tool: 'music', ideas: ['Upbeat presentation track', 'Lo-fi study beats', 'Epic orchestral theme'] },
                      { tool: 'search', ideas: ['Latest AI industry trends', 'Top tech skills for 2026', 'Remote work market analysis'] },
                      { tool: 'maps', ideas: ['Tech hubs in Bangalore', 'Networking events in London', 'Top startups in San Francisco'] },
                    ].find(t => t.tool === activeTool)?.ideas.map((idea, i) => (
                      <button
                        key={i}
                        onClick={() => setPrompt(idea)}
                        className="text-[8px] md:text-[10px] px-2 md:px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-all"
                      >
                        {idea}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={`Describe what you want to ${activeTool === 'search' || activeTool === 'maps' ? 'ask' : 'generate'}...`}
                  className="w-full px-4 md:px-8 py-4 md:py-6 rounded-xl md:rounded-3xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-base md:text-xl resize-none text-white placeholder:text-slate-600"
                />
              </div>

              {/* Options */}
              {(activeTool === 'image' || activeTool === 'video') && (
                <div className="space-y-3 md:space-y-4">
                  <label className="text-[10px] md:text-sm font-bold text-slate-500 uppercase tracking-widest">Aspect Ratio</label>
                  <div className="flex flex-wrap gap-2 md:gap-3">
                    {['1:1', '16:9', '9:16', '4:3', '3:4', '21:9'].map((ratio) => (
                      <button
                        key={ratio}
                        onClick={() => setAspectRatio(ratio)}
                        className={`px-3 md:px-6 py-1.5 md:py-3 rounded-lg md:rounded-xl text-[10px] md:text-sm font-bold transition-all ${aspectRatio === ratio ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Generate Button */}
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt.trim()}
                className="w-full py-4 md:py-6 rounded-xl md:rounded-3xl bg-blue-600 text-white font-bold text-lg md:text-2xl hover:bg-blue-500 transition-all shadow-2xl shadow-blue-600/20 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 md:w-8 md:h-8 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 md:w-8 md:h-8" />
                    <span>Open AI Assistant</span>
                  </>
                )}
              </button>

              {/* Result Display removed as it now redirects to Gemini */}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
