import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';
import { NAV_STRUCTURE } from '../constants';
import * as LucideIcons from 'lucide-react';
import { 
  ArrowRight, 
  Sparkles, 
  Zap, 
  Target, 
  Compass, 
  Activity, 
  Briefcase, 
  Map as MapIcon,
  GraduationCap,
  Building2,
  Store,
  School,
  Warehouse,
  Factory
} from 'lucide-react';

interface NavigationMapProps {
  onNavigate: (view: any, href?: string) => void;
}

const NavigationMap: React.FC<NavigationMapProps> = ({ onNavigate }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 500,
    damping: 40,
    restDelta: 0.001
  });

  // Student movement along the road
  const studentY = useTransform(smoothProgress, [0, 1], ["0%", "100%"]);
  const studentRotate = useTransform(smoothProgress, [0, 1], [0, 360]);

  // Flatten nav structure for the street layout
  const allItems = [
    ...NAV_STRUCTURE.Explore.map(item => ({ ...item, category: 'Explore' })),
    ...NAV_STRUCTURE.Assessments.map(item => ({ ...item, category: 'Assessments' })),
    ...NAV_STRUCTURE.Career.map(item => ({ ...item, category: 'Career' }))
  ];

  const getBuildingIcon = (index: number) => {
    const icons = [Building2, Store, School, Warehouse, Factory];
    const Icon = icons[index % icons.length];
    return <Icon className="w-8 h-8 md:w-12 md:h-12" />;
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Explore': return 'text-blue-400 border-blue-500/30 bg-blue-500/5';
      case 'Assessments': return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5';
      case 'Career': return 'text-purple-400 border-purple-500/30 bg-purple-500/5';
      default: return 'text-blue-400 border-blue-500/30 bg-blue-500/5';
    }
  };

  return (
    <section id="nav-map" ref={containerRef} className="py-32 bg-[#020617] relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 opacity-20">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent_70%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-32">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-blue-400 text-sm font-bold mb-6 backdrop-blur-md"
          >
            <MapIcon className="w-4 h-4" />
            Interactive Platform Journey
          </motion.div>
          <h2 className="text-4xl md:text-7xl font-bold text-white mb-6 tracking-tight font-display">
            The <span className="text-gradient-blue">Bridgelyn</span> Street
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg font-medium">
            Walk through our ecosystem. Each building represents a milestone in your professional journey.
          </p>
        </div>

        {/* The Street Layout */}
        <div className="relative min-h-[2000px] md:min-h-[2500px] py-20">
          {/* The Road */}
          <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-12 md:w-24 bg-slate-800/50 rounded-full border-x-4 border-slate-700/30 overflow-hidden">
            {/* Road Markings */}
            <div className="absolute inset-0 flex flex-col items-center justify-around py-10">
              {Array.from({ length: 20 }).map((_, i) => (
                <div key={i} className="w-1 md:w-2 h-10 md:h-16 bg-blue-500/30 rounded-full" />
              ))}
            </div>
            
            {/* Walking Student */}
            <motion.div 
              style={{ top: studentY }}
              className="absolute left-1/2 -translate-x-1/2 z-30"
            >
              <div className="relative">
                <motion.div 
                  animate={{ 
                    y: [0, -10, 0],
                    scale: [1, 1.1, 1]
                  }}
                  transition={{ 
                    duration: 0.6, 
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="w-12 h-12 md:w-16 md:h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-2xl shadow-blue-600/50 border-2 border-white/20"
                >
                  <GraduationCap className="w-6 h-6 md:w-8 md:h-8" />
                </motion.div>
                {/* Walking Dust/Particles */}
                <motion.div 
                  animate={{ opacity: [0, 1, 0], scale: [0.5, 1.5, 0.5] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-1 bg-white/20 rounded-full blur-sm"
                />
              </div>
            </motion.div>
          </div>

          {/* Buildings (Navigation Items) */}
          <div className="relative z-10 space-y-32 md:space-y-48">
            {allItems.map((item, index) => {
              const Icon = (LucideIcons as any)[item.icon] || LucideIcons.Circle;
              const isLeft = index % 2 === 0;
              
              return (
                <div key={item.label} className="flex items-center justify-center w-full">
                  <div className={`flex items-center w-full max-w-5xl ${isLeft ? 'flex-row' : 'flex-row-reverse'}`}>
                    {/* Building Side */}
                    <motion.div 
                      initial={{ opacity: 0, x: isLeft ? -50 : 50 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: "-100px" }}
                      className={`w-[80%] md:w-[45%] ${isLeft ? 'text-right pr-4 md:pr-16' : 'text-left pl-4 md:pl-16'}`}
                    >
                      <button 
                        onClick={() => {
                          const viewMap: Record<string, string> = {
                            'Eligibility': 'eligibility',
                            'Jobs': 'jobs',
                            'Resume Checker': 'resume-checker',
                            'Apply': 'apply'
                          };

                          if (viewMap[item.label]) {
                            onNavigate(viewMap[item.label]);
                          } else if (item.href.startsWith('#')) {
                            onNavigate('landing', item.href);
                          }
                        }}
                        className="group inline-block text-left w-full"
                      >
                        <div className={`p-6 md:p-8 rounded-[32px] md:rounded-[40px] border transition-all duration-500 hover:scale-105 hover:shadow-2xl ${getCategoryColor(item.category)}`}>
                          <div className={`flex items-center gap-4 mb-4 ${isLeft ? 'flex-row-reverse' : 'flex-row'}`}>
                            <div className="p-3 md:p-4 rounded-2xl bg-white/5 border border-white/10 text-white group-hover:bg-blue-600 group-hover:text-white transition-all">
                              <Icon className="w-5 h-5 md:w-6 md:h-6" />
                            </div>
                            <h3 className="text-xl md:text-3xl font-bold text-white group-hover:text-blue-400 transition-colors">
                              {item.label}
                            </h3>
                          </div>
                          <p className="text-sm md:text-lg text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors">
                            {item.desc}
                          </p>
                          <div className={`mt-6 flex items-center gap-2 text-xs font-bold uppercase tracking-widest ${isLeft ? 'justify-end' : 'justify-start'}`}>
                            Explore <ArrowRight className={`w-3 h-3 transition-transform group-hover:translate-x-1 ${isLeft ? 'rotate-0' : 'rotate-0'}`} />
                          </div>
                        </div>
                      </button>
                    </motion.div>

                    {/* Spacer for Road */}
                    <div className="w-12 md:w-24 flex-shrink-0 flex items-center justify-center">
                      <motion.div 
                        initial={{ scale: 0 }}
                        whileInView={{ scale: 1 }}
                        className="w-3 h-3 md:w-4 md:h-4 rounded-full bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.5)]"
                      />
                    </div>

                    {/* Building Visual Side */}
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.8, rotate: isLeft ? 5 : -5 }}
                      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                      viewport={{ once: true, margin: "-100px" }}
                      className={`hidden md:flex md:w-[45%] ${isLeft ? 'justify-start pl-16' : 'justify-end pr-16'}`}
                    >
                      <div className={`relative w-24 h-32 md:w-40 md:h-56 rounded-t-[24px] md:rounded-t-[40px] bg-gradient-to-b from-slate-800 to-slate-900 border-x-4 border-t-4 border-slate-700/50 shadow-2xl flex flex-col items-center justify-center group overflow-hidden`}>
                        {/* Windows */}
                        <div className="grid grid-cols-2 gap-2 md:gap-4 mb-4">
                          {Array.from({ length: 4 }).map((_, i) => (
                            <motion.div 
                              key={i}
                              animate={{ opacity: [0.2, 0.5, 0.2] }}
                              transition={{ duration: 2, delay: i * 0.5, repeat: Infinity }}
                              className="w-4 h-4 md:w-8 md:h-8 rounded-md bg-blue-400/20" 
                            />
                          ))}
                        </div>
                        <div className="text-slate-500 group-hover:text-blue-400 transition-colors">
                          {getBuildingIcon(index)}
                        </div>
                        {/* Door */}
                        <div className="absolute bottom-0 w-8 h-10 md:w-12 md:h-16 bg-slate-950 rounded-t-lg border-t-2 border-x-2 border-slate-800" />
                      </div>
                    </motion.div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* End of Street */}
        <div className="text-center mt-32">
          <div className="inline-block p-8 rounded-[40px] bg-blue-600/10 border border-blue-500/20 backdrop-blur-xl">
            <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">Your Journey Continues...</h3>
            <p className="text-slate-400 mb-8 max-w-md mx-auto">
              The road to success is always under construction. Keep moving forward with Bridgelyn.
            </p>
            <button 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-8 py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all flex items-center gap-2 mx-auto"
            >
              Back to Start <Zap className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NavigationMap;
