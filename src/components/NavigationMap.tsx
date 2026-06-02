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
    <section id="nav-map" ref={containerRef} style={{ position: 'relative' }} className="py-32 bg-[#020617] relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 opacity-20">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent_70%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-16 md:mb-32">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-blue-400 text-[10px] md:text-sm font-bold mb-6 backdrop-blur-md uppercase tracking-widest"
          >
            <MapIcon className="w-4 h-4" />
            Interactive Platform Journey
          </motion.div>
          <h2 className="text-3xl md:text-7xl font-bold text-white mb-6 tracking-tight font-display">
            The <span className="text-gradient-blue">Bridgelyn</span> Street
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-base md:text-lg font-medium px-4 md:px-0">
            Walk through our ecosystem. Each building represents a milestone in your professional journey.
          </p>
        </div>

        {/* The Street Layout */}
        <div className="relative py-20 px-4 md:px-0">
          {/* The Road (Central Rail) */}
          <div className="absolute left-6 md:left-1/2 -translate-x-1/2 top-0 bottom-0 w-1 md:w-4 z-0">
            {/* The main road track */}
            <div className="absolute inset-0 bg-slate-800/30 rounded-full border border-white/5" />
            
            {/* Dashed Center Line (The 'Dots' / Markings) */}
            <div className="absolute inset-0 flex flex-col items-center justify-between py-10">
              {Array.from({ length: 150 }).map((_, i) => (
                <div 
                  key={i} 
                  className="w-0.5 md:w-1 h-12 md:h-16 bg-white/10 rounded-full shadow-[0_0_5px_rgba(255,255,255,0.05)]" 
                />
              ))}
            </div>

            {/* Glowing Active Track (Scroll Progress) */}
            <motion.div 
              style={{ height: studentY }}
              className="absolute top-0 left-0 right-0 bg-gradient-to-b from-blue-600 to-indigo-600 rounded-full shadow-[0_0_15px_rgba(37,99,235,0.5)] z-10"
            />
            
            {/* Walking Student (Marker) */}
            <motion.div 
              style={{ top: studentY }}
              className="absolute left-1/2 -translate-x-1/2 z-30 -mt-6 md:-mt-8"
            >
              <div className="relative">
                <motion.div 
                  animate={{ 
                    y: [0, -8, 0],
                    scale: [1, 1.05, 1],
                    boxShadow: [
                      "0 0 20px rgba(37,99,235,0.4)",
                      "0 0 40px rgba(37,99,235,0.6)",
                      "0 0 20px rgba(37,99,235,0.4)"
                    ]
                  }}
                  transition={{ 
                    duration: 0.8, 
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="w-12 h-12 md:w-16 md:h-16 rounded-[20px] md:rounded-[24px] bg-blue-600 text-white flex items-center justify-center border-2 border-white/30 backdrop-blur-md"
                >
                  <GraduationCap className="w-6 h-6 md:w-8 md:h-8" />
                </motion.div>
                
                {/* Visual Glow Trail */}
                <div className="absolute -inset-4 bg-blue-500/20 blur-2xl -z-10 rounded-full" />
              </div>
            </motion.div>
          </div>

          {/* Buildings (Navigation Items) */}
          <div className="relative z-10 space-y-32 md:space-y-64 pt-20">
            {allItems.map((item, index) => {
              const Icon = (LucideIcons as any)[item.icon] || LucideIcons.Circle;
              const isLeft = index % 2 === 0;
              
              return (
                <div key={item.label} className="flex items-center justify-center w-full">
                  <div className={`flex items-center w-full max-w-6xl flex-row md:${isLeft ? 'flex-row' : 'flex-row-reverse'} md:justify-center pl-10 md:pl-0`}>
                    {/* Building Side */}
                    <motion.div 
                      initial={{ opacity: 0, x: 50 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: "-100px" }}
                      className={`w-full md:w-[45%] text-left ${isLeft ? 'md:text-right md:pr-24' : 'md:text-left md:pl-24'}`}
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
                        <div className={`p-6 md:p-10 rounded-[32px] md:rounded-[56px] border transition-all duration-500 hover:scale-105 hover:shadow-[0_20px_50px_rgba(0,0,0,0.3)] ${getCategoryColor(item.category)}`}>
                          <div className={`flex items-center gap-3 md:gap-5 mb-4 md:mb-6 ${isLeft ? 'flex-row-reverse' : 'flex-row'}`}>
                            <div className="p-3 md:p-5 rounded-xl md:rounded-[24px] bg-white/5 border border-white/10 text-white group-hover:bg-blue-600 group-hover:text-white transition-all shadow-lg flex-shrink-0">
                              <Icon className="w-5 h-5 md:w-8 md:h-8" />
                            </div>
                            <h3 className="text-xl md:text-4xl font-black text-white group-hover:text-blue-400 transition-colors tracking-tight">
                              {item.label}
                            </h3>
                          </div>
                          <p className="text-xs md:text-xl text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors font-medium line-clamp-3 md:line-clamp-none">
                            {item.desc}
                          </p>
                          <div className={`mt-6 md:mt-8 flex items-center gap-3 text-[8px] md:text-xs font-black uppercase tracking-[0.2em] ${isLeft ? 'justify-end' : 'justify-start'}`}>
                            Explore Module <ArrowRight className="w-3 h-3 md:w-4 md:h-4 transition-transform group-hover:translate-x-1" />
                          </div>
                        </div>
                      </button>
                    </motion.div>

                    {/* Spacer for Road + Connecting Dot */}
                    <div className="w-2 md:w-4 flex flex-col items-center justify-center relative flex-shrink-0">
                      <div className="h-20 md:h-32 w-1 bg-white/5 absolute -top-1/2" />
                      <motion.div 
                        initial={{ scale: 0 }}
                        whileInView={{ scale: 1 }}
                        className="w-4 h-4 md:w-6 md:h-6 rounded-full bg-[#020617] border-4 border-blue-500 z-20 shadow-[0_0_20px_rgba(59,130,246,0.8)]"
                      />
                      <div className="h-20 md:h-32 w-1 bg-white/5 absolute -bottom-1/2" />
                    </div>

                    {/* Building Visual Side */}
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.8, rotate: isLeft ? 5 : -5 }}
                      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                      viewport={{ once: true, margin: "-100px" }}
                      className={`hidden md:flex md:w-[45%] ${isLeft ? 'justify-start pl-24' : 'justify-end pr-24'}`}
                    >
                      <div className="relative w-32 h-48 md:w-48 md:h-64 rounded-t-[32px] md:rounded-t-[48px] bg-gradient-to-b from-slate-800 to-slate-900 border-x-[6px] border-t-[6px] border-slate-700/50 shadow-2xl flex flex-col items-center justify-center group overflow-hidden">
                        {/* Windows */}
                        <div className="grid grid-cols-2 gap-3 md:gap-5 mb-6">
                          {Array.from({ length: 4 }).map((_, i) => (
                            <motion.div 
                              key={i}
                              animate={{ opacity: [0.1, 0.4, 0.1], scale: [1, 1.1, 1] }}
                              transition={{ duration: 3, delay: i * 0.7, repeat: Infinity }}
                              className="w-6 h-6 md:w-10 md:h-10 rounded-xl bg-blue-400/10 border border-blue-400/10" 
                            />
                          ))}
                        </div>
                        <div className="text-slate-600 group-hover:text-blue-400 transition-all duration-500 scale-125">
                          {getBuildingIcon(index)}
                        </div>
                        {/* Interactive Door */}
                        <div className="absolute bottom-0 w-10 h-14 md:w-16 md:h-20 bg-slate-950 rounded-t-xl border-t-4 border-x-4 border-slate-800 group-hover:border-blue-900 transition-colors" />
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
