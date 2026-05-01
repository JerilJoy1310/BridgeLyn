import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Rocket, 
  Users, 
  Globe, 
  Cpu, 
  Brain, 
  Heart, 
  Lock, 
  Plus, 
  ChevronRight, 
  Zap,
  Target,
  FlaskConical,
  ShieldAlert
} from 'lucide-react';

const PROJECT_CATEGORIES = [
  { id: 'ai', title: 'Artificial Intelligence', icon: Brain, color: 'blue' },
  { id: 'space', title: 'SpaceTech', icon: Globe, color: 'slate' },
  { id: 'health', title: 'Healthcare', icon: Heart, color: 'rose' },
  { id: 'fin', title: 'FinTech', icon: Target, color: 'emerald' },
  { id: 'quantum', title: 'Quantum Computing', icon: Cpu, color: 'indigo' },
  { id: 'nano', title: 'Nanotech', icon: FlaskConical, color: 'amber' }
];

const SAMPLE_PROJECTS = Array.from({ length: 25 }, (_, i) => ({
  id: `proj-${i + 1}`,
  title: `Project ${String.fromCharCode(65 + (i % 26))}${i + 1}: ${['Deep Learning', 'Neural Sync', 'Orbit Control', 'Bio-Harvest', 'Crypto Lattice', 'Quantum Bridge'][i % 6]}`,
  domain: PROJECT_CATEGORIES[i % PROJECT_CATEGORIES.length].title,
  abstract: "Exploring advanced systemic architectures for large-scale distributed computation and real-time efficiency.",
  teamSize: 4,
  slots: (i % 3) + 1,
  skills: ["React", "Python", "Rust", "C++"].slice(0, (i % 3) + 2),
  icon: PROJECT_CATEGORIES[i % PROJECT_CATEGORIES.length].icon,
  color: PROJECT_CATEGORIES[i % PROJECT_CATEGORIES.length].color
}));

export default function InitiativesHub() {
  const [filter, setFilter] = useState('All');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const filteredProjects = SAMPLE_PROJECTS.filter(p => filter === 'All' || p.domain === filter);

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="relative p-12 rounded-[50px] bg-gradient-to-br from-indigo-700 via-violet-800 to-fuchsia-900 overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-fuchsia-500/20 rounded-full blur-[100px] -z-10" />
        
        <div className="relative z-10 space-y-6">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-[10px] font-black uppercase tracking-widest backdrop-blur-md">
              <Rocket className="w-4 h-4 text-fuchsia-400" /> Collaborative Frontier
            </div>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-2.5 rounded-2xl bg-white text-indigo-950 text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-2 shadow-xl"
            >
              <Plus className="w-4 h-4" /> Propose Initiative
            </button>
          </div>
          <h2 className="text-5xl font-bold text-white font-display tracking-tight">Initiatives <span className="text-fuchsia-300">& Projects</span> Hub</h2>
          <p className="text-indigo-100/70 max-w-2xl font-medium text-lg italic">"Great things are never done by one person. They're done by a team of people."</p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-4 px-4">
        <button 
          onClick={() => setFilter('All')}
          className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
            filter === 'All' ? 'bg-white text-slate-900 border-white' : 'bg-white/5 text-slate-500 border-white/10'
          } border`}
        >
          All Domains
        </button>
        {PROJECT_CATEGORIES.map(cat => (
          <button 
            key={cat.id}
            onClick={() => setFilter(cat.title)}
            className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
              filter === cat.title ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white/5 text-slate-500 border-white/10'
            } border`}
          >
            <cat.icon className="w-3.5 h-3.5" />
            {cat.title}
          </button>
        ))}
      </div>

      {/* Projects Mesh */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {filteredProjects.map((project, i) => (
          <motion.div
            key={project.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.02 }}
            className={`group p-8 rounded-[40px] bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex flex-col justify-between h-[450px] relative overflow-hidden`}
          >
            <div className={`absolute top-0 right-0 w-24 h-24 bg-${project.color}-500/10 rounded-full blur-3xl -z-10 group-hover:scale-150 transition-transform`} />
            
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className={`w-14 h-14 rounded-2xl bg-${project.color}-500/10 flex items-center justify-center text-${project.color}-400 group-hover:scale-110 transition-transform`}>
                  <project.icon className="w-7 h-7" />
                </div>
                <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[8px] font-black text-slate-500 uppercase tracking-widest">
                  {project.id}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xl font-bold text-white leading-tight group-hover:text-fuchsia-400 transition-colors uppercase tracking-tight">{project.title}</h4>
                <div className="inline-flex items-center gap-1.5 text-[9px] font-black text-slate-500 uppercase tracking-[0.15em]">
                  <Globe className="w-3 h-3" /> {project.domain}
                </div>
              </div>

              <p className="text-xs text-slate-400 line-clamp-3 font-medium leading-relaxed italic">{project.abstract}</p>

              <div className="space-y-4 pt-4 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Team Matrix</div>
                  <div className="flex -space-x-2">
                    {Array.from({ length: 3 }).map((_, j) => (
                      <div key={j} className="w-7 h-7 rounded-full bg-slate-800 border-2 border-[#020617] flex items-center justify-center">
                        <Users className="w-3 h-3 text-slate-600" />
                      </div>
                    ))}
                    <div className="w-7 h-7 rounded-full bg-indigo-600 border-2 border-[#020617] flex items-center justify-center text-[8px] font-bold text-white">
                      +{project.slots}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {project.skills.map(skill => (
                    <span key={skill} className="px-3 py-1 rounded-lg bg-white/5 text-[9px] font-black text-slate-400 uppercase tracking-widest border border-white/5">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <button className="mt-8 w-full py-4 rounded-2xl bg-white text-indigo-950 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-fuchsia-500 hover:text-white transition-all shadow-xl group/btn">
              Join Initiative <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
