import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring, useInView } from 'motion/react';
import { 
  Users, 
  TrendingUp, 
  Trophy, 
  ArrowRight,
  Rocket,
  Navigation2,
  Compass,
  Zap,
  Cpu,
  Activity,
  Code2,
  Lightbulb,
  ShieldCheck,
  Globe
} from 'lucide-react';

const STAGES = [
  {
    id: 'discover',
    title: 'Curiosity Corner',
    subtitle: 'Sector 01: Awareness',
    description: 'The genesis of your technical legacy. We identify raw potential through deep-context scouting.',
    icon: Compass,
    techIcon: Lightbulb,
    color: 'from-blue-500 to-cyan-500',
    accent: 'text-blue-400',
    metric: '95% Compatibility',
    side: 'left'
  },
  {
    id: 'explore',
    title: 'Skill Boulevard',
    subtitle: 'Sector 02: Navigation',
    description: 'Accelerated skill acquisition through production-grade environments. No fluff—just architecture.',
    icon: Navigation2,
    techIcon: Code2,
    color: 'from-indigo-500 to-blue-500',
    accent: 'text-indigo-400',
    metric: '4.8x Velocity',
    side: 'right'
  },
  {
    id: 'connect',
    title: 'Mentor Square',
    subtitle: 'Sector 03: Integration',
    description: 'Direct architectural handshakes. We bring boardrooms to you, bypassing traditional barriers.',
    icon: Users,
    techIcon: Activity,
    color: 'from-purple-500 to-indigo-500',
    accent: 'text-purple-400',
    metric: 'Elite Network',
    side: 'left'
  },
  {
    id: 'grow',
    title: 'Builder Avenue',
    subtitle: 'Sector 04: Acceleration',
    description: 'Converting potential energy into kinetic production force. Real projects, real ownership.',
    icon: TrendingUp,
    techIcon: Cpu,
    color: 'from-emerald-500 to-teal-500',
    accent: 'text-emerald-400',
    metric: '12+ Ships',
    side: 'right'
  },
  {
    id: 'succeed',
    title: 'Victory Plaza',
    subtitle: 'Sector 05: Zenith',
    description: 'The final transition. Leadership placement and legacy establishment in the elite tech circles.',
    icon: Trophy,
    techIcon: Rocket,
    color: 'from-amber-500 to-orange-500',
    accent: 'text-amber-400',
    metric: 'Peak Authority',
    side: 'left'
  }
];

