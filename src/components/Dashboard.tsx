import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  CheckCircle2, 
  Clock, 
  Search, 
  ArrowLeft,
  ExternalLink,
  MoreVertical,
  Loader2,
  X,
  Trash2,
  LayoutDashboard,
  User as UserIcon
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, orderBy, limit, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useCollection } from 'react-firebase-hooks/firestore';
import ProfileForm from './ProfileForm';

export default function Dashboard({ onBack, userRole, onViewShowcase, user }: { 
  onBack: () => void, 
  userRole: string | null,
  onViewShowcase: (uid: string) => void,
  user: any
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'applications' | 'profile'>(userRole === 'admin' || userRole === 'super_admin' || userRole === 'editor' ? 'applications' : 'profile');

  const [applicationsValue, loading, error] = useCollection(
    query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(50))
  );

  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);

  const isAdmin = userRole === 'admin' || userRole === 'super_admin' || userRole === 'editor';

  const applications = applicationsValue?.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) || [];

  const filteredApplications = applications.filter(app => 
    (app as any).name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (app as any).college?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (app as any).organization?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'applications', id), {
        status: newStatus
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `applications/${id}`);
    }
  };

  const handleDelete = async (id: string) => {
    setShowDeleteModal(id);
  };

  const confirmDelete = async () => {
    if (!showDeleteModal) return;
    try {
      await deleteDoc(doc(db, 'applications', showDeleteModal));
      setShowDeleteModal(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `applications/${showDeleteModal}`);
    }
  };

  const stats = {
    total: applications.length,
    selected: applications.filter(a => (a as any).status === 'Selected').length,
    pending: applications.filter(a => (a as any).status === 'pending').length
  };

  const canDelete = userRole === 'admin' || userRole === 'super_admin';

  return (
    <div className="min-h-screen bg-black text-zinc-200 font-sans">
      <header className="sticky top-0 z-30 bg-black/80 backdrop-blur-xl border-b border-white/5 px-4 md:px-8 py-4 md:py-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3 md:gap-6">
            <button onClick={onBack} className="p-2 md:p-3 hover:bg-white/5 rounded-xl md:rounded-2xl transition-all border border-white/5 group">
              <ArrowLeft className="w-5 h-5 md:w-6 md:h-6 text-slate-400 group-hover:text-white transition-colors" />
            </button>
            <div className="flex flex-col">
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white font-display">
                {isAdmin ? 'Admin Dashboard' : 'My Dashboard'}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-yellow-400 animate-pulse" />
                <span className="text-[10px] md:text-xs font-bold text-yellow-400 uppercase tracking-widest">{userRole?.replace('_', ' ')} Mode</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isAdmin && (
              <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                <button 
                  onClick={() => setActiveTab('applications')}
                  className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'applications' ? 'bg-yellow-400 text-black shadow-lg shadow-yellow-400/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  <div className="flex items-center gap-2">
                    <LayoutDashboard className="w-3 h-3" /> Applications
                  </div>
                </button>
                <button 
                  onClick={() => setActiveTab('profile')}
                  className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'profile' ? 'bg-yellow-400 text-black shadow-lg shadow-yellow-400/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  <div className="flex items-center gap-2">
                    <UserIcon className="w-3 h-3" /> My Profile
                  </div>
                </button>
              </div>
            )}

            <div className="relative hidden sm:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-zinc-500" />
              <input 
                type="text" 
                placeholder="Search applications..."
                className="pl-10 md:pl-12 pr-4 md:pr-6 py-2 md:py-3 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl text-xs md:text-sm focus:ring-2 focus:ring-yellow-400 outline-none w-48 md:w-80 transition-all text-white placeholder:text-zinc-600"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
        {activeTab === 'profile' ? (
          <ProfileForm user={user} />
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-20 md:py-32">
            <Loader2 className="w-12 h-12 md:w-16 md:h-16 animate-spin text-yellow-400 mb-4 md:mb-6" />
            <p className="text-zinc-500 font-bold text-lg md:text-xl">Synchronizing applications...</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-8 md:mb-12">
              {[
                { label: 'Total Applications', value: stats.total, icon: Users, color: 'text-yellow-400', bg: 'bg-yellow-400/10', border: 'border-yellow-400/20' },
                { label: 'Selected Talent', value: stats.selected, icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
                { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
              ].map((stat, i) => (
                <div key={i} className={`bg-white/5 p-6 md:p-8 rounded-[24px] md:rounded-[32px] border ${stat.border} shadow-2xl backdrop-blur-xl`}>
                  <div className={`w-12 h-12 md:w-14 md:h-14 rounded-xl md:rounded-2xl ${stat.bg} flex items-center justify-center mb-4 md:mb-6`}>
                    <stat.icon className={`w-6 h-6 md:w-7 md:h-7 ${stat.color}`} />
                  </div>
                  <div className="text-3xl md:text-4xl font-bold mb-1 md:mb-2 text-white font-display">{stat.value}</div>
                  <div className="text-[10px] md:text-sm text-zinc-500 font-bold uppercase tracking-widest">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="bg-white/5 rounded-[24px] md:rounded-[40px] border border-white/5 shadow-2xl overflow-hidden backdrop-blur-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[800px]">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-6 md:px-8 py-4 md:py-6 text-[10px] md:text-xs font-bold text-zinc-500 uppercase tracking-widest">Student Profile</th>
                      <th className="px-6 md:px-8 py-4 md:py-6 text-[10px] md:text-xs font-bold text-zinc-500 uppercase tracking-widest">Status</th>
                      <th className="px-6 md:px-8 py-4 md:py-6 text-[10px] md:text-xs font-bold text-zinc-500 uppercase tracking-widest text-center">AI Score</th>
                      <th className="px-6 md:px-8 py-4 md:py-6 text-[10px] md:text-xs font-bold text-zinc-500 uppercase tracking-widest">AI Feedback</th>
                      <th className="px-6 md:px-8 py-4 md:py-6 text-[10px] md:text-xs font-bold text-zinc-500 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredApplications.map((app: any) => (
                      <tr key={app.id} className="hover:bg-white/5 transition-colors group">
                        <td className="px-6 md:px-8 py-4 md:py-6">
                          <button 
                            onClick={() => onViewShowcase(app.uid)}
                            className="text-left group/name"
                          >
                            <div className="font-bold text-white text-base md:text-lg mb-0.5 md:mb-1 group-hover/name:text-yellow-400 transition-colors flex items-center gap-2">
                              {app.name}
                              <ExternalLink className="w-3.5 h-3.5 md:w-4 md:h-4 opacity-0 group-hover/name:opacity-100 transition-opacity" />
                            </div>
                            <div className="text-xs md:text-sm text-zinc-500 font-medium">
                              {app.organization || app.college} • {app.role || app.degree}
                            </div>
                          </button>
                        </td>
                        <td className="px-6 md:px-8 py-4 md:py-6">
                          <span className={`px-3 md:px-4 py-1 md:py-1.5 rounded-full text-[8px] md:text-[10px] font-bold uppercase tracking-widest border ${
                            app.status === 'Selected' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            app.status === 'pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            'bg-slate-500/10 text-slate-400 border-slate-500/20'
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-6 md:px-8 py-4 md:py-6 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <div className="inline-flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-yellow-400/10 border border-yellow-400/20 text-yellow-400 font-bold text-sm md:text-base relative group/score">
                              {app.score}%
                            </div>
                          </div>
                        </td>
                        <td className="px-6 md:px-8 py-4 md:py-6 max-w-xs">
                          <div className="group/feedback relative cursor-help">
                            <p className="text-xs md:text-sm text-zinc-400 line-clamp-2 leading-relaxed">
                              {app.aiReasoning || 'No feedback available'}
                            </p>
                            {app.aiReasoning && (
                              <div className="absolute bottom-full left-0 mb-2 w-64 md:w-80 p-3 md:p-4 bg-zinc-800 border border-white/10 rounded-xl md:rounded-2xl text-[10px] md:text-xs text-zinc-300 opacity-0 group-hover/feedback:opacity-100 transition-all pointer-events-none z-50 shadow-2xl translate-y-2 group-hover/feedback:translate-y-0">
                                <div className="font-bold text-yellow-400 mb-1 md:mb-2 uppercase tracking-widest text-[8px] md:text-[10px]">Full AI Analysis</div>
                                {app.aiReasoning}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 md:px-8 py-4 md:py-6">
                          <div className="flex items-center justify-end gap-2 md:gap-3">
                            <button 
                              onClick={() => handleStatusUpdate(app.id, 'Selected')}
                              className="p-2 md:p-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg md:rounded-xl transition-all border border-emerald-500/10"
                              title="Select"
                            >
                              <CheckCircle2 className="w-4 h-4 md:w-5 md:h-5" />
                            </button>
                            <button 
                              onClick={() => handleStatusUpdate(app.id, 'Rejected')}
                              className="p-2 md:p-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg md:rounded-xl transition-all border border-red-500/10"
                              title="Reject"
                            >
                              <X className="w-4 h-4 md:w-5 md:h-5" />
                            </button>
                            {canDelete && (
                              <button 
                                onClick={() => handleDelete(app.id)}
                                className="p-2 md:p-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg md:rounded-xl transition-all border border-rose-500/10"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
                              </button>
                            )}
                            <a 
                              href={app.portfolio} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="p-2 md:p-3 bg-white/5 hover:bg-white/10 text-slate-400 rounded-lg md:rounded-xl transition-all border border-white/5"
                            >
                              <ExternalLink className="w-4 h-4 md:w-5 md:h-5" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredApplications.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 md:px-8 py-20 md:py-32 text-center">
                          <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl md:rounded-3xl bg-white/5 flex items-center justify-center mx-auto mb-4 md:mb-6">
                            <Search className="w-8 h-8 md:w-10 md:h-10 text-slate-700" />
                          </div>
                          <p className="text-slate-500 font-bold text-lg md:text-xl">No applications found.</p>
                          <p className="text-slate-600 text-xs md:text-sm mt-2">Try adjusting your search terms.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md p-8 rounded-[32px] bg-[#0f172a] border border-white/10 shadow-2xl space-y-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-rose-500/20 flex items-center justify-center mx-auto">
                <Trash2 className="w-8 h-8 text-rose-400" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-2xl font-bold text-white">Delete Application?</h3>
                <p className="text-slate-400">This action cannot be undone. Are you sure you want to remove this application from the database?</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={() => setShowDeleteModal(null)}
                  className="flex-1 px-6 py-3 rounded-xl bg-white/5 text-slate-400 font-bold hover:bg-white/10 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 px-6 py-3 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-500 transition-all shadow-lg shadow-rose-600/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
