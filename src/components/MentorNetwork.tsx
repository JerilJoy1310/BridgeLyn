import React from 'react';
import { motion } from 'motion/react';
import { MENTOR_CATEGORIES, PERSONAS } from '../constants';
import * as LucideIcons from 'lucide-react';
import { Phone, Video, Users, MapPin } from 'lucide-react';

const MentorNetwork: React.FC = () => {
  return (
    <section id="mentors" className="py-24 bg-slate-950/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            The Mentor Network
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Connect with industry experts across diverse sectors through our structured 3-stage connection model.
          </p>
        </div>

        {/* Connection Stages */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-24">
          {[
            { id: 'inperson', title: 'In-Person Meet', icon: MapPin, desc: 'Meet mentors in your city for face-to-face guidance.' },
            { id: 'virtual', title: 'Virtual Meeting', icon: Video, desc: 'Connect globally via high-quality video sessions.' },
            { id: 'phone', title: 'Phone Connect', icon: Phone, desc: 'Quick 15-min calls for urgent career advice.' },
          ].map((stage, index) => (
            <motion.div
              key={stage.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              viewport={{ once: true }}
              className="p-8 rounded-3xl bg-slate-900/50 border border-slate-800 text-center group hover:bg-blue-600/10 transition-all"
            >
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                <stage.icon className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{stage.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                {stage.desc}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Mentor Branching */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
              <Users className="w-6 h-6 text-blue-400" />
              Mentor Personas
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {PERSONAS.map((persona, index) => {
                const Icon = (LucideIcons as any)[persona.icon] || LucideIcons.User;
                return (
                  <motion.div
                    key={persona.id}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    viewport={{ once: true }}
                    className="p-4 rounded-xl bg-slate-900/30 border border-slate-800 hover:border-blue-500/30 transition-all flex items-center gap-4 group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                      <Icon className="w-5 h-5 text-slate-400 group-hover:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{persona.title}</p>
                      <p className="text-slate-500 text-xs">{persona.description}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
              <LucideIcons.Building2 className="w-6 h-6 text-blue-400" />
              Industry Branching
            </h3>
            <div className="space-y-4">
              {MENTOR_CATEGORIES.map((cat, index) => {
                const Icon = (LucideIcons as any)[cat.icon] || LucideIcons.Briefcase;
                return (
                  <motion.div
                    key={cat.id}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    viewport={{ once: true }}
                    className="p-6 rounded-2xl bg-slate-900/30 border border-slate-800 hover:border-blue-500/30 transition-all group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                          <Icon className="w-6 h-6 text-slate-400 group-hover:text-blue-400" />
                        </div>
                        <h4 className="text-lg font-bold text-white">{cat.title}</h4>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                        {cat.companies.length} Companies
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {cat.companies.map(company => (
                        <span key={company} className="px-3 py-1 rounded-lg bg-slate-800/50 text-slate-500 text-xs border border-slate-700/50">
                          {company}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MentorNetwork;
