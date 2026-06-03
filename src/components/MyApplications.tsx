import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Briefcase, 
  UserCheck, 
  Clock, 
  ExternalLink, 
  CheckCircle2, 
  XCircle,
  Loader2,
  FileText,
  Filter,
  Search,
  Rocket,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';

interface Application {
  id: string;
  type: 'mentor_connection' | 'project_role' | 'talent_induction';
  title: string;
  targetName: string; // Mentor name or Project name
  status: 'pending' | 'approved' | 'rejected' | 'processed' | 'pending_admin';
  appliedAt: any;
  message?: string;
  roleTitle?: string;
}

export default function MyApplications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'processed'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!auth.currentUser) return;

    // 1. Listen for Connection Requests
    const unsubConnections = onSnapshot(
      query(collection(db, 'connection_requests'), where('studentId', '==', auth.currentUser.uid)),
      (snap) => {
        const conns = snap.docs.map(doc => ({
          id: doc.id,
          type: 'mentor_connection' as const,
          title: 'Mentor Connection Request',
          targetName: doc.data().mentorName || 'Mentor',
          status: doc.data().status,
          appliedAt: doc.data().requestedAt,
          message: doc.data().message
        }));
        updateApps(conns, 'mentor_connection');
      }, (err) => {
        if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
          console.warn("MyApplications: Quota exceeded for connections.");
        } else {
          handleFirestoreError(err, OperationType.GET, 'connection_requests');
        }
      }
    );

    // 2. Listen for Project Applications
    const unsubProjects = onSnapshot(
      query(collection(db, 'project_applications'), where('applicantId', '==', auth.currentUser.uid)),
      (snap) => {
        const projs = snap.docs.map(doc => ({
          id: doc.id,
          type: 'project_role' as const,
          title: 'Project Collaboration',
          targetName: doc.data().projectTitle,
          status: doc.data().status,
          appliedAt: doc.data().appliedAt,
          message: doc.data().message,
          roleTitle: doc.data().roleTitle
        }));
        updateApps(projs, 'project_role');
      }, (err) => {
        if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
          console.warn("MyApplications: Quota exceeded for project apps.");
        } else {
          handleFirestoreError(err, OperationType.GET, 'project_applications');
        }
      }
    );

    // 3. Listen for Talent Induction (Main Site Applications)
    const unsubInductions = onSnapshot(
      query(collection(db, 'applications'), where('uid', '==', auth.currentUser.uid)),
      (snap) => {
        const inds = snap.docs.map(doc => ({
          id: doc.id,
          type: 'talent_induction' as const,
          title: 'Talent Showcase Induction',
          targetName: 'Bridgelyn Street',
          status: doc.data().status === 'Selected' ? 'approved' : doc.data().status,
          appliedAt: doc.data().createdAt
        }));
        updateApps(inds, 'talent_induction');
      }, (err) => {
        if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
          console.warn("MyApplications: Quota exceeded for inductions.");
        } else {
          handleFirestoreError(err, OperationType.GET, 'applications');
        }
      }
    );

    const updateApps = (newApps: Application[], type: string) => {
      setApplications(prev => {
        const otherTypes = prev.filter(a => a.type !== type);
        const combined = [...otherTypes, ...newApps];
        return combined.sort((a, b) => {
          const aTime = a.appliedAt?.seconds || 0;
          const bTime = b.appliedAt?.seconds || 0;
          return bTime - aTime;
        });
      });
      setLoading(false);
    };

    return () => {
      unsubConnections();
      unsubProjects();
      unsubInductions();
    };
  }, []);

  const filteredApps = applications.filter(app => {
    const isPending = app.status === 'pending' || app.status === 'pending_admin';
    const matchesFilter = filter === 'all' || 
                         (filter === 'pending' && isPending) || 
                         (filter === 'processed' && !isPending);
    const matchesSearch = app.targetName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.title?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-12 h-12 animate-spin text-indigo-500" />
        <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Retrieving Application Matrix...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
          <input 
            type="text" 
            placeholder="Search my requests..."
            className="w-full pl-12 pr-6 py-4 bg-white/5 border border-white/10 rounded-[20px] text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 w-full md:w-auto">
          {['all', 'pending', 'processed'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={`flex-1 md:flex-none md:px-8 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                filter === f ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-slate-500 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          { label: 'Outbound Requests', count: applications.length, icon: FileText, color: 'blue' },
          { label: 'Awaiting Response', count: applications.filter(a => a.status === 'pending' || a.status === 'pending_admin').length, icon: Clock, color: 'amber' },
          { label: 'Successful Matches', count: applications.filter(a => a.status === 'approved' || a.status === 'processed').length, icon: ShieldCheck, color: 'emerald' }
        ].map((stat, i) => (
          <div key={i} className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl relative overflow-hidden group">
            <div className={`absolute top-0 right-0 w-24 h-24 bg-${stat.color}-500/5 rounded-full blur-3xl -z-10 group-hover:scale-150 transition-transform`} />
            <div className="flex justify-between items-start mb-4">
              <div className={`w-12 h-12 rounded-2xl bg-${stat.color}-500/10 flex items-center justify-center text-${stat.color}-400`}>
                <stat.icon className="w-6 h-6" />
              </div>
            </div>
            <div className="text-4xl font-bold text-white mb-1 tracking-tight">{stat.count}</div>
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Applications List */}
      <div className="space-y-6">
        {filteredApps.length === 0 ? (
          <div className="py-24 text-center bg-white/5 rounded-[50px] border border-dashed border-white/10 space-y-4">
            <AlertCircle className="w-16 h-16 text-slate-700 mx-auto" />
            <div>
               <h3 className="text-xl font-bold text-white">No applications found</h3>
               <p className="text-slate-500 font-medium italic">Reach out to mentors or join initiatives to see your progress here.</p>
            </div>
          </div>
        ) : (
          filteredApps.map((app, i) => {
            const isPending = app.status === 'pending' || app.status === 'pending_admin';
            const isApproved = app.status === 'approved' || app.status === 'processed';
            const displayDate = (() => {
              if (!app.appliedAt) return 'Pending Date';
              if (app.appliedAt.seconds) {
                return new Date(app.appliedAt.seconds * 1000).toLocaleDateString();
              }
              const parsed = new Date(app.appliedAt);
              if (!isNaN(parsed.getTime())) {
                return parsed.toLocaleDateString();
              }
              return 'Pending Date';
            })();

            return (
              <motion.div
                key={app.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="p-8 rounded-[40px] bg-white/5 border border-white/10 flex flex-col md:flex-row items-start md:items-center gap-8 group hover:bg-white/10 transition-all border-l-4 border-l-indigo-500"
              >
                <div className="flex items-center gap-6 flex-1">
                   <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border transition-transform group-hover:rotate-12 ${
                     app.type === 'mentor_connection' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                     app.type === 'project_role' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                     'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                   }`}>
                     {app.type === 'mentor_connection' ? <UserCheck className="w-8 h-8" /> : 
                      app.type === 'project_role' ? <Rocket className="w-8 h-8" /> : 
                      <FileText className="w-8 h-8" />}
                   </div>
                   <div className="space-y-1">
                     <div className="flex items-center gap-3">
                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{app.title}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest border ${
                          isPending ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                          isApproved ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                          'bg-red-500/10 text-red-500 border-red-500/20'
                        }`}>
                          {app.status === 'pending_admin' ? 'pending admin' : app.status === 'processed' ? 'approved' : app.status}
                        </span>
                     </div>
                     <h4 className="text-xl font-bold text-white tracking-tight">{app.targetName}</h4>
                     {app.roleTitle && (
                       <div className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Role: {app.roleTitle}</div>
                     )}
                     <p className="text-[10px] text-slate-500 font-medium">Applied {displayDate}</p>
                   </div>
                </div>

                {app.message && (
                  <div className="w-full md:w-1/3 p-6 rounded-3xl bg-black/40 border border-white/5">
                     <p className="text-[9px] text-slate-600 font-black uppercase tracking-widest mb-2">Message Sent:</p>
                     <p className="text-sm text-slate-400 italic">"{app.message}"</p>
                  </div>
                )}

                <div className="flex gap-4">
                   <button className="p-4 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:text-white transition-colors">
                     <ExternalLink className="w-5 h-5" />
                   </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
