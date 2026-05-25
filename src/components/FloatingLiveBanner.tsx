import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, X } from 'lucide-react';

interface LiveEvent {
  text: string;
  actionText: string;
}

const LIVE_EVENTS: LiveEvent[] = [
  { text: "GSSoC Workshop Series — RSVP now", actionText: "View calendar" },
  { text: "India AI Summit — Registrations Open", actionText: "View calendar" },
  { text: "Resume Peer Review Group — Live now", actionText: "View calendar" },
  { text: "Daily Mock Intervew Cohort — Join Live", actionText: "View calendar" }
];

export const FloatingLiveBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % LIVE_EVENTS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [isVisible]);

  if (!isVisible) return null;

  const handleActionClick = () => {
    // Scroll smoothly to Conferences section OR live event section
    const target = document.getElementById('conferences-section') || document.getElementById('problem');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] w-full max-w-xl md:max-w-2xl px-4 pointer-events-none select-none">
      <div className="relative w-full flex flex-col items-center pointer-events-auto">
        
        {/* Animated Peeking Mascot */}
        <div className="absolute -top-14 right-16 md:right-24 z-0 w-24 h-24 overflow-visible flex items-end justify-center">
          <motion.div
            initial={{ y: 35 }}
            animate={{ 
              y: [2, 12, 2],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="relative w-16 h-16 flex items-end justify-center"
          >
            {/* Mascot Body & Eyes using direct SVG */}
            <svg 
              viewBox="0 0 100 100" 
              className="w-16 h-16 drop-shadow-[0_4px_12px_rgba(20,184,166,0.3)]"
            >
              {/* Antennae */}
              <ellipse cx="32" cy="18" rx="3" ry="8" fill="#14b8a6" transform="rotate(-15 32 18)" />
              <circle cx="28" cy="10" r="4" fill="#0d9488" />
              
              <ellipse cx="68" cy="18" rx="3" ry="8" fill="#14b8a6" transform="rotate(15 68 18)" />
              <circle cx="72" cy="10" r="4" fill="#0d9488" />

              {/* Head / Body */}
              <rect x="15" y="20" width="70" height="70" rx="35" fill="#14b8a6" />
              
              {/* Rosy Cheeks */}
              <circle cx="28" cy="62" r="6" fill="#0d9488" opacity="0.5" />
              <circle cx="72" cy="62" r="6" fill="#0d9488" opacity="0.5" />

              {/* White Eyes */}
              <circle cx="38" cy="46" r="11" fill="white" />
              <circle cx="62" cy="46" r="11" fill="white" />

              {/* Inner Pupils (Blinking interaction / gazing) */}
              <motion.circle 
                cx="38" 
                cy="46" 
                r="6" 
                fill="#0f172a" 
                animate={{
                  scaleY: [1, 1, 0.1, 1, 1, 1, 1],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
              <motion.circle 
                cx="62" 
                cy="46" 
                r="6" 
                fill="#0f172a"
                animate={{
                  scaleY: [1, 1, 0.1, 1, 1, 1, 1],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />

              {/* Smile */}
              <path d="M 42 62 Q 50 68 58 62" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" fill="none" />
            </svg>

            {/* Waving Hand Overlay */}
            <motion.div
              className="absolute -left-3 bottom-0 origin-right"
              animate={{ 
                rotate: [0, 22, -10, 22, 0] 
              }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              style={{ width: '28px', height: '28px' }}
            >
              <svg viewBox="0 0 50 50" className="w-full h-full">
                {/* Arm and Hand */}
                <path 
                  d="M 40 40 C 25 35, 15 25, 18 15 C 20 10, 28 8, 32 15 C 34 20, 32 30, 40 35" 
                  fill="#14b8a6" 
                  stroke="#0d9488" 
                  strokeWidth="2"
                />
                {/* Waving fingers */}
                <circle cx="16" cy="14" r="3" fill="#14b8a6" />
                <circle cx="22" cy="9" r="3" fill="#14b8a6" />
                <circle cx="30" cy="10" r="3" fill="#14b8a6" />
              </svg>
            </motion.div>
          </motion.div>
        </div>

        {/* Floating Pill Container */}
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          className="relative w-full bg-slate-950/95 border border-slate-800 backdrop-blur-md rounded-full shadow-[0_22px_70px_rgba(0,0,0,0.8),_0_0_20px_rgba(20,184,166,0.15)] p-2 pr-4 flex items-center justify-between gap-3 text-slate-100 overflow-hidden"
        >
          {/* Subtle Ambient Radial Glow Behind Pill content */}
          <div className="absolute inset-0 bg-radial from-teal-500/10 via-transparent to-transparent pointer-events-none -z-10" />

          {/* Left Element: LIVE Badge */}
          <div className="flex items-center gap-2 pl-4 flex-shrink-0">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] md:text-xs font-black tracking-widest text-emerald-400 uppercase bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 shadow-inner">
              LIVE
            </span>
            <Calendar className="w-4 h-4 text-slate-400 ml-1 hidden sm:block" />
          </div>

          {/* Scrolling Event Text Ticker */}
          <div className="flex-1 overflow-hidden h-6 flex items-center relative min-w-0">
            <AnimatePresence mode="wait">
              <motion.p
                key={currentIndex}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="text-xs md:text-sm font-semibold tracking-tight text-slate-300 truncate w-full pl-1"
              >
                {LIVE_EVENTS[currentIndex].text}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Right Action buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleActionClick}
              className="relative px-4 py-2 bg-gradient-to-r from-teal-500 to-emerald-400 text-slate-950 text-[11px] font-black uppercase tracking-wider rounded-full shadow-[0_0_15px_rgba(20,184,166,0.3)] hover:shadow-[0_0_25px_rgba(20,184,166,0.5)] transition-all cursor-pointer whitespace-nowrap"
            >
              {LIVE_EVENTS[currentIndex].actionText}
            </motion.button>

            <button
              onClick={() => setIsVisible(false)}
              className="p-1 px-1.5 rounded-full hover:bg-slate-900 border border-transparent hover:border-slate-800 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

        </motion.div>
      </div>
    </div>
  );
};
