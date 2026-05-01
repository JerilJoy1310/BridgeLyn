import React from 'react';
import { motion } from 'motion/react';
import { 
  UserPlus, 
  Search, 
  ShieldCheck, 
  Activity, 
  ArrowRight,
  Cpu,
  Target,
  Users
} from 'lucide-react';

const steps = [
  {
    title: "Apply for Access",
    description: "Submit your portfolio, GitHub, and project abstracts. We look for builders, not just degree holders.",
    icon: UserPlus,
    color: "text-blue-400",
    bg: "bg-blue-400/10"
  },
  {
    title: "AI Curation",
    description: "Our AI agent, Jo, analyzes your 10 Human Quotients (IQ, EQ, XQ, etc.) to evaluate your real-world potential.",
    icon: Cpu,
    color: "text-indigo-400",
    bg: "bg-indigo-400/10"
  },
  {
    title: "Get Selected",
    description: "Only the top 1% of high-potential talent is admitted to the exclusive Bridgelyn ecosystem.",
    icon: ShieldCheck,
    color: "text-emerald-400",
    bg: "bg-emerald-400/10"
  },
  {
    title: "Meaningful Connections",
    description: "Directly engage with industry professionals and mentors who are looking for talent like you.",
    icon: Users,
    color: "text-cyan-400",
    bg: "bg-cyan-400/10"
  }
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 md:py-24 px-4 md:px-6 relative overflow-hidden bg-[#020617]">
      {/* Background Accents */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] md:w-[800px] h-[300px] md:h-[800px] bg-blue-600/5 rounded-full blur-[80px] md:blur-[120px] -z-10" />
      
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12 md:mb-20">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] md:text-xs font-bold uppercase tracking-widest mb-6"
          >
            <Activity className="w-3 h-3 md:w-4 md:h-4" /> The Process
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl font-bold text-white mb-6 font-display tracking-tight px-4 md:px-0"
          >
            How Bridgelyn <span className="text-blue-500">Works</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 text-lg md:text-xl max-w-3xl mx-auto leading-relaxed font-medium px-4 md:px-0"
          >
            A structured journey from building in silence to connecting with purpose.
          </motion.p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 relative">
          {/* Connecting Lines (Desktop) */}
          <div className="hidden lg:block absolute top-[120px] left-0 w-full h-8 z-0">
            <svg width="100%" height="100%" viewBox="0 0 1000 32" fill="none" preserveAspectRatio="none">
              <path 
                d="M0 16C250 16 250 16 500 16C750 16 750 16 1000 16" 
                stroke="white" 
                strokeWidth="2" 
                strokeDasharray="8 12" 
                className="opacity-20 translate-y-[-1px]"
              />
              <motion.path 
                d="M0 16C250 16 250 16 500 16C750 16 750 16 1000 16" 
                stroke="url(#gradient-path)" 
                strokeWidth="3" 
                strokeDasharray="8 12" 
                className="opacity-60"
                initial={{ strokeDashoffset: 100 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              />
              <defs>
                <linearGradient id="gradient-path" x1="0" y1="0" x2="1000" y2="0" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#3b82f6" />
                  <stop offset="0.5" stopColor="#6366f1" />
                  <stop offset="1" stopColor="#3b82f6" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          
          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="relative z-10 group"
            >
              <div className="p-6 md:p-8 rounded-[32px] md:rounded-[40px] bg-white/5 border border-white/5 hover:border-blue-500/30 hover:bg-white/[0.07] transition-all duration-500 h-full flex flex-col">
                <div className={`w-14 h-14 md:w-16 md:h-16 rounded-xl md:rounded-2xl ${step.bg} flex items-center justify-center mb-6 md:mb-8 group-hover:scale-110 transition-transform duration-500`}>
                  <step.icon className={`w-7 h-7 md:w-8 md:h-8 ${step.color}`} />
                </div>
                
                <div className="flex items-center gap-3 mb-3 md:mb-4">
                  <span className="text-[10px] md:text-xs font-bold text-slate-500 font-mono tracking-tighter">0{i + 1}</span>
                  <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight">{step.title}</h3>
                </div>
                
                <p className="text-sm md:text-base text-slate-400 leading-relaxed font-medium mb-6 md:mb-8 flex-grow">
                  {step.description}
                </p>
                
                <div className="flex items-center gap-2 text-blue-400 text-xs md:text-sm font-bold group-hover:gap-3 transition-all">
                  Learn more <ArrowRight className="w-3 h-3 md:w-4 md:h-4" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="mt-16 md:mt-20 p-8 md:p-10 rounded-[32px] md:rounded-[48px] bg-gradient-to-br from-blue-600/10 to-indigo-600/10 border border-white/10 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-4 md:p-8 opacity-10">
            <Target className="w-24 h-24 md:w-32 md:h-32 text-blue-500" />
          </div>
          <h3 className="text-2xl md:text-3xl font-bold text-white mb-4 relative z-10">Ready to bridge the gap?</h3>
          <p className="text-sm md:text-base text-slate-400 mb-8 max-w-2xl mx-auto font-medium relative z-10 px-4 md:px-0">
            Join the elite community of Indian builders and get the access you've earned.
          </p>
          <a 
            href="#apply" 
            className="inline-flex items-center gap-2 px-6 md:px-8 py-3 md:py-4 rounded-xl md:rounded-2xl bg-blue-600 text-white font-bold text-sm md:text-base hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20 relative z-10"
          >
            Start Your Application <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
