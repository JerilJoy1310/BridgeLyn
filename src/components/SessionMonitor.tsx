import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Calendar, ShieldCheck, Zap } from 'lucide-react';

export default function SessionMonitor() {
  const [now, setNow] = useState(new Date());
  const [loginTime] = useState(Date.now());
  const [duration, setDuration] = useState('00:00:00');

  useEffect(() => {
    const timer = setInterval(() => {
      const currentTime = new Date();
      setNow(currentTime);
      
      const seconds = Math.floor((Date.now() - loginTime) / 1000);
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      const s = seconds % 60;
      setDuration(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    }, 1000);

    return () => clearInterval(timer);
  }, [loginTime]);

  // Format date/time
  const dateStr = now.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  });
  const timeStr = now.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    second: '2-digit',
    hour12: true 
  });

  return (
    <div className="fixed top-0 left-0 right-0 h-9 bg-[#020617] border-b border-white/5 px-4 md:px-6 flex justify-between items-center overflow-hidden z-[100]">
      {/* Left Decoration */}
      <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-blue-600/5 to-transparent pointer-events-none" />
      
      <div className="flex items-center gap-4 md:gap-8">
        {/* Date Display */}
        <div className="flex items-center gap-2">
          <Calendar className="w-3 h-3 text-blue-500" />
          <span className="text-[10px] md:text-[11px] font-black tracking-widest text-slate-400 uppercase">
            {dateStr}
          </span>
        </div>

        {/* Live Clock */}
        <div className="flex items-center gap-2">
          <Clock className="w-3 h-3 text-blue-400" />
          <span className="text-[10px] md:text-[11px] font-mono text-blue-100/80 font-bold">
            {timeStr}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Connection Status */}
        <div className="hidden sm:flex items-center gap-2 border-r border-white/5 pr-4 mr-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          <span className="text-[9px] font-black text-slate-500 uppercase tracking-tighter">Live Relay Active</span>
        </div>

        {/* Login Duration */}
        <div className="flex items-center gap-2.5">
          <div className="flex flex-col items-end">
            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest leading-none">Session Duration</span>
            <span className="text-[10px] md:text-[11px] font-mono text-indigo-400 font-black tabular-nums">
              {duration}
            </span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
          </div>
        </div>
      </div>

      {/* Subtle Scanline Effect */}
      <div className="absolute inset-x-0 h-[1px] bg-white/5 opacity-20 pointer-events-none" style={{ top: '50%' }} />
    </div>
  );
}
