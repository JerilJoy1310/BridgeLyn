import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { NAV_STRUCTURE } from '../constants';
import * as LucideIcons from 'lucide-react';
import { ArrowRight, Sparkles, Zap, Target, Compass, Activity, Briefcase, Map as MapIcon } from 'lucide-react';

const NavigationMap: React.FC = () => {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Explore': return <Compass className="w-8 h-8" />;
      case 'Assessments': return <Activity className="w-8 h-8" />;
      case 'Career': return <Briefcase className="w-8 h-8" />;
      default: return <Target className="w-8 h-8" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Explore': return 'from-blue-500 to-cyan-400';
      case 'Assessments': return 'from-purple-500 to-pink-400';
      case 'Career': return 'from-emerald-500 to-teal-400';
      default: return 'from-blue-500 to-indigo-400';
    }
  };

  return (
    <section id="nav-map" className="py-32 bg-slate-950 relative overflow-hidden">
      {/* Dynamic Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-24">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-blue-400 text-sm font-bold mb-6 backdrop-blur-md"
          >
            <MapIcon className="w-4 h-4" />
            Interactive Platform Map
          </motion.div>
          <h2 className="text-4xl md:text-7xl font-bold text-white mb-6 tracking-tight font-display">
            Navigate Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">Future</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed">
            A creative bird's-eye view of the Bridgelyn ecosystem. Discover your path through our structured modules.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 relative">
          {/* Decorative SVG Lines (Desktop Only) */}
          <svg className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none -z-10" viewBox="0 0 1200 600">
            <motion.path
              d="M 400 300 Q 600 100 800 300"
              stroke="url(#gradient-line)"
              strokeWidth="2"
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              whileInView={{ pathLength: 1, opacity: 0.2 }}
              transition={{ duration: 2, ease: "easeInOut" }}
            />
            <defs>
              <linearGradient id="gradient-line" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="50%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
          </svg>

          {Object.entries(NAV_STRUCTURE).map(([category, items], catIndex) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: catIndex * 0.2 }}
              viewport={{ once: true }}
              onMouseEnter={() => setHoveredCategory(category)}
              onMouseLeave={() => setHoveredCategory(null)}
              className="relative group"
            >
              {/* Card Glow */}
              <div className={`absolute -inset-1 bg-gradient-to-r ${getCategoryColor(category)} rounded-[40px] blur opacity-0 group-hover:opacity-20 transition duration-500`} />
              
              <div className="relative p-10 rounded-[40px] bg-slate-900/60 border border-slate-800 hover:border-slate-700 transition-all backdrop-blur-2xl h-full flex flex-col shadow-2xl">
                <div className="flex flex-col items-center text-center mb-10">
                  <motion.div 
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${getCategoryColor(category)} flex items-center justify-center text-white shadow-lg mb-6 group-hover:shadow-blue-500/20 transition-all`}
                  >
                    {getCategoryIcon(category)}
                  </motion.div>
                  <h3 className="text-3xl font-bold text-white mb-2">{category}</h3>
                  <div className="w-12 h-1 bg-slate-800 rounded-full group-hover:w-24 transition-all duration-500" />
                </div>

                <div className="space-y-6 flex-grow">
                  {items.map((item, itemIndex) => {
                    const Icon = (LucideIcons as any)[item.icon] || LucideIcons.Circle;
                    return (
                      <motion.a
                        key={item.label}
                        href={item.href}
                        whileHover={{ x: 10 }}
                        className="flex items-center gap-5 p-4 rounded-2xl hover:bg-white/5 transition-all group/item border border-transparent hover:border-white/5"
                      >
                        <div className="w-12 h-12 rounded-xl bg-slate-800/50 flex items-center justify-center text-slate-500 group-hover/item:text-white group-hover/item:bg-blue-500/20 transition-all">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="flex-grow">
                          <p className="text-lg font-bold text-slate-200 group-hover/item:text-white transition-colors flex items-center gap-2">
                            {item.label}
                            <Zap className="w-4 h-4 text-yellow-500 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                          </p>
                          <p className="text-sm text-slate-500 leading-relaxed group-hover/item:text-slate-400 transition-colors">
                            {item.desc}
                          </p>
                        </div>
                        <ArrowRight className="w-5 h-5 text-slate-700 group-hover/item:text-blue-400 transition-colors" />
                      </motion.a>
                    );
                  })}
                </div>

                {/* Footer Sparkle */}
                <div className="mt-10 pt-6 border-t border-slate-800/50 flex items-center justify-center gap-2 text-slate-600 text-xs font-bold uppercase tracking-widest">
                  <Sparkles className="w-3 h-3" />
                  Explore {category}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default NavigationMap;
