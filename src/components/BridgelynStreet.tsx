import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, 
  Search, 
  Users, 
  TrendingUp, 
  Trophy, 
  ArrowRight,
  Sparkles,
  Globe,
  Brain,
  Cpu,
  Rocket,
  ShieldCheck,
  Navigation2,
  Compass,
  ArrowUpRight
} from 'lucide-react';

const STAGES = [
  {
    id: 'discover',
    title: 'Curiosity Corner',
    subtitle: 'The Awareness Phase',
    description: 'Where every dream begins. Our scouts identify high-potential talent in unconventional spaces.',
    icon: Compass,
    industryIcon: Sparkles,
    color: 'from-blue-600 to-cyan-400',
    accent: 'text-blue-400',
    details: ['Potential Analysis', 'Aspiration Check', 'Skill Audit'],
    landmark: 'The Genesis Node'
  },
  {
    id: 'explore',
    title: 'Skill Boulevard',
    subtitle: 'The Navigation Phase',
    description: 'Charting your course through modern engineering, product design, and strategic thinking.',
    icon: Navigation2,
    industryIcon: Globe,
    color: 'from-sky-500 to-blue-400',
    accent: 'text-sky-400',
    details: ['Adaptive Learning', 'Live Projects', 'Sandbox Access'],
    landmark: 'Knowledge Hub'
  },
  {
    id: 'connect',
    title: 'Mentor Square',
    subtitle: 'The Integration Phase',
    description: 'Direct entry into elite architectural circles. Bridging the gap between theory and boardrooms.',
    icon: Users,
    industryIcon: Brain,
    color: 'from-indigo-600 to-purple-400',
    accent: 'text-indigo-400',
    details: ['1-on-1 Guidance', 'Peer Networks', 'Closed Door Chats'],
    landmark: 'Founders Hall'
  },
  {
    id: 'grow',
    title: 'Builder Avenue',
    subtitle: 'The Acceleration Phase',
    description: 'Precision-guided execution. Turning your conceptual architecture into production-ready assets.',
    icon: TrendingUp,
    industryIcon: Cpu,
    color: 'from-emerald-600 to-teal-400',
    accent: 'text-emerald-400',
    details: ['Rapid Prototyping', 'Code Reviews', 'Market Validation'],
    landmark: 'The Forge'
  },
  {
    id: 'succeed',
    title: 'Victory Plaza',
    subtitle: 'The Zenith Phase',
    description: 'Transforming legacy into influence. Join the ranks of mentors and shape the future of tech.',
    icon: Trophy,
    industryIcon: Rocket,
    color: 'from-amber-500 to-orange-400',
    accent: 'text-amber-400',
    details: ['Elite Placement', 'Board Influence', 'Legacy Building'],
    landmark: 'Inspiration Spire'
  }
];

