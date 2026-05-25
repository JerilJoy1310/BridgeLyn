import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Sparkles, X, ChevronRight, Gift, Trophy, CheckCircle } from 'lucide-react';

export const EventRegistrationMascot: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(() => {
    return localStorage.getItem('event_mascot_dismissed') === 'true';
  });
  const [step, setStep] = useState<'invite' | 'success'>('invite');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isDismissed) return;
    
    // Slid-in after 2.5 seconds to feel organic
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 2500);

    return () => clearTimeout(timer);
  }, [isDismissed]);

  if (isDismissed || !isVisible) return null;

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem('event_mascot_dismissed', 'true');
    setIsDismissed(true);
  };

  const handleExplore = () => {
    const target = document.getElementById('conferences-section');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      // Fallback scroll to make sure user sees content
      window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'smooth' });
    }
  };

  const handleInstantRegister = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep('success');
    }, 1200);
  };

  return (
    <div className="fixed bottom-24 right-6 z-[100] max-w-sm w-[calc(100vw-3rem)] pointer-events-none select-none">
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 100 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 80 }}
          transition={{ type: "spring", damping: 20, stiffness: 100 }}
          className="relative flex flex-col items-end pointer-events-auto"
        >
          {/* Main Bubble Card */}
          <motion.div 
            className="w-full bg-slate-900/95 border border-slate-700/80 rounded-3xl p-5 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8),_0_0_20px_rgba(59,130,246,0.15)] backdrop-blur-md text-slate-100 flex flex-col gap-4 relative overflow-hidden"
            initial={{ y: 20 }}
            animate={{ y: 0 }}
          >
            {/* Ambient background glow inside the bubble */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -z-10 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-teal-500/10 rounded-full blur-xl -z-10 pointer-events-none" />

            {/* Header with Title and Dismiss */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
                <span className="text-[11px] font-black uppercase tracking-wider text-teal-400">Exclusive Invitation</span>
              </div>
              <button 
                onClick={handleDismiss}
                className="p-1 rounded-full text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Speech bubble Content */}
            {step === 'invite' ? (
              <div className="space-y-3.5">
                <p className="text-sm font-medium tracking-tight text-slate-200 leading-relaxed">
                  "Hey developer! 🎟️ Want to claim exclusive spots for the upcoming <span className="text-teal-400 font-bold">Google I/O 2026</span> and <span className="text-blue-400 font-bold">Microsoft Build</span> events?"
                </p>
                
                {/* Visual Perk details */}
                <div className="bg-slate-950/60 rounded-2xl p-3 border border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-300">
                  <Gift className="w-5 h-5 text-pink-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-100 block">BridgeLyn Member Rewards</span>
                    Verified participants earn priority referral tracks and +250 Skill XP points!
                  </div>
                </div>

                {/* Quick actions inside the bubble */}
                <div className="space-y-2 pt-1">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleInstantRegister}
                    disabled={loading}
                    className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-75"
                  >
                    {loading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Securing Space...
                      </>
                    ) : (
                      <>
                        <Trophy className="w-4 h-4 text-amber-300" />
                        Quick RSVPs (1-Click)
                      </>
                    )}
                  </motion.button>

                  <button
                    onClick={handleExplore}
                    className="w-full py-2 bg-slate-800 border border-slate-700 hover:bg-slate-700/80 text-slate-200 font-medium text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
                  >
                    View Calendar & Speakers
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <motion.div 
                className="space-y-3 text-center py-2"
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
              >
                <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400 mx-auto shadow-inner">
                  <CheckCircle className="w-6 h-6 animate-bounce" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Spot Reserved Successfully!</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Your spot is secured. Check your email inbox for official confirmation tickets, calendars, and preparation guides.
                  </p>
                </div>
                <button
                  onClick={handleDismiss}
                  className="mt-2 text-xs font-bold text-teal-400 hover:text-teal-300 cursor-pointer underline"
                >
                  Awesome, thanks!
                </button>
              </motion.div>
            )}
          </motion.div>

          {/* Right Floating Mascot Graphic & Speech Indicator */}
          <div className="relative w-full flex justify-end pr-8 -mt-1.5 z-20">
            {/* Small speech bubble tick */}
            <div className="absolute right-14 -top-[1px] w-4 h-4 bg-slate-900 border-r border-b border-slate-700/80 rotate-45 transform" />

            {/* Mascot Container */}
            <motion.div
              animate={{
                y: [0, -6, 0],
                rotate: [0, 1, -1, 0]
              }}
              transition={{
                duration: 5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="relative w-28 h-20 mt-1 cursor-pointer flex items-end justify-center"
              onClick={handleExplore}
              title="Click to view conference page"
            >
              {/* Custom SVG Robot / Dog Mascot with high polish */}
              <svg viewBox="0 0 120 100" className="w-full h-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.5)]">
                {/* Robot Ears */}
                <ellipse cx="25" cy="45" rx="5" ry="12" fill="#3b82f6" transform="rotate(-30 25 45)" />
                <ellipse cx="95" cy="45" rx="5" ry="12" fill="#3b82f6" transform="rotate(30 95 45)" />
                <circle cx="21" cy="38" r="3" fill="#60a5fa" />
                <circle cx="99" cy="38" r="3" fill="#60a5fa" />

                {/* Robot Main Head */}
                <rect x="28" y="30" width="64" height="54" rx="27" fill="#3b82f6" stroke="#2563eb" strokeWidth="2" />
                
                {/* Visor Area (Glass tech look) */}
                <rect x="36" y="40" width="48" height="26" rx="13" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />

                {/* Blinking Glowing Eyes */}
                <motion.circle 
                  cx="48" 
                  cy="53" 
                  r="5" 
                  fill="#22d3ee"
                  animate={{
                    scaleY: [1, 1, 0.1, 1, 1, 1],
                  }}
                  transition={{
                    duration: 3.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="shadow-glow"
                />
                <motion.circle 
                  cx="72" 
                  cy="53" 
                  r="5" 
                  fill="#22d3ee"
                  animate={{
                    scaleY: [1, 1, 0.1, 1, 1, 1],
                  }}
                  transition={{
                    duration: 3.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                />

                {/* Head Light / Top Antenna */}
                <rect x="58" y="20" width="4" height="12" fill="#475569" />
                <circle cx="60" cy="16" r="5" fill="#f43f5e" className="animate-pulse" />

                {/* Rosy blush lights on cheek pads */}
                <circle cx="38" cy="70" r="4" fill="#a855f7" opacity="0.6" />
                <circle cx="82" cy="70" r="4" fill="#a855f7" opacity="0.6" />

                {/* Happy smile */}
                <path d="M 52 68 Q 60 74 68 68" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" fill="none" />

                {/* Mascot's Conference Pass Badge (BridgeLyn branding namecard hanging) */}
                <g transform="translate(42, 80)">
                  {/* Badge Strap */}
                  <path d="M 5 0 C 8 4, 10 4, 13 0" stroke="#f43f5e" strokeWidth="2" fill="none" />
                  {/* Badge Card */}
                  <rect x="2" y="3" width="14" height="18" rx="2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
                  {/* Miniature text lines on card */}
                  <line x1="5" y1="8" x2="13" y2="8" stroke="#3b82f6" strokeWidth="1.5" />
                  <line x1="5" y1="12" x2="11" y2="12" stroke="#475569" strokeWidth="1" />
                  <line x1="5" y1="15" x2="9" y2="15" stroke="#475569" strokeWidth="1" />
                </g>

                {/* Waving cute mechanical hand */}
                <motion.g
                  className="origin-left"
                  animate={{
                    rotate: [20, -15, 20, -15, 20]
                  }}
                  transition={{
                    duration: 2.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  style={{ transformOrigin: '25px 70px' }}
                >
                  <path d="M 24 74 C 18 78, 10 75, 4 64 C 6 62, 10 65, 12 68 C 14 70, 18 69, 20 72" fill="#3b82f6" stroke="#2563eb" strokeWidth="1.5" />
                  {/* Sparkle glowing from dynamic wave */}
                  <circle cx="2" cy="62" r="1.5" fill="#f59e0b" />
                </motion.g>
              </svg>
            </motion.div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
