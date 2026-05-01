import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Code2, 
  Search, 
  Plus, 
  Layout, 
  ChevronRight, 
  ArrowRight,
  Layers,
  Cpu,
  Brain,
  Palette
} from 'lucide-react';

const MOCK_PROJECTS = [
  {
    id: '1',
    title: 'DeFi Autonomous Pool',
    domain: 'Blockchain',
    teamSize: 4,
    slots: 2,
    icon: Layout,
    color: 'blue'
  },
  {
    id: '2',
    title: 'Neural Style Transfer API',
    domain: 'AI / ML',
    teamSize: 3,
    slots: 1,
    icon: Brain,
    color: 'emerald'
  },
  {
    id: '3',
    title: 'Sustainable E-commerce',
    domain: 'Full Stack',
    teamSize: 5,
    slots: 0,
    icon: Layers,
    color: 'amber'
  },
  {
    id: '4',
    title: 'AR Navigation System',
    domain: 'Computer Vision',
    teamSize: 3,
    slots: 3,
    icon: Cpu,
    color: 'indigo'
  }
];

export default function ProjectsHub() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-4 text-center md:text-left">
          <h2 className="text-4xl md:text-5xl font-bold text-white font-display tracking-tight">Collaborative <span className="text-blue-500">Hub</span></h2>
          <p className="text-slate-400 max-w-md">Find elite teams or start your own architectural challenge.</p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="Filter by domain..."
              className="w-full pl-12 pr-6 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-white text-sm outline-none focus:ring-2 focus:ring-blue-600"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="p-4 rounded-2xl bg-blue-600 text-white hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20">
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {MOCK_PROJECTS.map((project) => (
          <motion.div 
            key={project.id}
            whileHover={{ y: -10 }}
            className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl group hover:bg-white/10 transition-all border-b-4"
            style={{ borderBottomColor: `var(--${project.color}-500)` }}
          >
            <div className="space-y-6">
              <div className={`w-16 h-16 rounded-3xl bg-${project.color}-500/10 flex items-center justify-center text-${project.color}-400 group-hover:scale-110 transition-transform`}>
                <project.icon className="w-8 h-8" />
              </div>

              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">{project.domain}</div>
                <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors leading-tight">
                  {project.title}
                </h3>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-bold text-white">{project.teamSize}</span>
                </div>
                {project.slots > 0 ? (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-black uppercase text-emerald-400">{project.slots} Slots Open</span>
                  </div>
                ) : (
                  <span className="text-[10px] font-black uppercase text-red-400">Team Full</span>
                )}
              </div>

              <button 
                disabled={project.slots === 0}
                className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white text-xs font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2 group-hover:border-blue-500/50 disabled:opacity-50"
              >
                Join Team <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="p-12 rounded-[50px] bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4">
            <h3 className="text-3xl font-bold text-white font-display">Don't see your challenge?</h3>
            <p className="text-slate-400 max-w-md">Start a new project and recruit elite members from our verified talent pool.</p>
          </div>
          <button className="px-10 py-5 rounded-3xl bg-white text-slate-950 font-bold hover:scale-105 transition-all shadow-2xl flex items-center gap-3">
            Propose Project <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
