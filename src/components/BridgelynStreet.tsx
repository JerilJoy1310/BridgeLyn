import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, 
  Search, 
  Users, 
  TrendingUp, 
  Trophy, 
  ArrowRight,
  ChevronRight,
  Sparkles,
  Globe,
  Brain,
  Cpu,
  Rocket
} from 'lucide-react';

const STAGES = [
  {
    id: 'discover',
    title: 'Discover',
    description: 'A student with dreams takes the first step',
    icon: MapPin,
    industryIcon: Sparkles,
    color: 'from-blue-600 to-cyan-400',
    glow: 'shadow-blue-500/20',
    bg: 'radial-gradient(circle at 50% 30%, #1e40af 0%, transparent 70%)',
    details: ['Opportunities', 'Discover', 'Learn', 'Grow']
  },
  {
    id: 'explore',
    title: 'Explore',
    description: 'He explores new skills, opportunities and possibilities',
    icon: Search,
    industryIcon: Globe,
    color: 'from-sky-500 to-blue-400',
    glow: 'shadow-sky-500/20',
    bg: 'radial-gradient(circle at 50% 30%, #0369a1 0%, transparent 70%)',
    details: ['Projects', 'Courses', 'Events', 'Assessments']
  },
  {
    id: 'connect',
    title: 'Connect',
    description: 'He connects with mentors and like-minded people',
    icon: Users,
    industryIcon: Brain,
    color: 'from-indigo-600 to-purple-400',
    glow: 'shadow-indigo-500/20',
    bg: 'radial-gradient(circle at 50% 30%, #4338ca 0%, transparent 70%)',
    details: ['Mentors', 'Forums', 'Community', 'Networking']
  },
  {
    id: 'grow',
    title: 'Learn & Grow',
    description: 'Guided by mentors, he learns, builds and improves every day',
    icon: TrendingUp,
    industryIcon: Cpu,
    color: 'from-emerald-600 to-teal-400',
    glow: 'shadow-emerald-500/20',
    bg: 'radial-gradient(circle at 50% 30%, #047857 0%, transparent 70%)',
    details: ['Skills', 'Projects', 'Feedback', 'Leaderboard']
  },
  {
    id: 'succeed',
    title: 'Succeed',
    description: 'He achieves his goals and becomes an inspiration for others',
    icon: Trophy,
    industryIcon: Rocket,
    color: 'from-amber-500 to-orange-400',
    glow: 'shadow-amber-500/20',
    bg: 'radial-gradient(circle at 50% 30%, #b45309 0%, transparent 70%)',
    details: ['Rankings', 'Badges', 'Impact', 'Success']
  }
];

