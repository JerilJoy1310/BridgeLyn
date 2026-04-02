import React, { useState } from 'react';
import { 
  Users, 
  CheckCircle2, 
  Clock, 
  Search, 
  ArrowLeft,
  ExternalLink,
  MoreVertical,
  Loader2,
  X
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, orderBy, limit, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useCollection } from 'react-firebase-hooks/firestore';
import { Trash2 } from 'lucide-react';

export default function Dashboard({ onBack, userRole, onViewShowcase }: { 
  onBack: () => void, 
  userRole: string | null,
  onViewShowcase: (uid: string) => void
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [applicationsValue, loading, error] = useCollection(
    query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(50))
  );

  const applications = applicationsValue?.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) || [];

  const filteredApplications = applications.filter(app => 
    (app as any).name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (app as any).college?.toLowerCase().includes(searchTerm.toLowerCase())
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
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await deleteDoc(doc(db, 'applications', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `applications/${id}`);
    }
  };

  const stats = {
    total: applications.length,
    selected: applications.filter(a => (a as any).status === 'Selected').length,
    pending: applications.filter(a => (a as any).status === 'pending').length
  };

  const canDelete = userRole === 'admin' || userRole === 'super_admin';

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans">
      <header className="sticky top-0 z-30 bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 px-8 py-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-6">
            <button onClick={onBack} className="p-3 hover:bg-white/5 rounded-2xl transition-all border border-white/5 group">
              <ArrowLeft className="w-6 h-6 text-slate-400 group-hover:text-white transition-colors" />
            </button>
            <div className="flex flex-col">
              <h1 className="text-2xl font-bold tracking-tight text-white font-display">Admin Dashboard</h1>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">{userRole?.replace('_', ' ')} Mode</span>
              </div>
            </div>
          </div>
          <div className="relative hidden sm:block">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search applications..."
              className="pl-12 pr-6 py-3 bg-white/5 border border-white/10 rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 outline-none w-80 transition-all text-white placeholder:text-slate-600"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-12">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <Loader2 className="w-16 h-16 animate-spin text-blue-600 mb-6" />
            <p className="text-slate-500 font-bold text-xl">Synchronizing applications...</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
              {[
                { label: 'Total Applications', value: stats.total, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
                { label: 'Selected Talent', value: stats.selected, icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
                { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
              ].map((stat, i) => (
                <div key={i} className={`bg-white/5 p-8 rounded-[32px] border ${stat.border} shadow-2xl backdrop-blur-xl`}>
                  <div className={`w-14 h-14 rounded-2xl ${stat.bg} flex items-center justify-center mb-6`}>
                    <stat.icon className={`w-7 h-7 ${stat.color}`} />
                  </div>
                  <div className="text-4xl font-bold mb-2 text-white font-display">{stat.value}</div>
                  <div className="text-sm text-slate-500 font-bold uppercase tracking-widest">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="bg-white/5 rounded-[40px] border border-white/5 shadow-2xl overflow-hidden backdrop-blur-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest">Student Profile</th>
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest">Status</th>
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-center">AI Score</th>
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest">AI Feedback</th>
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredApplications.map((app: any) => (
                      <tr key={app.id} className="hover:bg-white/5 transition-colors group">
                        <td className="px-8 py-6">
                          <button 
                            onClick={() => onViewShowcase(app.uid)}
                            className="text-left group/name"
                          >
                            <div className="font-bold text-white text-lg mb-1 group-hover/name:text-blue-400 transition-colors flex items-center gap-2">
                              {app.name}
                              <ExternalLink className="w-4 h-4 opacity-0 group-hover/name:opacity-100 transition-opacity" />
                            </div>
                            <div className="text-sm text-slate-500 font-medium">{app.college} • {app.degree}</div>
                          </button>
                        </td>
                        <td className="px-8 py-6">
                          <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                            app.status === 'Selected' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            app.status === 'pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            'bg-slate-500/10 text-slate-400 border-slate-500/20'
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 font-bold relative group/score">
                              {app.score}%
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6 max-w-xs">
                          <div className="group/feedback relative cursor-help">
                            <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">
                              {app.aiReasoning || 'No feedback available'}
                            </p>
                            {app.aiReasoning && (
                              <div className="absolute bottom-full left-0 mb-2 w-80 p-4 bg-slate-800 border border-white/10 rounded-2xl text-xs text-slate-300 opacity-0 group-hover/feedback:opacity-100 transition-all pointer-events-none z-50 shadow-2xl translate-y-2 group-hover/feedback:translate-y-0">
                                <div className="font-bold text-blue-400 mb-2 uppercase tracking-widest text-[10px]">Full AI Analysis</div>
                                {app.aiReasoning}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex items-center justify-end gap-3">
                            <button 
                              onClick={() => handleStatusUpdate(app.id, 'Selected')}
                              className="p-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-xl transition-all border border-emerald-500/10"
                              title="Select"
                            >
                              <CheckCircle2 className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={() => handleStatusUpdate(app.id, 'Rejected')}
                              className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-all border border-red-500/10"
                              title="Reject"
                            >
                              <X className="w-5 h-5" />
                            </button>
                            {canDelete && (
                              <button 
                                onClick={() => handleDelete(app.id)}
                                className="p-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl transition-all border border-rose-500/10"
                                title="Delete"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            )}
                            <a 
                              href={app.portfolio} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="p-3 bg-white/5 hover:bg-white/10 text-slate-400 rounded-xl transition-all border border-white/5"
                            >
                              <ExternalLink className="w-5 h-5" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredApplications.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-8 py-32 text-center">
                          <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center mx-auto mb-6">
                            <Search className="w-10 h-10 text-slate-700" />
                          </div>
                          <p className="text-slate-500 font-bold text-xl">No applications found.</p>
                          <p className="text-slate-600 text-sm mt-2">Try adjusting your search terms.</p>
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
    </div>
  );
}
