import React from 'react';
import { motion } from 'motion/react';
import { 
  UserPlus, 
  Search, 
  ShieldCheck, 
  Zap, 
  ArrowRight,
  Sparkles,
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
    icon: Sparkles,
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
    <section id="how-it-works" className="py-24 px-6 relative overflow-hidden bg-[#020617]">
      {/* Background Accents */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-600/5 rounded-full blur-[120px] -z-10" />
      
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-widest mb-6"
          >
            <Zap className="w-4 h-4" /> The Process
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-6xl font-bold text-white mb-6 font-display tracking-tight"
          >
            How Bridgelyn <span className="text-blue-500">Works</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 text-xl max-w-3xl mx-auto leading-relaxed font-medium"
          >
            A structured journey from building in silence to connecting with purpose.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {/* Connecting Lines (Desktop) */}
          <div className="hidden lg:block absolute top-1/2 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-y-1/2 z-0" />
          
          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="relative z-10 group"
            >
              <div className="p-8 rounded-[40px] bg-white/5 border border-white/5 hover:border-blue-500/30 hover:bg-white/[0.07] transition-all duration-500 h-full flex flex-col">
                <div className={`w-16 h-16 rounded-2xl ${step.bg} flex items-center justify-center mb-8 group-hover:scale-110 transition-transform duration-500`}>
                  <step.icon className={`w-8 h-8 ${step.color}`} />
                </div>
                
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-bold text-slate-500 font-mono tracking-tighter">0{i + 1}</span>
                  <h3 className="text-2xl font-bold text-white tracking-tight">{step.title}</h3>
                </div>
                
                <p className="text-slate-400 leading-relaxed font-medium mb-8 flex-grow">
                  {step.description}
                </p>
                
                <div className="flex items-center gap-2 text-blue-400 text-sm font-bold group-hover:gap-3 transition-all">
                  Learn more <ArrowRight className="w-4 h-4" />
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
          className="mt-20 p-10 rounded-[48px] bg-gradient-to-br from-blue-600/10 to-indigo-600/10 border border-white/10 text-center relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Target className="w-32 h-32 text-blue-500" />
          </div>
          <h3 className="text-3xl font-bold text-white mb-4 relative z-10">Ready to bridge the gap?</h3>
          <p className="text-slate-400 mb-8 max-w-2xl mx-auto font-medium relative z-10">
            Join the elite community of Indian builders and get the access you've earned.
          </p>
          <a 
            href="#apply" 
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20 relative z-10"
          >
            Start Your Application <ArrowRight className="w-5 h-5" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