export default function BridgelynStreet({ onStart }: { onStart?: () => void }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div className="w-full bg-[#020617] py-24 px-6 relative overflow-hidden">
      {/* Dynamic Parallax Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white/20 rounded-full"
            initial={{ 
              x: Math.random() * 100 + '%', 
              y: Math.random() * 100 + '%',
              opacity: Math.random() * 0.5 
            }}
            animate={{ 
              y: [null, '-100vh'],
              opacity: [0, 0.5, 0]
            }}
            transition={{ 
              duration: Math.random() * 20 + 20, 
              repeat: Infinity, 
              ease: "linear",
              delay: Math.random() * 20 
            }}
          />
        ))}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto space-y-16 relative z-10">
        {/* Header */}
        <div className="text-center space-y-4">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-white font-display tracking-tight"
          >
            Your Journey. Our Guidance. <span className="text-amber-500 italic">Your Success.</span>
          </motion.h2>
        </div>

        {/* The Street */}
        <div className="flex flex-col lg:flex-row gap-4 h-auto lg:h-[700px] perspective-1000">
          {STAGES.map((stage, index) => (
            <motion.div
              key={stage.id}
              className={`relative overflow-hidden rounded-[40px] border border-white/5 cursor-pointer flex-1 transition-all group h-[400px] lg:h-full`}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              initial={false}
              animate={{
                flex: hoveredIndex === index ? 3 : 1,
                opacity: hoveredIndex !== null && hoveredIndex !== index ? 0.4 : 1,
                rotateY: hoveredIndex === index ? 0 : (hoveredIndex !== null ? (hoveredIndex > index ? -5 : 5) : 0),
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              {/* Card Atmosphere */}
              <div 
                className="absolute inset-0 transition-opacity duration-700 opacity-20 group-hover:opacity-100"
                style={{ background: stage.bg }}
              />
              
              {/* Moving Grid Background */}
              <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent)] opacity-20" />

              {/* Parallax Floating Industry Icon */}
              <motion.div
                className="absolute top-12 right-12 text-white/10 group-hover:text-white/20 transition-colors"
                animate={{ 
                  y: [0, -20, 0],
                  rotate: [0, 10, 0]
                }}
                transition={{ 
                  duration: 4, 
                  repeat: Infinity, 
                  ease: "easeInOut" 
                }}
              >
                <stage.industryIcon className="w-24 h-24 stroke-[1]" />
              </motion.div>

              {/* Content Mesh */}
              <div className="absolute inset-0 p-10 flex flex-col justify-end">
                {/* Floating Tags (Cinematic detail) */}
                <div className="hidden lg:flex flex-col gap-3 mb-auto items-start">
                  {stage.details.map((detail, dIdx) => (
                    <motion.div 
                      key={detail}
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ 
                        x: hoveredIndex === index ? 0 : -20, 
                        opacity: hoveredIndex === index ? 0.9 : 0 
                      }}
                      transition={{ delay: dIdx * 0.1 }}
                      className="px-5 py-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl text-[10px] font-black uppercase tracking-[0.2em] text-white shadow-2xl flex items-center gap-3"
                    >
                      <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${stage.color}`} />
                      {detail}
                    </motion.div>
                  ))}
                </div>

                {/* Stage Info */}
                <div className="space-y-8 text-center lg:text-left">
                  <motion.div 
                    className={`w-16 h-16 rounded-[24px] bg-gradient-to-br ${stage.color} flex items-center justify-center text-white mx-auto lg:mx-0 shadow-2xl ${stage.glow}`}
                    animate={{ scale: hoveredIndex === index ? [1, 1.1, 1] : 1 }}
                    transition={{ repeat: Infinity, duration: 2 }}
                  >
                    <stage.icon className="w-8 h-8" />
                  </motion.div>
                  
                  <div className="space-y-4">
                    <h3 className="text-4xl lg:text-3xl font-bold text-white group-hover:text-amber-400 transition-colors uppercase tracking-widest font-display">
                      {stage.title}
                    </h3>
                    <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-[280px] mx-auto lg:mx-0 italic opacity-0 group-hover:opacity-100 transition-all duration-500 translate-y-4 group-hover:translate-y-0">
                      {stage.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive Edge Light */}
              <div className={`absolute bottom-0 inset-x-0 h-1.5 bg-gradient-to-r ${stage.color} opacity-0 group-hover:opacity-100 transition-opacity blur-sm`} />
            </motion.div>
          ))}
        </div>

        {/* Progress Timeline */}
        <div className="flex flex-col items-center space-y-10">
          <div className="relative w-full max-w-3xl h-1 bg-white/5 rounded-full overflow-hidden flex items-center justify-between px-4">
            {/* Animated Progress Line */}
            <motion.div 
               className="absolute left-0 top-0 h-full bg-gradient-to-r from-blue-600 via-purple-600 to-amber-500"
               initial={{ width: '0%' }}
               animate={{ width: hoveredIndex !== null ? `${((hoveredIndex + 1) / STAGES.length) * 100}%` : '20%' }}
            />
            
            {STAGES.map((_, i) => (
              <div 
                key={i} 
                className={`w-3 h-3 rounded-full relative z-10 transition-all duration-500 ${
                  hoveredIndex !== null && hoveredIndex >= i ? 'bg-white scale-125 shadow-[0_0_15px_rgba(255,255,255,0.8)]' : 'bg-slate-800'
                }`} 
              />
            ))}
          </div>

          <div className="text-center space-y-8">
            <div className="space-y-2">
              <p className="text-slate-400 font-medium">At Bridgelyn, we don't just guide you.</p>
              <h4 className="text-3xl font-bold text-white font-display">We build your <span className="text-indigo-400 italic">future.</span></h4>
            </div>

            <button 
              onClick={onStart}
              className="group relative px-12 py-5 rounded-[24px] bg-white text-indigo-950 font-black uppercase tracking-[0.2em] text-xs hover:scale-110 active:scale-95 transition-all shadow-2xl flex items-center justify-center gap-4 mx-auto overflow-hidden"
            >
               <div className="absolute inset-0 bg-blue-600 translate-y-full group-hover:translate-y-0 transition-transform duration-500 -z-10" />
               <span className="group-hover:text-white transition-colors">Start Your Journey</span>
               <ArrowRight className="w-5 h-5 group-hover:text-white transition-colors" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
