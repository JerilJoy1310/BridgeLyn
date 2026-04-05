import React from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  AlertCircle, 
  Activity, 
  UserCheck, 
  HeartHandshake,
  ArrowRight,
  Scale
} from 'lucide-react';

export default function PlatformDisclaimer() {
  return (
    <section id="disclaimer" className="py-16 bg-[#020617] relative overflow-hidden">
      {/* Background Accents */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-600/5 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-600/5 rounded-full blur-[120px] -z-10" />

      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-widest mb-6"
          >
            <Scale className="w-4 h-4" /> Platform Disclaimer
          </motion.div>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-bold text-white mb-6 font-display tracking-tight"
          >
            The Bridgelyn <span className="text-blue-500">Commitment</span>
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 text-lg max-w-3xl mx-auto leading-relaxed"
          >
            Bridgelyn is a curated access network designed to showcase talent, enable meaningful connections, and foster professional growth.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {/* What We Do */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="p-8 rounded-[32px] bg-white/5 border border-white/5 hover:border-blue-500/30 transition-all group"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-4">What We Do</h3>
            <ul className="space-y-3">
              {[
                "Showcase real-world projects and skills",
                "Curated access to industry professionals",
                "Opportunities for mentorship and learning",
                "A trusted, structured ecosystem"
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-slate-400 text-sm">
                  <div className="mt-1 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* What We Do NOT Guarantee */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="p-8 rounded-[32px] bg-white/5 border border-white/5 hover:border-amber-500/30 transition-all group"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <AlertCircle className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-4">What We Do NOT Guarantee</h3>
            <ul className="space-y-3">
              {[
                "Job placements or employment offers",
                "Internships or hiring outcomes",
                "Direct responses from mentors",
                "Career advancement solely through access"
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-slate-400 text-sm">
                  <div className="mt-1 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Responsibility */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="p-8 rounded-[32px] bg-white/5 border border-white/5 hover:border-emerald-500/30 transition-all group"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <UserCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-4">Responsibility</h3>
            <ul className="space-y-3">
              {[
                "Accuracy of provided information",
                "Conduct and communication on platform",
                "Utilization of provided opportunities"
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-slate-400 text-sm">
                  <div className="mt-1 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* Philosophy Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="p-12 rounded-[48px] bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl" />
            <div className="relative z-10">
              <Activity className="w-12 h-12 mb-8 text-blue-200" />
              <h3 className="text-3xl font-bold mb-6 font-display">Our Philosophy</h3>
              <div className="space-y-4 mb-8">
                {["Effort.", "Merit.", "Consistency."].map((word, i) => (
                  <div key={i} className="text-4xl font-black tracking-tighter opacity-90">{word}</div>
                ))}
              </div>
              <p className="text-xl font-medium text-blue-100 leading-relaxed">
                We enable access — but outcomes depend on the individual.
              </p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-8"
          >
            <div className="flex items-start gap-6 p-6 rounded-3xl bg-white/5 border border-white/5">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center shrink-0">
                <HeartHandshake className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-white mb-2">Our Commitment</h4>
                <p className="text-slate-400 text-sm leading-relaxed">
                  We are committed to maintaining a high-quality, curated network, ensuring respectful interactions, and protecting user privacy.
                </p>
              </div>
            </div>

            <div className="p-8 rounded-3xl bg-blue-500/5 border border-blue-500/10 border-dashed">
              <p className="text-xl font-bold text-white italic leading-relaxed">
                "🚀 Bridgelyn is not a shortcut to success. It is a bridge — how you cross it is up to you."
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
