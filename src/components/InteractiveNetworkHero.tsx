import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  Users, 
  Bell, 
  Briefcase, 
  GraduationCap, 
  UserCheck, 
  Building2, 
  ArrowRight,
  TrendingUp,
  Award,
  Zap,
  Globe,
  Sparkles,
  CheckCircle,
  Calendar
} from 'lucide-react';

interface InteractiveNetworkHeroProps {
  onNavigate: (view: any, href?: string) => void;
}

export const InteractiveNetworkHero: React.FC<InteractiveNetworkHeroProps> = ({ onNavigate }) => {
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [activePulse, setActivePulse] = useState(0);
  const [isBannerVisible, setIsBannerVisible] = useState(true);

  // Set up an interval to trigger ambient pulse ripples from the center
  useEffect(() => {
    const pulseInterval = setInterval(() => {
      setActivePulse(prev => (prev + 1) % 3);
    }, 2500);
    return () => clearInterval(pulseInterval);
  }, []);

  const nodes = [
    {
      id: 'students',
      title: 'Students',
      count: '12,450+',
      color: '#3b82f6', // Premium Blue
      borderColor: 'border-blue-500/30',
      glowColor: 'rgba(59, 130, 246, 0.4)',
      shadowColor: 'shadow-blue-500/20',
      iconBg: 'bg-blue-500/10',
      iconColor: 'text-blue-400',
      icon: GraduationCap,
      description: 'High-potential talent ready to scale & grow',
      position: 'top-left',
      coords: { x: 22, y: 22 },
      path: 'M 50 50 Q 30 40 22 22',
      details: '98% Placement • Top Indian IITs, NITs, B-Schools • Verified and curated profile credentials.'
    },
    {
      id: 'recruiters',
      title: 'Recruiters',
      count: '1,250+',
      color: '#10b981', // Emerald Green
      borderColor: 'border-emerald-500/30',
      glowColor: 'rgba(16, 185, 129, 0.4)',
      shadowColor: 'shadow-emerald-500/20',
      iconBg: 'bg-emerald-500/10',
      iconColor: 'text-emerald-400',
      icon: UserCheck,
      description: 'Active industry hiring partners & HR professionals',
      position: 'top-right',
      coords: { x: 78, y: 22 },
      path: 'M 50 50 Q 70 40 78 22',
      details: 'Top Tier HR Leads • Direct access channel • Verified hiring opportunities and CTC parity.'
    },
    {
      id: 'mentors',
      title: 'Mentors',
      count: '540+',
      color: '#f59e0b', // Amber/Coral Orange
      borderColor: 'border-amber-500/30',
      glowColor: 'rgba(245, 158, 11, 0.4)',
      shadowColor: 'shadow-amber-500/20',
      iconBg: 'bg-amber-500/10',
      iconColor: 'text-amber-400',
      icon: Users,
      description: 'FAANG & Silicon Valley experts ready to guide',
      position: 'bottom-left',
      coords: { x: 22, y: 78 },
      path: 'M 50 50 Q 30 60 22 78',
      details: 'Fortune 500 Leaders • Masterclasses • Dedicated 1:1 resume optimization sessions.'
    },
    {
      id: 'companies',
      title: 'Companies',
      count: '850+',
      color: '#8b5cf6', // Indigo/Purple
      borderColor: 'border-indigo-500/30',
      glowColor: 'rgba(139, 92, 246, 0.4)',
      shadowColor: 'shadow-indigo-500/20',
      iconBg: 'bg-indigo-500/10',
      iconColor: 'text-indigo-400',
      icon: Building2,
      description: 'Hiring entities and scaling tech startups',
      position: 'bottom-right',
      coords: { x: 78, y: 78 },
      path: 'M 50 50 Q 70 60 78 78',
      details: '140+ Fortune conglomerates • Direct API integration • Active remote and hybrid positions.'
    }
  ];

  return (
    <div className="w-full relative py-12 md:py-24">
      {/* Background soft glowing lights for network visualizer */}
      <div className="absolute top-[20%] right-[-10%] w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute bottom-[10%] left-[-10%] w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
        
        {/* Two-Column Layout */}
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Bold Copy & CTAs */}
          <div className="lg:col-span-6 text-left space-y-8">
            
            {/* Horizontal Pillar/Badges Cluster */}
            <div className="flex flex-wrap gap-2 md:gap-3">
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/5 border border-blue-500/20 text-blue-400 text-[11px] font-bold tracking-wide uppercase shadow-sm"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                Not Networking. Real Access.
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/5 border border-indigo-500/20 text-indigo-300 text-[11px] font-bold tracking-wide uppercase shadow-sm"
              >
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                Exclusively for Indian Students & Professionals
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold tracking-wide uppercase shadow-sm"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <Bell className="w-3.5 h-3.5 text-emerald-400" />
                Live Job Feeds Active
              </motion.div>
            </div>

            {/* Premium Typography Heading */}
            <div className="space-y-4">
              <motion.h1 
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.08] font-display"
              >
                Connecting <br className="hidden sm:block" />
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400 font-extrabold pb-1">
                  Ambition
                </span> <br className="hidden sm:block" />
                With <span className="bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400 font-bold">Experience</span>
              </motion.h1>

              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1 }}
                className="text-slate-300 text-lg md:text-xl leading-relaxed max-w-xl font-medium"
              >
                A curated network connecting high-potential students with industry professionals — through trust, not noise.
              </motion.p>
            </div>

            {/* Action Call-to-Actions (CTAs) */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="flex flex-col sm:flex-row items-center gap-4 pt-4"
            >
              <button 
                onClick={() => onNavigate('apply')}
                className="group relative w-full sm:w-auto px-8 py-4.5 rounded-2xl bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-500 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold text-base transition-all duration-300 flex items-center justify-center gap-3 shadow-xl hover:shadow-[0_0_30px_rgba(59,130,246,0.35)] active:scale-[0.98] cursor-pointer"
              >
                {/* SVG Live Pulse Squiggle inside CTA */}
                <span className="relative flex items-center justify-center w-5 h-5">
                  <svg className="w-5 h-5 text-white/9w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h3l3-9 4 18 3-12h5" />
                  </svg>
                </span>
                Apply for Access
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" />
              </button>

              <button 
                onClick={() => onNavigate('jobs')}
                className="w-full sm:w-auto px-8 py-4.5 rounded-2xl bg-slate-900 border border-white/10 hover:bg-white/5 text-slate-200 hover:text-white font-bold text-base transition-all duration-300 flex items-center justify-center gap-3.5"
              >
                <Briefcase className="w-5 h-5 text-blue-400" />
                Live Job Feeds
              </button>
            </motion.div>

            {/* Quick trust metrics */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="grid grid-cols-3 gap-6 pt-6 border-t border-white/5"
            >
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Global Rank</p>
                <p className="text-xl font-bold text-white mt-1">Top 1% Club</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Active Links</p>
                <p className="text-xl font-bold text-white mt-1">Real-time Hub</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Response Rate</p>
                <p className="text-emerald-400 text-xl font-bold mt-1">94% Guaranteed</p>
              </div>
            </motion.div>

          </div>

          {/* Right Column: Interactive Animated Central Network Visualizer */}
          <div className="lg:col-span-6 flex items-center justify-center">
            
            {/* Networking Container */}
            <div className="relative w-full aspect-square max-w-[480px] md:max-w-[500px] rounded-full flex items-center justify-center select-none">
              
              {/* Rotating background dotted globe mesh lines */}
              <div className="absolute inset-0 border border-white/5 rounded-full animate-spin pointer-events-none" style={{ animationDuration: '60s' }} />
              <div className="absolute inset-4 border border-blue-500/5 rounded-full animate-spin pointer-events-none" style={{ animationDuration: '45s', animationDirection: 'reverse' }} />
              <div className="absolute inset-12 border border-sky-400/[0.03] rounded-full pointer-events-none flex items-center justify-center">
                
                {/* Visual Dotted Grid representing Globe Lines */}
                <svg className="w-full h-full opacity-35 text-[rgba(59,130,246,0.15)] filter blur-[0.5px]" viewBox="0 0 100 100" fill="currentColor">
                  <circle cx="50" cy="50" r="48" stroke="currentColor" strokeWidth="0.1" strokeDasharray="1,2" fill="none" />
                  <circle cx="50" cy="50" r="38" stroke="currentColor" strokeWidth="0.1" strokeDasharray="1,1" fill="none" />
                  <circle cx="50" cy="50" r="28" stroke="currentColor" strokeWidth="0.1" strokeDasharray="1,2" fill="none" />
                  <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeWidth="0.05" strokeDasharray="2,2" />
                  <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeWidth="0.05" strokeDasharray="2,2" />
                  <line x1="15" y1="15" x2="85" y2="85" stroke="currentColor" strokeWidth="0.05" strokeDasharray="2,2" />
                  <line x1="15" y1="85" x2="85" y2="15" stroke="currentColor" strokeWidth="0.05" strokeDasharray="2,2" />
                </svg>
              </div>

              {/* Central Bridgelyn Node Ripple Effects */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="absolute w-44 h-44 rounded-full border border-blue-500/20"
                    initial={{ scale: 0.8, opacity: 0.5 }}
                    animate={{
                      scale: activePulse === i ? [0.8, 2.2] : 0.8,
                      opacity: activePulse === i ? [0.5, 0] : 0
                    }}
                    transition={{
                      duration: 2.2,
                      ease: 'easeOut',
                    }}
                  />
                ))}
              </div>

              {/* Dynamic Connecting Lines SVG Canvas */}
              <svg 
                className="absolute inset-0 w-full h-full pointer-events-none z-0" 
                viewBox="0 0 100 100"
              >
                <defs>
                  {/* Glowing filter */}
                  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="1.5" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                  
                  {/* Gradients for connecting fibers */}
                  {nodes.map(node => (
                    <linearGradient key={node.id} id={`grad-${node.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.8" />
                      <stop offset="100%" stopColor={node.color} stopOpacity="0.4" />
                    </linearGradient>
                  ))}
                </defs>

                {/* Connection paths */}
                {nodes.map(node => {
                  const isActive = hoveredNode === node.id || hoveredNode === null;
                  return (
                    <g key={node.id}>
                      {/* Connection Line Backdrop shadow */}
                      <path 
                        d={node.path} 
                        stroke="#1e293b" 
                        strokeWidth="3" 
                        fill="none" 
                        opacity="0.3"
                      />
                      {/* Primary fiber connection */}
                      <motion.path 
                        d={node.path} 
                        stroke={`url(#grad-${node.id})`}
                        strokeWidth={hoveredNode === node.id ? "2.5" : "1.5"}
                        fill="none" 
                        className="transition-all duration-300"
                        opacity={isActive ? "1" : "0.3"}
                        strokeDasharray={hoveredNode === node.id ? "none" : "2,2"}
                      />

                      {/* Moving light pulses along fibers */}
                      {isActive && (
                        <motion.circle
                          r="1.8"
                          fill={node.color}
                          filter="url(#glow)"
                          style={{
                            offsetPath: `path('${node.path}')`,
                          }}
                          animate={{
                            offsetDistance: ["0%", "100%"]
                          }}
                          transition={{
                            duration: hoveredNode === node.id ? 1.2 : 2.5,
                            repeat: Infinity,
                            ease: "easeInOut"
                          }}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Central Node Element (Bridgelyn Bridge Hub) */}
              <div className="absolute z-20 flex flex-col items-center justify-center">
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="w-32 h-32 md:w-36 md:h-36 rounded-full bg-slate-900 border-2 border-blue-500/40 p-1 flex flex-col items-center justify-center text-center shadow-[0_0_40px_rgba(59,130,246,0.3)] backdrop-blur-xl cursor-default relative overflow-hidden"
                >
                  {/* Subtle rotating accent ring */}
                  <div className="absolute inset-0 border-t-2 border-r-2 border-transparent border-blue-400/20 rounded-full animate-spin" style={{ animationDuration: '10s' }} />

                  {/* SVG Bridge Icon matching Screenshot logo */}
                  <div className="text-blue-500 mb-1.5 flex justify-center text-center">
                    <svg className="w-12 h-12 text-blue-500 hover:text-cyan-400 transition-colors duration-300" viewBox="0 0 100 60" fill="none" stroke="currentColor" strokeWidth="2.5">
                      {/* Bridge Arches */}
                      <path d="M 10 40 Q 50 15 90 40" strokeWidth="4" strokeLinecap="round" />
                      <path d="M 10 48 Q 50 25 90 48" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
                      
                      {/* Vertical Suspender Cables */}
                      <line x1="25" y1="36" x2="25" y2="44" strokeWidth="1.5" />
                      <line x1="37" y1="28" x2="37" y2="46" strokeWidth="1.5" />
                      <line x1="50" y1="26" x2="50" y2="47" strokeWidth="1.5" />
                      <line x1="63" y1="28" x2="63" y2="46" strokeWidth="1.5" />
                      <line x1="75" y1="36" x2="75" y2="44" strokeWidth="1.5" />

                      {/* Bridge Deck Anchor */}
                      <line x1="10" y1="44" x2="90" y2="44" strokeWidth="2" opacity="0.8" />
                    </svg>
                  </div>
                  
                  {/* Hub identifier */}
                  <span className="text-white font-display font-black text-sm md:text-base tracking-wider">
                    Bridgelyn
                  </span>
                </motion.div>
              </div>

              {/* Surrounding Nodes (Students, Recruiters, Mentors, Companies) */}
              {nodes.map(node => {
                const IconComponent = node.icon;
                const isHovered = hoveredNode === node.id;
                const isAnyHovered = hoveredNode !== null;
                const opacityStyle = !isAnyHovered || isHovered ? "opacity-100 scale-100" : "opacity-45 scale-95";

                return (
                  <div
                    key={node.id}
                    className={`absolute z-30 transition-all duration-300 ${opacityStyle}`}
                    style={{
                      top: `${node.coords.y}%`,
                      left: `${node.coords.x}%`,
                      transform: 'translate(-50%, -50%)',
                      width: '60%',
                    }}
                    onMouseEnter={() => setHoveredNode(node.id)}
                    onMouseLeave={() => setHoveredNode(null)}
                  >
                    <motion.div 
                      whileHover={{ y: -5, scale: 1.02 }}
                      className={`mx-auto max-w-[170px] p-4 rounded-2xl bg-slate-900/90 border border-white/10 shadow-2xl relative cursor-pointer group hover:border-${node.id === 'students' ? 'blue' : node.id === 'recruiters' ? 'emerald' : node.id === 'mentors' ? 'amber' : 'indigo'}-400/50 flex flex-col items-center text-center`}
                      style={{
                        boxShadow: isHovered ? `0 15px 30px -10px ${node.glowColor}` : 'none'
                      }}
                    >
                      {/* Active category icon indicator inside circular colored dot banner */}
                      <div className={`w-11 h-11 rounded-full ${node.iconBg} ${node.iconColor} flex items-center justify-center mb-2.5 shadow-md border border-white/5`}>
                        <IconComponent className="w-5.5 h-5.5" />
                      </div>

                      <div className="space-y-0.5">
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">{node.title}</p>
                        <p className="text-lg font-extrabold text-white" style={{ color: node.color }}>{node.count}</p>
                      </div>

                      {/* Tooltip dynamic hover reveal details */}
                      <AnimatePresence>
                        {isHovered && (
                          <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute top-[110%] left-1/2 -translate-x-1/2 w-[240px] p-3 rounded-xl bg-slate-950 border border-white/10 shadow-2xl z-50 text-left space-y-1.5 pointer-events-none"
                          >
                            <div className="flex items-center gap-1.5 font-bold text-xs text-white uppercase tracking-wider">
                              <Sparkles className="w-3.5 h-3.5" style={{ color: node.color }} />
                              {node.title} Hub Insights
                            </div>
                            <p className="text-[11px] text-slate-300 leading-relaxed font-medium">
                              {node.details}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </div>
                );
              })}

            </div>
          </div>

        </div>

        {/* BOTTOM SECTION: Statistics Board */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mt-20 rounded-[32px] bg-slate-900/60 border border-white/10 p-6 md:p-8 backdrop-blur-xl shadow-2xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 divide-y sm:divide-y-0 lg:divide-x divide-white/5">
            {nodes.map((node, idx) => {
              const IconComponent = node.icon;
              return (
                <div 
                  key={node.id} 
                  className={`flex flex-col md:flex-row items-center md:items-start gap-4 text-center md:text-left ${idx > 0 ? 'pt-6 sm:pt-0 lg:pl-8' : ''}`}
                >
                  <div className={`w-12 h-12 rounded-full ${node.iconBg} ${node.iconColor} flex items-center justify-center flex-shrink-0 shadow-inner border border-white/5`}>
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-col items-center md:items-start">
                      <span className="text-2xl font-black text-white leading-none tracking-tight">{node.count}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider mt-1" style={{ color: node.color }}>{node.title}</span>
                    </div>
                    <p className="text-xs text-slate-400 font-medium leading-relaxed mt-1">
                      {node.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* FLOATING BANNER ALERT: Live Peer Review banner */}
        <AnimatePresence>
          {isBannerVisible && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="mt-6 w-full max-w-4xl mx-auto"
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 backdrop-blur-xl shadow-lg">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    LIVE
                  </span>
                  <div className="flex items-center gap-2 text-slate-200 text-sm font-medium">
                    <Calendar className="w-4 h-4 text-indigo-400" />
                    <span>Resume Peer Review Group — Live now</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => onNavigate('resume-checker')}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 text-xs font-bold transition-all"
                  >
                    View Calendar
                  </button>
                  <button 
                    onClick={() => setIsBannerVisible(false)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
};
