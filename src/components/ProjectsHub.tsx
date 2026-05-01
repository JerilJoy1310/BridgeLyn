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
  Palette,
  Activity,
  Globe,
  ShieldCheck,
  Building2
} from 'lucide-react';

const MOCK_PROJECTS = [
  { id: '1', title: 'DeFi Autonomous Pool', domain: 'Blockchain', teamSize: 4, slots: 2, icon: Layout, color: 'blue', members: ['Alice', 'Bob'] },
  { id: '2', title: 'Neural Style Transfer API', domain: 'AI / ML', teamSize: 3, slots: 1, icon: Brain, color: 'emerald', members: ['Charlie', 'Dave'] },
  { id: '3', title: 'Sustainable E-commerce', domain: 'Full Stack', teamSize: 5, slots: 0, icon: Layers, color: 'amber', members: ['Eve', 'Frank', 'Grace', 'Heidi', 'Ivan'] },
  { id: '4', title: 'AR Navigation System', domain: 'Computer Vision', teamSize: 3, slots: 3, icon: Cpu, color: 'indigo', members: [] },
  { id: '5', title: 'HealthTrack Mobile App', domain: 'Mobile', teamSize: 4, slots: 1, icon: Activity, color: 'rose', members: ['Ken', 'Leo', 'Mia'] },
  { id: '6', title: 'Smart Grid AI', domain: 'Energy', teamSize: 6, slots: 2, icon: Cpu, color: 'cyan', members: ['Noah', 'Olivia', 'Paul', 'Quinn'] },
  { id: '7', title: 'NFT Marketplace SDK', domain: 'Blockchain', teamSize: 4, slots: 4, icon: Palette, color: 'purple', members: [] },
  { id: '8', title: 'Real-time Chat Engine', domain: 'System Design', teamSize: 3, slots: 1, icon: Globe, color: 'orange', members: ['Ruby', 'Sam'] },
  { id: '9', title: 'Fraud Detection Tool', domain: 'FinTech', teamSize: 5, slots: 2, icon: ShieldCheck, color: 'red', members: ['Tina', 'Uma', 'Victor'] },
  { id: '10', title: 'Cloud Resource Optimizer', domain: 'DevOps', teamSize: 4, slots: 0, icon: Layers, color: 'blue', members: ['Will', 'Xena', 'Yara', 'Zane'] },
  { id: '11', title: 'AgriTech Sensor Network', domain: 'IoT', teamSize: 8, slots: 5, icon: Cpu, color: 'emerald', members: ['Liam', 'Emma', 'Oliver'] },
  { id: '12', title: 'Privacy-First Browser', domain: 'Cybersecurity', teamSize: 5, slots: 2, icon: ShieldCheck, color: 'indigo', members: ['Sophia', 'Jacob', 'Ava'] },
  { id: '13', title: 'AI Video Editor', domain: 'Multimedia', teamSize: 4, slots: 1, icon: Brain, color: 'pink', members: ['Mia', 'Lucas', 'Charlotte'] },
  { id: '14', title: 'Decentralized Identity', domain: 'Web3', teamSize: 6, slots: 3, icon: Users, color: 'violet', members: ['Benjamin', 'Amelia', 'Evelyn'] },
  { id: '15', title: 'Space Data Visualizer', domain: 'Data Science', teamSize: 3, slots: 1, icon: Globe, color: 'sky', members: ['Harper', 'Elijah'] },
  { id: '16', title: 'Quantum Encryption Dev', domain: 'Security', teamSize: 2, slots: 0, icon: Cpu, color: 'slate', members: ['Mason', 'Isabella'] },
  { id: '17', title: 'Zero-Waste Logistics', domain: 'Supply Chain', teamSize: 5, slots: 3, icon: Layers, color: 'lime', members: ['Jack', 'Lily'] },
  { id: '18', title: 'Biotech Genome Mapper', domain: 'BioInfo', teamSize: 7, slots: 4, icon: Brain, color: 'teal', members: ['Chloe', 'James', 'Aria'] },
  { id: '19', title: 'EdTech Game Engine', domain: 'Gaming', teamSize: 4, slots: 2, icon: Cpu, color: 'yellow', members: ['Ella', 'Daniel'] },
  { id: '20', title: 'Autonomous Drone Fleet', domain: 'Robotics', teamSize: 5, slots: 5, icon: Cpu, color: 'red', members: [] },
  { id: '21', title: 'Carbon Credit Ledger', domain: 'Blockchain', teamSize: 4, slots: 1, icon: Palette, color: 'green', members: ['Grace', 'Henry', 'Isaac'] },
  { id: '22', title: 'NLP Legal Reviewer', domain: 'AI / NLP', teamSize: 3, slots: 2, icon: Brain, color: 'blue', members: ['Luna'] },
  { id: '23', title: 'Mesh Network OS', domain: 'Networking', teamSize: 6, slots: 0, icon: Globe, color: 'orange', members: ['Nora', 'Owen', 'Pila', 'Quay', 'Riley', 'Sia'] },
  { id: '24', title: 'Vector Database Engine', domain: 'Infrastructure', teamSize: 4, slots: 3, icon: Cpu, color: 'indigo', members: ['Tomas'] },
  { id: '25', title: 'Gesture Control UI', domain: 'HCI', teamSize: 3, slots: 2, icon: Palette, color: 'pink', members: ['Uziel'] },
  { id: '26', title: 'Smart City OS', domain: 'Urban Planning', teamSize: 10, slots: 8, icon: Building2, color: 'blue', members: ['Veda', 'Wren'] }
];

