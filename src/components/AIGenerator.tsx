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
        const user = await signInWithGoogle();
        if (!user) return; // User closed the popup
      } catch (error) {
        console.error("Login failed:", error);
        return;
      }
    }

    // Check for API key if using paid models
    const paidTools: Tool[] = ['image', 'video', 'music'];
    if (paidTools.includes(activeTool)) {
      const hasKey = await (window as any).aistudio?.hasSelectedApiKey();
      if (!hasKey) {
        await (window as any).aistudio?.openSelectKey();
        // After opening the dialog, we assume the user will select a key.
        // The next attempt will use the new key.
        return;
      }
    }

    setIsGenerating(true);
    setResult(null);
    setGrounding([]);

    try {
      switch (activeTool) {
        case 'image':
          const imgUrl = await generateImage(prompt, aspectRatio);
          setResult(imgUrl);
          break;
        case 'video':
          const vidUrl = await generateVideo(prompt, aspectRatio === '16:9' ? '16:9' : '9:16');
          setResult(vidUrl);
          break;
        case 'music':
          const musUrl = await generateMusic(prompt, false);
          setResult(musUrl);
          break;
        case 'search':
        case 'maps':
          const grounded = await getGroundedResponse(prompt, activeTool === 'maps');
          setResult(grounded.text);
          setGrounding(grounded.grounding || []);
          break;
      }
    } catch (error) {
      console.error("Generation error:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="py-16 px-6 bg-[#020617]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight font-display">AI Studio</h2>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto font-medium leading-relaxed">
            Generate high-fidelity assets and grounded insights for your career journey.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-12">
          {/* Sidebar Tools */}
          <div className="lg:col-span-4 space-y-4">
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
                onClick={() => { setActiveTool(tool.id as Tool); setResult(null); }}
                className={`w-full p-6 rounded-[32px] text-left transition-all flex items-start gap-4 border ${activeTool === tool.id ? 'bg-blue-600/10 border-blue-500/50 shadow-2xl shadow-blue-500/10' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${activeTool === tool.id ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                  <tool.icon className="w-6 h-6" />
                </div>
                <div>
                  <h4 className={`font-bold text-lg ${activeTool === tool.id ? 'text-white' : 'text-slate-300'}`}>{tool.label}</h4>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">{tool.desc}</p>
                </div>
              </motion.button>
            ))}
          </div>

          {/* Main Interface */}
          <div className="lg:col-span-8 bg-slate-900/50 p-12 rounded-[48px] border border-white/5 shadow-2xl flex flex-col backdrop-blur-xl">
            <div className="space-y-10 flex-grow">
              {/* Prompt Input */}
              <div className="space-y-4">
                <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">Prompt</label>
                <textarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={`Describe what you want to ${activeTool === 'search' || activeTool === 'maps' ? 'ask' : 'generate'}...`}
                  className="w-full px-8 py-6 rounded-3xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-xl resize-none text-white placeholder:text-slate-600"
                />
              </div>

              {/* Options */}
              {(activeTool === 'image' || activeTool === 'video') && (
                <div className="space-y-4">
                  <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">Aspect Ratio</label>
                  <div className="flex flex-wrap gap-3">
                    {['1:1', '16:9', '9:16', '4:3', '3:4', '21:9'].map((ratio) => (
                      <button
                        key={ratio}
                        onClick={() => setAspectRatio(ratio)}
                        className={`px-6 py-3 rounded-xl text-sm font-bold transition-all ${aspectRatio === ratio ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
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
                className="w-full py-6 rounded-3xl bg-blue-600 text-white font-bold text-2xl hover:bg-blue-500 transition-all shadow-2xl shadow-blue-600/20 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-8 h-8" />
                    <span>Generate {activeTool.charAt(0).toUpperCase() + activeTool.slice(1)}</span>
                  </>
                )}
              </button>

              {/* Result Display */}
              <AnimatePresence mode="wait">
                {result && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-12 p-8 rounded-[40px] bg-white/5 border border-white/10 overflow-hidden"
                  >
                    {activeTool === 'image' && (
                      <div className="space-y-8">
                        <img src={result} alt="Generated" className="w-full rounded-3xl shadow-2xl border border-white/10" />
                        <a href={result} download="generated-image.png" className="flex items-center gap-2 text-blue-400 font-bold hover:text-blue-300 transition-colors">
                          <Download className="w-5 h-5" /> Download Image
                        </a>
                      </div>
                    )}
                    {activeTool === 'video' && (
                      <div className="space-y-8">
                        <video src={result} controls className="w-full rounded-3xl shadow-2xl border border-white/10" />
                        <a href={result} download="generated-video.mp4" className="flex items-center gap-2 text-blue-400 font-bold hover:text-blue-300 transition-colors">
                          <Download className="w-5 h-5" /> Download Video
                        </a>
                      </div>
                    )}
                    {activeTool === 'music' && (
                      <div className="flex items-center gap-6 p-8 bg-white/5 rounded-3xl border border-white/10">
                        <div className="w-20 h-20 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/20">
                          <Music className="w-10 h-10" />
                        </div>
                        <div className="flex-grow">
                          <h4 className="font-bold text-xl text-white mb-2">Generated Track</h4>
                          <audio src={result} controls className="w-full" />
                        </div>
                      </div>
                    )}
                    {(activeTool === 'search' || activeTool === 'maps') && (
                      <div className="space-y-8">
                        <div className="prose prose-invert max-w-none">
                          <p className="text-xl text-slate-200 leading-relaxed font-medium">{result}</p>
                        </div>
                        {grounding.length > 0 && (
                          <div className="pt-8 border-t border-white/10">
                            <h5 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-6">Sources</h5>
                            <div className="flex flex-wrap gap-4">
                              {grounding.map((chunk, i) => (
                                <a
                                  key={i}
                                  href={chunk.web?.uri || chunk.maps?.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-5 py-2.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-slate-300 hover:bg-white/10 transition-all flex items-center gap-2"
                                >
                                  {activeTool === 'maps' ? <MapPin className="w-3.5 h-3.5 text-blue-400" /> : <Search className="w-3.5 h-3.5 text-blue-400" />}
                                  {chunk.web?.title || chunk.maps?.title || 'Source'}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