export default function BridgelynStreet({ onStart }: { onStart: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end center"]
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // Car movement mapping
  const carY = useTransform(smoothProgress, [0, 1], ["0%", "100%"]);
  const carRotation = useTransform(smoothProgress, [0, 0.4, 0.6, 1], [0, 2, -2, 0]);

  return (
    <section ref={containerRef} style={{ position: 'relative' }} className="w-full bg-[#020617] py-32 px-6 relative overflow-hidden">
      {/* Cinematic Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,#1e293b_0%,transparent_50%)] opacity-30" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:60px_60px] md:bg-[size:100px_100px] opacity-20" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Superior Header */}
        <div className="text-center mb-48">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-400 text-[10px] font-black uppercase tracking-[0.4em] mb-8"
          >
            <ShieldCheck className="w-4 h-4" /> Tactical Career Highway
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            className="text-6xl md:text-9xl font-black text-white tracking-tighter leading-none mb-10 font-display"
          >
            THE <span className="text-gradient-blue italic">STREET</span> <br /> OF POWER.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            className="text-slate-500 text-xl max-w-2xl mx-auto font-medium"
          >
            Scroll to accelerate your journey through the districts of high-tech excellence.
          </motion.p>
        </div>

        {/* The Digital Highway */}
        <div className="relative min-h-[2500px] py-20 pb-40">
          {/* Central Roadway */}
          <div className="absolute left-1/2 top-0 bottom-0 w-24 md:w-32 -translate-x-1/2 bg-white/[0.02] border-x border-white/5 overflow-hidden">
            {/* Lane Markings Animation */}
            <div className="absolute inset-0 flex flex-col items-center gap-20 py-20">
              {[...Array(20)].map((_, i) => (
                <div key={i} className="w-1.5 h-12 bg-white/10 rounded-full" />
              ))}
            </div>
            {/* Speed Glow */}
            <div className="absolute inset-0 bg-gradient-to-b from-blue-500/0 via-blue-500/10 to-blue-500/0 opacity-50" />
          </div>

          {/* The Pulse Vehicle (The moving car/shuttle) */}
          <motion.div 
            style={{ top: carY, rotateZ: carRotation }}
            className="sticky top-1/2 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
          >
            {/* Vehicle Shadow/Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-blue-500/40 blur-[40px] rounded-full animate-pulse" />
            
            {/* The Vehicle */}
            <div className="relative w-16 h-24 md:w-20 md:h-28 bg-[#0a0a0a] border-2 border-white/20 rounded-[20px] shadow-2xl flex flex-col items-center justify-center">
              <div className="w-full h-8 bg-blue-500/10 border-b border-white/10 rounded-t-[18px] mb-2 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.8)]" />
              </div>
              <Rocket className="w-8 h-8 text-white stroke-[1.5]" />
              <div className="mt-2 text-[8px] font-black text-blue-500 uppercase tracking-widest">Active</div>
              {/* Thrusters */}
              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex gap-3">
                <div className="w-2 h-6 bg-gradient-to-t from-transparent to-blue-500/50 rounded-full animate-bounce" />
                <div className="w-2 h-6 bg-gradient-to-t from-transparent to-blue-500/50 rounded-full animate-bounce delay-75" />
              </div>
            </div>
          </motion.div>

          {/* Stage Hubs */}
          <div className="space-y-[400px]">
            {STAGES.map((stage, index) => (
              <StageDistrict key={stage.id} stage={stage} index={index} onStart={onStart} />
            ))}
          </div>
        </div>

        {/* Final Outro */}
        <motion.div
           initial={{ opacity: 0, y: 50 }}
           whileInView={{ opacity: 1, y: 0 }}
           className="mt-60 text-center relative z-20"
        >
          <div className="mb-20">
            <h3 className="text-4xl md:text-6xl font-black text-white tracking-tighter mb-4">ARRIVED AT DESTINATION.</h3>
            <p className="text-slate-500 text-lg font-bold uppercase tracking-widest">Your career ascent is ready for launch.</p>
          </div>

          <div className="relative inline-block group">
            <div className="absolute inset-0 bg-blue-600/20 rounded-[40px] blur-[100px] group-hover:bg-blue-500/40 transition-all duration-700" />
            <button
              onClick={onStart}
              className="relative px-20 py-8 rounded-[40px] bg-white text-slate-950 font-black uppercase tracking-[0.5em] text-sm hover:scale-110 active:scale-95 transition-all shadow-2xl flex items-center gap-6 overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative z-10 group-hover:text-white transition-colors">Start Final Protocol</span>
              <Zap className="relative z-10 w-6 h-6 group-hover:text-white transition-colors animate-pulse" />
            </button>
          </div>

          <div className="mt-32 grid grid-cols-2 md:grid-cols-4 gap-12 max-w-4xl mx-auto">
             <StatBox label="Active Nodes" value="12,401" />
             <StatBox label="Sync Rate" value="99.9%" />
             <StatBox label="Latency" value="14ms" />
             <StatBox label="Security" value="Lvl 10" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function StageDistrict({ stage, index, onStart }: { stage: any, index: number, onStart: () => void }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { amount: 0.4 });

  return (
    <div 
      ref={ref}
      className={`relative flex flex-col ${stage.side === 'left' ? 'md:flex-row' : 'md:flex-row-reverse'} items-center gap-12 lg:gap-32`}
    >
      {/* Circuit Connector */}
      <div className={`hidden md:block absolute top-1/2 ${stage.side === 'left' ? 'right-1/2 translate-x-12' : 'left-1/2 -translate-x-12'} w-32 h-px bg-white/10 z-0`}>
        <div className={`absolute top-0 ${stage.side === 'left' ? 'right-0' : 'left-0'} w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)] -translate-y-1/2`} />
      </div>

      {/* District Card */}
      <motion.div
        initial={{ opacity: 0, x: stage.side === 'left' ? -100 : 100 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8 }}
        className="w-full md:w-[45%] group"
      >
        <div className="relative p-8 md:p-12 rounded-[48px] bg-white/[0.03] border border-white/5 backdrop-blur-3xl overflow-hidden hover:border-white/10 transition-all duration-500 shadow-2xl">
          {/* Animated District Glow */}
          <div className={`absolute inset-0 bg-gradient-to-br ${stage.color} opacity-0 group-hover:opacity-10 transition-opacity duration-700`} />
          
          <div className="relative z-10 flex flex-col gap-8">
            <div className="flex justify-between items-start">
              <div className={`w-16 h-16 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center text-white ${stage.accent} group-hover:scale-110 transition-transform`}>
                <stage.icon className="w-8 h-8" />
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Status: Online</p>
                <p className={`text-[10px] font-black uppercase tracking-widest ${stage.accent}`}>{stage.metric}</p>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">{stage.subtitle}</p>
              <h4 className="text-4xl md:text-5xl font-black text-white tracking-tighter leading-none group-hover:text-blue-400 transition-colors">
                {stage.title}
              </h4>
              <p className="text-slate-400 text-lg leading-relaxed font-medium">
                {stage.description}
              </p>
            </div>

            <button 
              onClick={onStart}
              className={`flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.3em] ${stage.accent} hover:translate-x-2 transition-transform self-start`}
            >
              Enter District <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Holographic Visualizer */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        className="hidden lg:flex w-[45%] items-center justify-center"
      >
        <div className="relative w-64 h-64 border border-white/5 rounded-full flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-white/10 animate-ping opacity-20" />
          <div className="absolute inset-4 rounded-full border border-white/10 animate-spin opacity-40 [animation-duration:8s]" />
          <div className="absolute inset-8 rounded-full border border-white/10 animate-spin opacity-30 [animation-duration:12s] reverse" />
          
          <div className={`w-32 h-32 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center ${stage.accent} shadow-2xl`}>
             <stage.techIcon className="w-16 h-16 stroke-[1]" />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function StatBox({ label, value }: { label: string, value: string }) {
  return (
    <div className="space-y-1">
      <div className="text-white text-3xl font-black tracking-tighter">{value}</div>
      <div className="text-slate-600 text-[10px] font-black uppercase tracking-[0.2em]">{label}</div>
    </div>
  );
}