export default function ProjectsHub() {
  const [searchTerm, setSearchTerm] = useState('');
  const [joinedProjects, setJoinedProjects] = useState<Set<string>>(new Set());

  const filteredProjects = MOCK_PROJECTS.filter(p => 
    p.domain.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleJoin = (projectId: string) => {
    setJoinedProjects(prev => new Set(prev).add(projectId));
  };

  return (
    <div className="space-y-12 pb-20">
      <div className="flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-4 text-center md:text-left">
          <h2 className="text-4xl md:text-5xl font-bold text-white font-display tracking-tight">Collaborative <span className="text-blue-500">Hub</span></h2>
          <p className="text-slate-400 max-w-md">Find elite teams or start your own architectural challenge. Join active projects to boost your XP.</p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search projects or domains..."
              className="w-full pl-12 pr-6 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-white text-sm outline-none focus:ring-2 focus:ring-blue-600 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="p-4 rounded-2xl bg-blue-600 text-white hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 group">
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredProjects.map((project) => (
          <motion.div 
            key={project.id}
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -10 }}
            className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl group hover:bg-white/10 transition-all border-b-4 flex flex-col h-full"
            style={{ borderBottomColor: `var(--${project.color}-500)` }}
          >
            <div className="space-y-6 flex-grow">
              <div className={`w-16 h-16 rounded-3xl bg-${project.color}-500/10 flex items-center justify-center text-${project.color}-400 group-hover:scale-110 transition-transform shadow-inner`}>
                <project.icon className="w-8 h-8" />
              </div>

              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">{project.domain}</div>
                <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors leading-tight min-h-[3rem]">
                  {project.title}
                </h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-500" />
                    <span className="text-xs font-bold text-white">{project.teamSize} Member Team</span>
                  </div>
                  {project.slots > 0 ? (
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black uppercase text-emerald-400">{project.slots} Slots Left</span>
                    </div>
                  ) : (
                    <span className="text-[10px] font-black uppercase text-red-500">Full Capacity</span>
                  )}
                </div>
                
                <div className="flex -space-x-2 overflow-hidden">
                  {project.members.map((m, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-slate-400 font-bold">
                      {m.charAt(0)}
                    </div>
                  ))}
                  {joinedProjects.has(project.id) && (
                    <div className="w-6 h-6 rounded-full bg-blue-500 border border-slate-700 flex items-center justify-center text-[10px] text-white font-bold animate-bounce">
                      Me
                    </div>
                  )}
                </div>
              </div>

              <button 
                onClick={() => handleJoin(project.id)}
                disabled={project.slots === 0 || joinedProjects.has(project.id)}
                className={`w-full py-4 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all mt-auto ${
                  joinedProjects.has(project.id)
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                    : 'bg-white/5 border border-white/10 text-white hover:bg-white/10 group-hover:border-blue-500/50 disabled:opacity-50'
                }`}
              >
                {joinedProjects.has(project.id) ? (
                  <>Joined Request Sent <ChevronRight className="w-4 h-4" /></>
                ) : project.slots === 0 ? (
                  <>Team is Full</>
                ) : (
                  <>Join Team <ChevronRight className="w-4 h-4" /></>
                )}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="p-12 rounded-[50px] bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 relative overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-blue-600/5 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
          <div className="space-y-4">
            <h3 className="text-3xl font-bold text-white font-display">Don't see your challenge?</h3>
            <p className="text-slate-400 max-w-md">Start a new project and recruit elite members from our verified talent pool. Each member brings unique XP and skills tracking.</p>
          </div>
          <button className="px-10 py-5 rounded-3xl bg-white text-slate-950 font-bold hover:scale-105 transition-all shadow-2xl flex items-center gap-3">
            Propose Project <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
