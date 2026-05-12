import React, { useState, useEffect } from 'react';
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
  ShieldAlert,
  Loader2,
  X,
  Send,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, getDocs, addDoc, serverTimestamp, onSnapshot, orderBy, where } from 'firebase/firestore';
import { Notification, NotificationType } from './Notification';

const PROJECT_CATEGORIES = [
  { id: 'ai', title: 'Artificial Intelligence', icon: Brain, color: 'blue' },
  { id: 'space', title: 'SpaceTech', icon: Globe, color: 'slate' },
  { id: 'health', title: 'Healthcare', icon: Heart, color: 'rose' },
  { id: 'fin', title: 'FinTech', icon: Target, color: 'emerald' },
  { id: 'quantum', title: 'Quantum Computing', icon: Cpu, color: 'indigo' },
  { id: 'nano', title: 'Nanotech', icon: FlaskConical, color: 'amber' }
];

interface ProjectRole {
  id: string;
  title: string;
  skills: string[];
  description: string;
}

interface Initiative {
  id: string;
  title: string;
  domain: string;
  abstract: string;
  creatorId: string;
  creatorEmail: string;
  openRoles: ProjectRole[];
  totalSlots: number;
  filledSlots: number;
  status: string;
  color: string;
  createdAt: any;
}

export default function InitiativesHub() {
  const [filter, setFilter] = useState('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Initiative | null>(null);
  const [applyingRoleId, setApplyingRoleId] = useState<string | null>(null);
  const [applicationMessage, setApplicationMessage] = useState('');
  const [activeView, setActiveView] = useState<'frontier' | 'management'>('frontier');
  const [incomingApplications, setIncomingApplications] = useState<any[]>([]);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  const [newProject, setNewProject] = useState({
    title: '',
    domain: PROJECT_CATEGORIES[0].title,
    abstract: '',
    totalSlots: 4,
    openRoles: [] as ProjectRole[]
  });

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(collection(db, 'collaborative_projects'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        color: PROJECT_CATEGORIES.find(c => c.title === doc.data().domain)?.color || 'blue'
      })) as Initiative[];
      setInitiatives(projs);
      setLoading(false);
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("InitiativesHub: Quota exceeded for projects.");
      } else {
        handleFirestoreError(err, OperationType.GET, 'collaborative_projects');
      }
      setLoading(false);
    });

    const qApps = query(collection(db, 'project_applications'), where('creatorId', '==', auth.currentUser.uid));
    const unsubApps = onSnapshot(qApps, (snap) => {
      setIncomingApplications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("InitiativesHub: Quota exceeded for applications.");
      } else {
        handleFirestoreError(err, OperationType.GET, 'project_applications');
      }
    });

    return () => {
      unsubscribe();
      unsubApps();
    };
  }, []);

  const handleUpdateAppStatus = async (appId: string, status: 'approved' | 'rejected') => {
    const { doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
    try {
      await updateDoc(doc(db, 'project_applications', appId), {
        status,
        updatedAt: serverTimestamp()
      });
      setNotification({ message: 'Request submitted successfully', type: 'success' });
    } catch (err) {
      setNotification({ message: 'Request in queue', type: 'error' });
      handleFirestoreError(err, OperationType.UPDATE, `project_applications/${appId}`);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'collaborative_projects'), {
        ...newProject,
        creatorId: auth.currentUser.uid,
        creatorEmail: auth.currentUser.email,
        filledSlots: 0,
        status: 'open',
        createdAt: serverTimestamp()
      });
      setNotification({ message: 'Request submitted successfully', type: 'success' });
      setShowCreateModal(false);
      setNewProject({
        title: '',
        domain: PROJECT_CATEGORIES[0].title,
        abstract: '',
        totalSlots: 4,
        openRoles: []
      });
    } catch (err) {
      setNotification({ message: 'Request in queue', type: 'error' });
      handleFirestoreError(err, OperationType.WRITE, 'collaborative_projects');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApply = async (role: ProjectRole) => {
    if (!auth.currentUser || !selectedProject) return;
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'project_applications'), {
        projectId: selectedProject.id,
        projectTitle: selectedProject.title,
        creatorId: selectedProject.creatorId,
        applicantId: auth.currentUser.uid,
        applicantEmail: auth.currentUser.email,
        roleId: role.id,
        roleTitle: role.title,
        message: applicationMessage,
        status: 'pending',
        appliedAt: serverTimestamp()
      });
      
      setNotification({ message: 'Request submitted successfully', type: 'success' });
      setApplyingRoleId(null);
      setApplicationMessage('');
    } catch (err) {
      setNotification({ message: 'Request in queue', type: 'error' });
      handleFirestoreError(err, OperationType.WRITE, 'project_applications');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredProjects = initiatives.filter(p => filter === 'All' || p.domain === filter);

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-12 h-12 animate-spin text-indigo-500" />
        <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Syncing Initiative Matrix...</p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-[#020617]/90 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-slate-900 border border-white/10 rounded-[32px] md:rounded-[48px] w-full max-w-2xl max-h-[95vh] overflow-hidden flex flex-col shadow-2xl shadow-indigo-500/10"
            >
              <div className="p-6 md:p-10 border-b border-white/5 flex justify-between items-center bg-white/5">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-indigo-600/20 flex items-center justify-center">
                    <Rocket className="w-5 h-5 md:w-7 md:h-7 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-lg md:text-2xl font-bold text-white tracking-tight">Propose Initiative</h3>
                    <p className="text-[8px] md:text-xs text-slate-400 font-medium uppercase tracking-[0.2em] line-clamp-1">Scale your vision</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 md:p-3 hover:bg-white/10 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5 md:w-6 md:h-6 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleCreateProject} className="p-6 md:p-10 overflow-y-auto custom-scrollbar flex-1 space-y-6 md:space-y-8">
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Initiative Title</label>
                      <input 
                        type="text" required
                        value={newProject.title}
                        onChange={(e) => setNewProject(p => ({ ...p, title: e.target.value }))}
                        className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
                        placeholder="e.g. AI-Powered Education Bot"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Project Domain</label>
                      <select 
                        value={newProject.domain}
                        onChange={(e) => setNewProject(p => ({ ...p, domain: e.target.value }))}
                        className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium appearance-none"
                      >
                        {PROJECT_CATEGORIES.map(cat => (
                          <option key={cat.id} value={cat.title} className="bg-slate-900">{cat.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Project Abstract</label>
                    <textarea 
                      required
                      value={newProject.abstract}
                      onChange={(e) => setNewProject(p => ({ ...p, abstract: e.target.value }))}
                      rows={4}
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-3xl text-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium resize-none italic"
                      placeholder="Describe the mission and execution strategy..."
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Open Roles (Collaboration Map)</label>
                      <button 
                        type="button"
                        onClick={() => setNewProject(p => ({ 
                          ...p, 
                          openRoles: [...p.openRoles, { id: Math.random().toString(36).substr(2, 9), title: '', skills: [], description: '' }] 
                        }))}
                        className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest hover:text-indigo-300 flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Define New Role
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      {newProject.openRoles.map((role, idx) => (
                        <div key={role.id} className="p-6 rounded-3xl bg-white/5 border border-white/5 space-y-4">
                          <div className="flex gap-4">
                            <input 
                              type="text" required
                              placeholder="Role Title (e.g. Lead Dev)"
                              value={role.title}
                              onChange={(e) => {
                                const roles = [...newProject.openRoles];
                                roles[idx].title = e.target.value;
                                setNewProject(p => ({ ...p, openRoles: roles }));
                              }}
                              className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white text-xs font-bold"
                            />
                            <button 
                              type="button"
                              onClick={() => {
                                const roles = [...newProject.openRoles];
                                roles.splice(idx, 1);
                                setNewProject(p => ({ ...p, openRoles: roles }));
                              }}
                              className="p-2 text-slate-600 hover:text-rose-500 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <input 
                              type="text" required
                              placeholder="Required Skills (Comma separated)"
                              value={(role.skills || []).join(', ')}
                              onChange={(e) => {
                                const roles = [...newProject.openRoles];
                                roles[idx].skills = e.target.value.split(',').map(s => s.trim());
                                setNewProject(p => ({ ...p, openRoles: roles }));
                              }}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white text-xs"
                            />
                            <textarea 
                              placeholder="Role responsibilities..."
                              value={role.description}
                              onChange={(e) => {
                                const roles = [...newProject.openRoles];
                                roles[idx].description = e.target.value;
                                setNewProject(p => ({ ...p, openRoles: roles }));
                              }}
                              className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white text-xs resize-none h-10"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-5 rounded-[2rem] bg-white text-indigo-950 font-black uppercase tracking-[0.3em] text-[10px] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl flex items-center justify-center gap-4 group"
                >
                  <div className="absolute inset-0 bg-indigo-600 translate-y-full group-hover:translate-y-0 transition-transform duration-500 -z-10 rounded-[2rem]" />
                  {isSubmitting ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <>
                      <Zap className="w-5 h-5 group-hover:text-white transition-colors" />
                      <span className="group-hover:text-white transition-colors">Launch Initiative</span>
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Role Application Modal */}
      <AnimatePresence>
        {selectedProject && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-[#020617]/95 backdrop-blur-xl">
             <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.9 }}
               className="bg-slate-900 border border-white/10 rounded-[32px] md:rounded-[48px] w-full max-w-3xl max-h-[95vh] overflow-hidden flex flex-col"
             >
                <div className="p-6 md:p-10 border-b border-white/5 flex justify-between items-start bg-white/5">
                  <div className="space-y-2 md:space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[8px] font-black uppercase tracking-widest">
                      Project Exploration
                    </div>
                    <h3 className="text-xl md:text-3xl font-bold text-white tracking-tight">{selectedProject.title}</h3>
                    <p className="text-slate-400 text-[10px] md:text-sm max-w-xl italic font-medium leading-relaxed">"{selectedProject.abstract}"</p>
                  </div>
                  <button onClick={() => setSelectedProject(null)} className="p-2 md:p-3 hover:bg-white/10 rounded-xl transition-colors">
                    <X className="w-5 h-5 md:w-6 md:h-6 text-slate-500" />
                  </button>
                </div>

                <div className="p-6 md:p-10 overflow-y-auto custom-scrollbar flex-1 space-y-8 md:space-y-10">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest px-2">Available Collaboration Slots</h4>
                    <div className="grid grid-cols-1 gap-4">
                      {selectedProject.openRoles.map((role) => (
                        <div key={role.id} className="p-6 md:p-8 rounded-[24px] md:rounded-[32px] bg-white/5 border border-white/10 space-y-6 group/role hover:bg-white/10 transition-all">
                           <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                             <div className="space-y-3">
                               <h5 className="text-lg md:text-xl font-bold text-white group-hover:text-indigo-400 transition-colors uppercase tracking-tight">{role.title}</h5>
                               {role.description && (
                                 <p className="text-slate-400 text-[10px] italic leading-relaxed">"{role.description}"</p>
                               )}
                               <div className="flex flex-wrap gap-2">
                                 {role.skills.map(s => (
                                   <span key={s} className="px-3 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 text-[8px] font-bold uppercase tracking-wider">{s}</span>
                                 ))}
                               </div>
                             </div>
                             <button 
                               onClick={() => setApplyingRoleId(role.id === applyingRoleId ? null : role.id)}
                               className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-xl"
                             >
                               {applyingRoleId === role.id ? 'Cancel' : 'Select Role'}
                             </button>
                           </div>

                           <AnimatePresence>
                             {applyingRoleId === role.id && (
                               <motion.div 
                                 initial={{ height: 0, opacity: 0 }}
                                 animate={{ height: 'auto', opacity: 1 }}
                                 exit={{ height: 0, opacity: 0 }}
                                 className="overflow-hidden pt-4 border-t border-white/5 space-y-4"
                               >
                                 <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Why should you be part of this build?</label>
                                 <textarea 
                                   value={applicationMessage}
                                   onChange={(e) => setApplicationMessage(e.target.value)}
                                   className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl text-white outline-none focus:ring-1 focus:ring-indigo-500 text-sm font-medium resize-none min-h-[120px]"
                                   placeholder="Detail your contribution potential..."
                                 />
                                 <button 
                                   onClick={() => handleApply(role)}
                                   disabled={isSubmitting || !applicationMessage.trim()}
                                   className="w-full py-4 rounded-xl bg-white text-indigo-950 font-black uppercase tracking-widest text-[10px] hover:bg-indigo-400 hover:text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                                 >
                                   {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                   Transmit Application
                                 </button>
                               </motion.div>
                             )}
                           </AnimatePresence>
                        </div>
                      ))}
                    </div>
                    {selectedProject.openRoles.length === 0 && (
                      <div className="py-20 text-center bg-white/5 rounded-[40px] border border-dashed border-white/10 text-slate-500 font-bold italic">
                        All strategic slots have been saturated for this initiative.
                      </div>
                    )}
                  </div>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="relative p-6 md:p-12 rounded-[32px] md:rounded-[50px] bg-gradient-to-br from-indigo-700 via-violet-800 to-fuchsia-900 overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="absolute top-0 right-0 w-64 md:w-96 h-64 md:h-96 bg-fuchsia-500/20 rounded-full blur-[100px] -z-10" />
        
        <div className="relative z-10 space-y-4 md:space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex bg-white/10 p-1 rounded-2xl border border-white/20 backdrop-blur-md w-full sm:w-auto overflow-x-auto no-scrollbar">
               <div className="flex min-w-max">
                 <button 
                   onClick={() => setActiveView('frontier')}
                   className={`px-4 md:px-6 py-2 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'frontier' ? 'bg-white text-indigo-950 shadow-lg' : 'text-indigo-100 hover:text-white'}`}
                 >
                   Frontier
                 </button>
                 <button 
                   onClick={() => setActiveView('management')}
                   className={`px-4 md:px-6 py-2 rounded-xl text-[9px] md:text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'management' ? 'bg-white text-indigo-950 shadow-lg' : 'text-indigo-100 hover:text-white'}`}
                 >
                   My Console ({incomingApplications.filter(a => a.status === 'pending').length})
                 </button>
               </div>
            </div>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-white text-indigo-950 text-[9px] md:text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all flex items-center justify-center gap-2 shadow-xl"
            >
              <Plus className="w-4 h-4 flex-shrink-0" /> Propose Initiative
            </button>
          </div>
          <h2 className="text-3xl md:text-5xl font-bold text-white font-display tracking-tight">
            {activeView === 'frontier' ? <>Initiatives <span className="text-fuchsia-300">& Projects</span> Hub</> : 'Initiative Command Center'}
          </h2>
          <p className="text-indigo-100/70 max-w-2xl font-medium text-sm md:text-lg italic line-clamp-2 sm:line-clamp-none">
            {activeView === 'frontier' 
              ? '"Connecting high-potential talent for the next generation of massive builds."'
              : '"Orchestrate your team and evaluate incoming talent for your strategic initiatives."'
            }
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeView === 'frontier' ? (
          <motion.div 
            key="frontier"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-12"
          >
            {/* Category Filter */}
            <div className="w-full px-4 overflow-hidden relative group">
              <div className="flex gap-3 md:gap-4 overflow-x-auto no-scrollbar scroll-smooth p-1 -mx-4 px-4">
                <div className="flex gap-3 md:gap-4 min-w-max pb-2">
                  <button 
                    onClick={() => setFilter('All')}
                    className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                      filter === 'All' ? 'bg-white text-slate-900 border-white' : 'bg-white/5 text-slate-500 border-white/10'
                    } border whitespace-nowrap active:scale-95`}
                  >
                    All Domains
                  </button>
                  {PROJECT_CATEGORIES.map(cat => (
                    <button 
                      key={cat.id}
                      onClick={() => setFilter(cat.title)}
                      className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
                        filter === cat.title ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white/5 text-slate-500 border-white/10'
                      } border whitespace-nowrap active:scale-95`}
                    >
                      <cat.icon className="w-4 h-4" />
                      {cat.title}
                    </button>
                  ))}
                </div>
              </div>
              <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[#020617] to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#020617] to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>

            {/* Projects Mesh */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8 px-4 md:px-0">
              {filteredProjects.map((project, i) => {
                const Icon = PROJECT_CATEGORIES.find(c => c.title === project.domain)?.icon || Brain;
                return (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className={`group p-8 rounded-[40px] bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex flex-col justify-between h-[450px] relative overflow-hidden`}
                  >
                    <div className={`absolute top-0 right-0 w-24 h-24 bg-${project.color}-500/10 rounded-full blur-3xl -z-10 group-hover:scale-150 transition-transform`} />
                    
                    <div className="flex-1 space-y-6">
                      <div className="flex items-center justify-between">
                        <div className={`w-14 h-14 rounded-2xl bg-${project.color}-500/10 flex items-center justify-center text-${project.color}-400 group-hover:scale-110 transition-transform`}>
                          <Icon className="w-7 h-7" />
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[8px] font-black text-slate-500 uppercase tracking-widest">
                            {project.status.toUpperCase()}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-xl font-bold text-white leading-tight group-hover:text-fuchsia-400 transition-colors uppercase tracking-tight line-clamp-2">{project.title}</h4>
                        <div className="inline-flex items-center gap-1.5 text-[9px] font-black text-slate-500 uppercase tracking-[0.15em]">
                          <Globe className="w-3 h-3" /> {project.domain}
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 line-clamp-3 font-medium leading-relaxed italic">"{project.abstract}"</p>

                      <div className="space-y-4 pt-4 border-t border-white/5">
                        <div className="flex items-center justify-between">
                          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><Users className="w-3 h-3" /> Talent Slots</div>
                          <div className="flex -space-x-2">
                            {Array.from({ length: 3 }).map((_, j) => (
                              <div key={j} className="w-7 h-7 rounded-full bg-slate-800 border-2 border-[#020617] flex items-center justify-center">
                                <Users className="w-3 h-3 text-slate-600" />
                              </div>
                            ))}
                            <div className="w-7 h-7 rounded-full bg-indigo-600 border-2 border-[#020617] flex items-center justify-center text-[8px] font-bold text-white">
                              {project.openRoles.length}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {project.openRoles.slice(0, 3).map((role, idx) => (
                            <span key={idx} className="px-3 py-1 rounded-lg bg-white/5 text-[9px] font-black text-slate-400 uppercase tracking-widest border border-white/5">
                              {role.title}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={() => setSelectedProject(project)}
                      className="mt-8 w-full py-4 rounded-2xl bg-white text-indigo-950 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-fuchsia-500 hover:text-white transition-all shadow-xl group/btn"
                    >
                      Inspect Initiative <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="management"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-12"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
               <div className="lg:col-span-1 space-y-8">
                  <div className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl">
                     <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                        <Rocket className="w-6 h-6 text-indigo-400" /> My Initiatives
                     </h3>
                     {initiatives.filter(p => p.creatorId === auth.currentUser?.uid).length === 0 ? (
                       <p className="text-slate-500 text-sm italic">You haven't proposed any initiatives yet.</p>
                     ) : (
                       <div className="space-y-4">
                         {initiatives.filter(p => p.creatorId === auth.currentUser?.uid).map(p => (
                           <div key={p.id} className="p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-indigo-500/5 transition-all">
                              <h4 className="font-bold text-white text-sm">{p.title}</h4>
                              <p className="text-[10px] text-slate-500 uppercase font-black">{p.domain} • {p.status}</p>
                           </div>
                         ))}
                       </div>
                     )}
                  </div>
               </div>

               <div className="lg:col-span-2 space-y-8">
                  <div className="flex items-center justify-between px-4">
                    <h3 className="text-xl font-bold text-white flex items-center gap-3">
                      <Users className="w-6 h-6 text-fuchsia-400" /> Incoming Talent
                    </h3>
                  </div>

                  <div className="space-y-4">
                    {incomingApplications.length === 0 ? (
                      <div className="p-20 text-center bg-white/5 rounded-[40px] border border-dashed border-white/10">
                         <p className="text-slate-500 font-medium italic">No applications pending review.</p>
                      </div>
                    ) : (
                      incomingApplications.map(app => (
                        <div key={app.id} className="p-8 rounded-[40px] bg-white/5 border border-white/10 flex flex-col md:flex-row gap-8 items-center group">
                           <div className="flex items-center gap-6 flex-1">
                              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20 shadow-xl">
                                <FileText className="w-8 h-8" />
                              </div>
                              <div>
                                <div className="flex items-center gap-3">
                                  <span className="text-[8px] font-black text-indigo-500 uppercase tracking-widest">{app.roleTitle}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest border ${
                                    app.status === 'pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                                    app.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                    'bg-red-500/10 text-red-500 border-red-500/20'
                                  }`}>
                                    {app.status}
                                  </span>
                                </div>
                                <h4 className="text-xl font-bold text-white mt-1">{app.applicantEmail}</h4>
                                <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-[0.2em] mt-1 italic">"{app.projectTitle}"</p>
                              </div>
                           </div>

                           <div className="w-full md:w-1/3 p-6 rounded-3xl bg-black/40 border border-white/5">
                              <p className="text-xs text-slate-400 italic font-medium">"{app.message || 'No memo provided.'}"</p>
                           </div>

                           <div className="flex gap-3">
                             {app.status === 'pending' && (
                               <>
                                 <button 
                                   onClick={() => handleUpdateAppStatus(app.id, 'rejected')}
                                   className="p-4 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:text-red-500 transition-colors"
                                 >
                                   <X className="w-5 h-5" />
                                 </button>
                                 <button 
                                   onClick={() => handleUpdateAppStatus(app.id, 'approved')}
                                   className="px-8 py-3 rounded-2xl bg-white text-indigo-950 font-black uppercase text-[10px] tracking-widest hover:bg-emerald-500 hover:text-white transition-all shadow-xl"
                                 >
                                   Approve
                                 </button>
                               </>
                             )}
                             {app.status !== 'pending' && (
                               <div className="flex items-center gap-2 text-slate-500 text-[10px] font-black uppercase tracking-widest px-6">
                                 Action Recorded
                               </div>
                             )}
                           </div>
                        </div>
                      ))
                    )}
                  </div>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

