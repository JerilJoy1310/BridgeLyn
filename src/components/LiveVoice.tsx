import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Sparkles, Loader2, Play } from 'lucide-react';

export default function LiveVoice() {
  const [isConnecting, setIsConnecting] = useState(false);

  const startSession = async () => {
    setIsConnecting(true);
    try {
      window.open('https://gemini.google.com/', '_blank');
    } catch (error) {
      console.error("Redirect error:", error);
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <section className="py-16 px-4 md:px-6 bg-[#020617] text-white rounded-[40px] md:rounded-[80px] mx-4 md:mx-6 my-12 overflow-hidden relative border border-white/5 shadow-2xl">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.15),transparent_70%)]" />
      
      <div className="max-w-4xl mx-auto text-center relative z-10">
        <h2 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight font-display">Live Voice Mentor</h2>
        <p className="text-lg md:text-xl text-slate-400 mb-12 max-w-2xl mx-auto font-medium leading-relaxed px-4 md:px-0">
          Experience real-time, low-latency career guidance. Practice your pitch, prepare for interviews, and get instant feedback from our advanced AI mentor.
        </p>

        <div className="flex flex-col items-center gap-12 md:gap-16">
          {/* Visualizer / Status */}
          <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
            <div className="w-48 h-48 md:w-56 md:h-56 rounded-full flex items-center justify-center shadow-2xl transition-all duration-700 relative z-10 bg-white/5 border border-white/10">
              {isConnecting ? (
                <Loader2 className="w-16 h-16 md:w-20 md:h-20 animate-spin text-white" />
              ) : (
                <Mic className="w-16 h-16 md:w-20 md:h-20 text-white/20" />
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-center gap-6 md:gap-8 w-full px-4 md:px-0">
            <button
              onClick={startSession}
              disabled={isConnecting}
              className="w-full sm:w-auto px-10 md:px-16 py-6 md:py-8 rounded-2xl md:rounded-[32px] bg-white text-slate-900 font-bold text-xl md:text-2xl hover:bg-slate-100 transition-all shadow-2xl shadow-white/10 flex items-center justify-center gap-4 active:scale-95 disabled:opacity-50"
            >
              <Play className="w-8 h-8 md:w-10 md:h-10 fill-current" /> Open AI Assistant
            </button>
            <p className="text-slate-500 font-bold tracking-widest uppercase text-[10px] md:text-xs">
              Powered by Bridgelyn AI
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
