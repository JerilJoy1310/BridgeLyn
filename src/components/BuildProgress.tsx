import { useState, useEffect, useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { Rocket, Construction, Activity } from 'lucide-react';

export default function BuildProgress() {
  const [progress, setProgress] = useState(0);
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.3 });

  useEffect(() => {
    if (!isInView) return;

    let currentProgress = 0;
    const startTime = performance.now();
    
    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      
      // Custom timing logic to match user request:
      // 0-50 fast, 50-80 slow, 80-85 slow, 85-90 medium
      if (currentProgress < 50) {
        currentProgress += 0.8; // Fast rise
      } else if (currentProgress < 80) {
        currentProgress += 0.1; // Slow down
      } else if (currentProgress < 85) {
        currentProgress += 0.05; // Slow (80-85)
      } else if (currentProgress < 90) {
        currentProgress += 0.12; // Medium speed (85-90)
      } else if (currentProgress < 94) {
        currentProgress += 0.08; // Slow crawl towards 94%
      } else {
        setProgress(94);
        return;
      }

      if (currentProgress > 94) currentProgress = 94;
      setProgress(currentProgress);
      requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
  }, [isInView]);

  return (
    <section ref={containerRef} className="py-24 px-6 bg-[#020617] relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.05),transparent_70%)]" />
      
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="text-center mb-16 space-y-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-widest mb-4"
          >
            <Construction className="w-4 h-4" /> Under Construction
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-6xl font-bold text-white tracking-tight font-display"
          >
            Platform Build Status
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-slate-400 max-w-2xl mx-auto font-medium"
          >
            We are meticulously crafting the Bridgelyn ecosystem. Our AI-driven curation engine and networking platform are nearing completion.
          </motion.p>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          className="bg-white/5 border border-white/10 rounded-[32px] p-8 md:p-12 backdrop-blur-xl shadow-2xl"
        >
          <div className="flex justify-between items-end mb-6">
            <div className="space-y-1">
              <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                <motion.span>
                  {Math.floor(progress)}
                </motion.span>
                % <span className="text-blue-500 text-base font-medium">Complete</span>
              </h3>
              <p className="text-slate-500 font-bold tracking-widest uppercase text-[10px]">
                {progress < 50 ? 'Initializing Core Systems...' : 
                 progress < 80 ? 'Optimizing AI Curation Logic...' : 
                 'Finalizing Security & Curation Protocols'}
              </p>
            </div>
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
              <Activity className="w-3 h-3 animate-pulse" /> Still Progressing
            </div>
          </div>

          <div className="h-6 w-full bg-white/5 rounded-full overflow-hidden border border-white/10 p-1">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ type: "spring", bounce: 0, duration: 0.1 }}
              className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 rounded-full relative"
            >
              <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:40px_40px] animate-[shimmer_2s_linear_infinite]" />
            </motion.div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12">
            {[
              { label: 'AI Engine', target: 95, color: 'text-emerald-400' },
              { label: 'Curation Logic', target: 92, color: 'text-emerald-400' },
              { label: 'Network Security', target: 85, color: 'text-blue-400' },
              { label: 'User Interface', target: 88, color: 'text-blue-400' },
            ].map((item, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + (i * 0.1) }}
                className="space-y-1"
              >
                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">{item.label}</p>
                <p className={`text-xl font-bold ${item.color}`}>
                  {Math.min(Math.floor((progress / 94) * item.target), item.target)}%
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