export default function BridgelynStreet({ onStart }: { onStart?: () => void }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const containerRef = useRef(null);

  return (
    <section className="w-full bg-[#020617] py-32 px-6 relative overflow-hidden" ref={containerRef}>
      {/* Cinematic Fog & Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-px h-full bg-gradient-to-b from-transparent via-blue-500/10 to-transparent" />
        <div className="absolute top-0 right-1/4 w-px h-full bg-gradient-to-b from-transparent via-indigo-500/10 to-transparent" />
        
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-600/5 blur-[160px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-indigo-600/5 blur-[160px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Superior Header */}
        <div className="flex flex-col items-center mb-32 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="px-5 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.3em] mb-10 shadow-[0_0_20px_rgba(59,130,246,0.1)]"
          >
            Tactical Career Navigation
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-black text-white font-display tracking-tight leading-[0.9] mb-10"
          >
            The Street of <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 italic">Bridgelyn Ascent.</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-slate-500 text-xl max-w-2xl font-medium"
          >
            A high-fidelity roadmap designed to move you from high-potential talent to recognized industry architect.
          </motion.p>
        </div>

        {/* The Interactive Streetscape */}
        <div className="relative group/street">
          {/* Connector Line (Street markings) */}
          <div className="absolute top-1/2 left-0 w-full h-[2px] bg-white/[0.03] -translate-y-1/2 hidden lg:block" />

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:h-[750px] items-stretch">
            {STAGES.map((stage, index) => (
              <motion.div
                key={stage.id}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="relative cursor-pointer group flex flex-col pt-20 lg:pt-0"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                {/* District Label (Signage) */}
                <div className="mb-6 lg:mb-10 text-center lg:text-left absolute top-0 lg:static w-full">
                  <div className={`text-[9px] font-black uppercase tracking-[0.3em] ${stage.accent} mb-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-all duration-500 lg:translate-y-3 group-hover:translate-y-0`}>
                    District 0{index + 1}
                  </div>
                  <h4 className="text-white font-black text-[10px] uppercase tracking-widest font-mono opacity-50 group-hover:opacity-100 transition-opacity">
                    {stage.landmark}
                  </h4>
                </div>

                {/* Main Card */}
                <div className="relative flex-1 overflow-hidden rounded-[48px] border border-white/5 bg-white/[0.02] backdrop-blur-3xl transition-all duration-700 group-hover:border-white/20 group-hover:bg-white/[0.05] group-hover:-translate-y-4 group-hover:shadow-[0_40px_100px_rgba(0,0,0,0.5)] min-h-[500px] lg:min-h-0">
                  {/* Internal Glow */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${stage.color} opacity-0 group-hover:opacity-10 transition-opacity duration-700`} />
                  
                  {/* Atmospheric Noise & Grid */}
                  <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03]" />
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] opacity-20" />

                  <div className="absolute inset-0 p-8 flex flex-col h-full">
                    {/* Top Content */}
                    <div className="flex justify-between items-start mb-12">
                      <div className={`w-14 h-14 rounded-3xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-white ${stage.accent} group-hover:scale-110 transition-transform duration-500 shadow-2xl`}>
                        <stage.icon className="w-7 h-7" />
                      </div>
                      <stage.industryIcon className="w-12 h-12 text-white/5 group-hover:text-white/20 transition-all duration-700" />
                    </div>

                    {/* Stage Info */}
                    <div className="mt-auto space-y-6">
                      <div className="space-y-1">
                        <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">{stage.subtitle}</p>
                        <h3 className="text-3xl font-black text-white tracking-tighter leading-none group-hover:text-amber-400 transition-colors">
                          {stage.title}
                        </h3>
                      </div>
                      
                      <p className="text-slate-400 text-sm font-medium leading-relaxed opacity-100 lg:opacity-0 group-hover:opacity-100 transition-all duration-500 lg:translate-y-4 group-hover:translate-y-0">
                        {stage.description}
                      </p>

                      {/* Micro-Details (District Stats) */}
                      <div className="flex flex-wrap gap-2 pt-4 border-t border-white/5 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-all duration-700 delay-100">
                        {stage.details.map((detail) => (
                          <span key={detail} className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/5 text-slate-500 text-[9px] font-black uppercase tracking-wider">
                            {detail}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* High Tech Edge Highlight */}
                  <div className={`absolute bottom-0 inset-x-0 h-1 bg-gradient-to-r ${stage.color} opacity-0 group-hover:opacity-100 transition-opacity`} />
                </div>

                {/* Progress Node (Physics Indicator) */}
                <div className="hidden lg:flex items-center justify-center mt-12 relative h-12">
                   <div className={`w-4 h-4 rounded-full border-4 border-[#020617] transition-all duration-700 ${hoveredIndex === index ? 'bg-white scale-150 shadow-[0_0_20px_rgba(255,255,255,0.8)]' : 'bg-slate-800'}`} />
                   {index < STAGES.length - 1 && (
                     <div className="absolute left-[calc(50%+12px)] w-[calc(100%-24px)] h-px bg-white/5 group-hover:bg-white/10 transition-colors" />
                   )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Narrative CTA Section */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="mt-40 flex flex-col items-center"
        >
          <div className="relative group">
            {/* Pulsing Outer Ring */}
            <div className="absolute inset-0 bg-blue-600/20 rounded-[32px] blur-2xl group-hover:bg-amber-500/30 transition-all" />
            
            <button 
              onClick={onStart}
              className="relative px-16 py-7 rounded-[32px] bg-white text-slate-950 font-black uppercase tracking-[0.4em] text-sm hover:translate-y-[-4px] active:translate-y-0 transition-all shadow-2xl flex items-center justify-center gap-6 group/btn"
            >
               <span>Begin Ascent</span>
               <div className="flex items-center gap-1 group-hover/btn:translate-x-2 transition-transform">
                 <ArrowRight className="w-6 h-6" />
               </div>
            </button>
          </div>

          <div className="mt-24 flex flex-wrap justify-center items-center gap-16 md:gap-24">
            <div className="text-center">
              <div className="text-white font-black text-4xl tracking-tighter mb-1">5,000+</div>
              <div className="text-slate-600 text-[10px] font-black uppercase tracking-[0.2em]">Active Protagonists</div>
            </div>
            <div className="hidden md:block w-px h-12 bg-white/5" />
            <div className="text-center">
              <div className="text-white font-black text-4xl tracking-tighter mb-1">100%</div>
              <div className="text-slate-600 text-[10px] font-black uppercase tracking-[0.2em]">Guidance Integrity</div>
            </div>
            <div className="hidden md:block w-px h-12 bg-white/5" />
            <div className="text-center">
              <div className="text-white font-black text-4xl tracking-tighter mb-1">24/7</div>
              <div className="text-slate-600 text-[10px] font-black uppercase tracking-[0.2em]">Ascent Monitoring</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
