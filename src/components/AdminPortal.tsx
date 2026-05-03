import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, 
  Plus, 
  Users, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Search,
  ArrowRight,
  Send,
  Loader2,
  Trash2,
  UserCheck,
  Briefcase,
  ExternalLink,
  ShieldAlert,
  Mail,
  Zap,
  Target,
  FileSearch,
  Lock,
  ChevronRight,
  XCircle,
  Award,
  ArrowUpRight,
  GraduationCap,
  User as UserIcon,
  Bell,
  MessageSquare
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  getDoc,
  addDoc, 
  serverTimestamp, 
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc,
  limit,
  orderBy
} from 'firebase/firestore';
import { sendEmail } from '../services/emailService';
import { Notification, NotificationType } from './Notification';

interface User {
  id: string;
  displayName?: string;
  email: string;
  role: string;
  isAuthorized?: boolean;
  title?: string;
  isAdmin?: boolean;
}

interface Task {
  id: string;
  title: string;
  description: string;
  userId: string;
  userName: string;
  dueDate: any;
  status: 'pending' | 'in-progress' | 'completed';
  type: 'student' | 'mentor';
  createdAt: any;
}

export default function AdminPortal() {
  const [activeView, setActiveView] = useState<'tasks' | 'access' | 'mentors' | 'escalations' | 'approvals' | 'data_requests' | 'student_apps' | 'notifications'>('tasks');
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [accessRequests, setAccessRequests] = useState<any[]>([]);
  const [mentorApps, setMentorApps] = useState<any[]>([]);
  const [escalations, setEscalations] = useState<any[]>([]);
  const [systemNotifications, setSystemNotifications] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<User[]>([]);
  const [dataRequests, setDataRequests] = useState<any[]>([]);
  const [studentApps, setStudentApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    userId: '',
    dueDate: '',
    type: 'student' as 'student' | 'mentor'
  });

  useEffect(() => {
    // 1. Fetch Users & Approvals
    const unsubUsers = onSnapshot(query(collection(db, 'users')), (snap) => {
      const userList = snap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as User[];
      setUsers(userList.sort((a, b) => (a.displayName || a.email || '').localeCompare(b.displayName || b.email || '')));
      setPendingApprovals(userList.filter(u => (u.role === 'recruiter' || u.role === 'mentor') && !u.isAuthorized));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'users'));

    const unsubApps = onSnapshot(collection(db, 'applications'), (snap) => {
      const apps = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setStudentApps(apps.sort((a: any, b: any) => {
        const tA = a.createdAt?.seconds || 0;
        const tB = b.createdAt?.seconds || 0;
        return tB - tA;
      }));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'applications'));

    // 2. Real-time Listeners
    const unsubTasks = onSnapshot(collection(db, 'tasks'), (snap) => {
      const taskList = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Task[];
      setTasks(taskList.sort((a: any, b: any) => {
        const tA = a.createdAt?.seconds || 0;
        const tB = b.createdAt?.seconds || 0;
        return tB - tA;
      }));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'tasks'));

    const unsubAccess = onSnapshot(query(collection(db, 'access_requests'), where('status', '==', 'pending')), (snap) => {
      setAccessRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'access_requests'));

    const unsubMentors = onSnapshot(query(collection(db, 'mentor_applications'), where('status', '==', 'screening')), (snap) => {
      setMentorApps(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'mentor_applications'));

    const unsubEscalations = onSnapshot(collection(db, 'escalations'), (snap) => {
      setEscalations(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter((e: any) => e.status === 'open'));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'escalations'));

    const unsubSystemNotifs = onSnapshot(collection(db, 'system_notifications'), (snap) => {
      const notifs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setSystemNotifications(notifs.sort((a: any, b: any) => {
        const tA = a.createdAt?.seconds || 0;
        const tB = b.createdAt?.seconds || 0;
        return tB - tA;
      }));
      setLoading(false);
    }, (err) => {
      setLoading(false);
      handleFirestoreError(err, OperationType.LIST, 'system_notifications');
    });

    const unsubDataRequests = onSnapshot(query(collection(db, 'bulk_data_requests'), where('status', '==', 'pending')), (snap) => {
      setDataRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'bulk_data_requests'));

    return () => {
      unsubUsers();
      unsubApps();
      unsubTasks();
      unsubAccess();
      unsubMentors();
      unsubEscalations();
      unsubSystemNotifs();
      unsubDataRequests();
    };
  }, []);

  const handleAccessAction = async (requestId: string, status: 'approved' | 'rejected', email: string) => {
    try {
      await updateDoc(doc(db, 'access_requests', requestId), { status, updatedAt: serverTimestamp() });
      
      await sendEmail(
        email,
        `ACCESS UPDATE: BridgeLyn Insight Matrix`,
        `<div style="font-family: sans-serif; padding: 20px;">
           <h2 style="color: ${status === 'approved' ? '#10b981' : '#ef4444'};">Request ${status.toUpperCase()}</h2>
           <p>Your request for secure data access has been reviewed by the governance engine.</p>
           <p>Status: <strong>${status}</strong></p>
           ${status === 'approved' ? '<p>You can now view the restricted data layers in your dashboard.</p>' : ''}
         </div>`
      );
      setNotification({ message: 'Request submitted successfully', type: 'success' });
    } catch (err) { 
      setNotification({ message: 'Request in queue', type: 'error' });
      console.error(err); 
    }
  };

  const handleMentorAction = async (appId: string, status: 'approved' | 'rejected', email: string, userId: string) => {
    try {
      await updateDoc(doc(db, 'mentor_applications', appId), { status, updatedAt: serverTimestamp() });
      if (status === 'approved') {
        const appSnap = await getDoc(doc(db, 'mentor_applications', appId));
        const appData = appSnap.exists() ? appSnap.data() : {};
        
        await updateDoc(doc(db, 'users', userId), { 
          role: 'mentor',
          isAuthorized: true,
          expertise: appData.expertise || [],
          interests: appData.interests || [],
          projects: appData.projects || [],
          company: appData.company || '',
          experience: appData.experience || ''
        });
      }
      
      await sendEmail(
        email,
        `MENTOR APPLICATION STATUS: ${status.toUpperCase()}`,
        `<p>Your mentor application screening is complete. Result: <strong>${status}</strong></p>`
      );
      setNotification({ message: 'Request submitted successfully', type: 'success' });
    } catch (err) { 
      setNotification({ message: 'Request in queue', type: 'error' });
      console.error(err); 
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.userId || !newTask.title) return;
    setSubmitting(true);
    const selectedUser = users.find(u => u.id === newTask.userId);
    try {
      await addDoc(collection(db, 'tasks'), {
        ...newTask,
        userName: selectedUser?.displayName || selectedUser?.email || 'Unknown',
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      // Push to system_notifications for visibility
      await addDoc(collection(db, 'system_notifications'), {
        type: 'system_alert',
        fromEmail: auth.currentUser?.email || 'Admin',
        fromName: auth.currentUser?.displayName || 'Brigelyn Admin',
        subject: 'Task Deployment',
        message: `TASK-DEPLOY: "${newTask.title}" assigned to ${selectedUser?.displayName || selectedUser?.email}. Status: ACTIVE.`,
        status: 'unread',
        createdAt: serverTimestamp()
      });

      setNotification({ message: 'Task deployed successfully to student grid', type: 'success' });
      setNewTask({ title: '', description: '', userId: '', dueDate: '', type: 'student' });
    } catch (err: any) { 
      setNotification({ 
        message: `Deployment failed: ${err.message || 'Intervention required.'}`, 
        type: 'error' 
      });
      console.error("Task deployment error:", err); 
    }
    finally { setSubmitting(false); }
  };

  const handleDecision = async (id: string, decision: 'approved' | 'rejected', email: string, subject: string) => {
    try {
      await updateDoc(doc(db, 'system_notifications', id), { 
        status: decision === 'approved' ? 'approved' : 'rejected',
        updatedAt: serverTimestamp() 
      });
      
      await sendEmail(
        email,
        `DECISION: ${subject}`,
        `<div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 12px;">
           <h2 style="color: ${decision === 'approved' ? '#10b981' : '#ef4444'};">Request ${decision.toUpperCase()}</h2>
           <p>The Bridgelyn Governance Team has reviewed your request: <strong>${subject}</strong></p>
           <p>Outcome: <strong>${decision.toUpperCase()}</strong></p>
           <p>Our team will follow up with next steps if applicable.</p>
           <hr style="border:0; border-top: 1px solid #eee; margin: 20px 0;">
           <p style="font-size: 11px; color: #666;">BridgeLyn Automated Decision Matrix</p>
         </div>`
      );
      setNotification({ message: `Request ${decision}`, type: 'success' });
    } catch (err) {
      console.error(err);
      setNotification({ message: 'Decision failed to propagate', type: 'error' });
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-12 pb-20">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      {/* Metrics Header */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Inductions', count: pendingApprovals.length, icon: UserIcon, color: 'emerald', view: 'approvals' },
          { label: 'Talent Apps', count: studentApps.length, icon: GraduationCap, color: 'blue', view: 'student_apps' },
          { label: 'Security', count: accessRequests.length, icon: Lock, color: 'amber', view: 'access' },
          { label: 'Queries', count: systemNotifications.filter(n => n.type === 'query_portal' && n.status === 'unread').length, icon: MessageSquare, color: 'blue', view: 'notifications' },
          { label: 'Alerts', count: systemNotifications.filter(n => n.type !== 'query_portal' && n.status === 'unread').length, icon: Bell, color: 'indigo', view: 'notifications' },
          { label: 'Mentors', count: mentorApps.length, icon: UserCheck, color: 'blue', view: 'mentors' },
          { label: 'Shield', count: escalations.length, icon: ShieldAlert, color: 'red', view: 'escalations' },
          { label: 'Data', count: dataRequests.length, icon: Zap, color: 'indigo', view: 'data_requests' }
        ].map(stat => (
          <button 
            key={stat.view}
            onClick={() => setActiveView(stat.view as any)}
            className={`p-8 rounded-[40px] text-left transition-all border-b-4 ${
              activeView === stat.view ? `bg-${stat.color}-500/10 border-${stat.color}-500 shadow-xl` : 'bg-white/5 border-transparent opacity-60 hover:opacity-100'
            }`}
          >
            <div className={`w-12 h-12 rounded-2xl bg-${stat.color}-500/20 flex items-center justify-center text-${stat.color}-500 mb-6`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div className="text-3xl font-bold text-white mb-1">{stat.count}</div>
            <div className="text-[10px] font-black uppercase text-slate-500 tracking-widest">{stat.label}</div>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeView === 'data_requests' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
             <h3 className="text-2xl font-bold text-white border-b border-white/5 pb-4">Bulk Talent Data Requests</h3>
             {dataRequests.length === 0 ? <p className="text-slate-500 text-center py-20">No pending bulk data exports.</p> : (
               <div className="grid grid-cols-1 gap-6">
                 {dataRequests.map(req => (
                   <div key={req.id} className="p-8 rounded-[40px] bg-white/5 border border-white/10 flex flex-col md:flex-row gap-8 items-center group relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-8">
                         <span className="px-4 py-2 rounded-full bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
                           {req.requesterRole || 'Recruiter'}
                         </span>
                      </div>
                      <div className="flex items-center gap-6 flex-1">
                         <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                            <Zap className="w-8 h-8" />
                         </div>
                         <div>
                            <div className="text-[8px] font-black text-indigo-500 uppercase tracking-widest">Intelligence Required</div>
                            <h4 className="text-2xl font-bold text-white leading-tight mt-1">{req.requesterEmail}</h4>
                            <div className="flex flex-wrap gap-3 mt-3">
                               <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2">
                                  <Users className="w-3.5 h-3.5" /> XP Threshold: {req.xpThreshold || 500}+
                               </div>
                               <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2">
                                  <Target className="w-3.5 h-3.5" /> Domain: {req.specialization || req.segment}
                               </div>
                            </div>
                         </div>
                      </div>
                      <div className="w-full md:w-1/3 p-6 rounded-3xl bg-black/40 border border-white/5">
                         <p className="text-xs text-slate-500 italic mb-2">Rationale:</p>
                         <p className="text-sm text-slate-300">"{req.rationale}"</p>
                      </div>
                      <div className="flex flex-col gap-3">
                         <button 
                          onClick={async () => {
                            await updateDoc(doc(db, 'bulk_data_requests', req.id), { status: 'processed', updatedAt: serverTimestamp() });
                            setNotification({ message: 'Request submitted successfully', type: 'success' });
                          }}
                          className="px-8 py-3 rounded-2xl bg-white text-slate-900 font-bold uppercase text-[10px] tracking-widest hover:bg-emerald-500 hover:text-white transition-all shadow-xl"
                         >
                           Fulfill & Process
                         </button>
                         <button className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 font-bold uppercase text-[10px] tracking-widest">Reject Path</button>
                      </div>
                   </div>
                 ))}
               </div>
             )}
          </motion.div>
        )}

        {activeView === 'approvals' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-2xl font-bold text-white border-b border-white/5 pb-4">Professional Onboarding Queue</h3>
            {pendingApprovals.length === 0 ? <p className="text-slate-500 text-center py-20">No pending inductions at this time.</p> : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {pendingApprovals.map(u => (
                  <div key={u.id} className="p-8 rounded-[40px] bg-white/5 border border-white/10 space-y-6 group">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${u.role === 'recruiter' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}>
                            {u.role === 'recruiter' ? <Briefcase className="w-6 h-6" /> : <UserCheck className="w-6 h-6" />}
                          </div>
                          <div>
                            <div className={`text-[8px] font-black uppercase tracking-widest ${u.role === 'recruiter' ? 'text-emerald-500' : 'text-blue-500'}`}>
                              New {u.role} Application
                            </div>
                            <h4 className="font-bold text-white text-sm leading-none mt-1">{u.displayName || u.email}</h4>
                            <p className="text-[10px] text-slate-500 mt-1">{u.email}</p>
                          </div>
                        </div>
                     </div>
                     <div className="flex gap-3">
                        <button 
                          onClick={async () => {
                            if (window.confirm(`Decline access for ${u.email}?`)) {
                              await deleteDoc(doc(db, 'users', u.id));
                            }
                          }}
                          className="flex-1 py-3 rounded-xl bg-white/5 text-slate-400 font-bold uppercase text-[9px] hover:bg-red-500/10 hover:text-red-500 border border-white/5 transition-all"
                        >
                          Reject
                        </button>
                        <button 
                          onClick={async () => {
                            await updateDoc(doc(db, 'users', u.id), { isAuthorized: true });
                            setNotification({ message: 'Request submitted successfully', type: 'success' });
                          }}
                          className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-black uppercase text-[9px] shadow-xl hover:scale-105 transition-all"
                        >
                          Approve Induction
                        </button>
                     </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'student_apps' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
             <h3 className="text-2xl font-bold text-white border-b border-white/5 pb-4">Talent Discovery Queue</h3>
             {studentApps.length === 0 ? <p className="text-slate-500 text-center py-20">Zero talent applications in pipeline.</p> : (
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {studentApps.map(app => (
                   <div key={app.id} className="p-8 rounded-[40px] bg-slate-900 border border-white/10 space-y-6 group hover:border-blue-500/30 transition-all relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl -z-10" />
                      <div className="flex items-center justify-between">
                         <div className="flex items-center gap-4">
                           <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20">
                             {app.type === 'Student' ? <GraduationCap className="w-7 h-7" /> : <Briefcase className="w-7 h-7" />}
                           </div>
                           <div>
                             <div className="text-[8px] font-black text-blue-500 uppercase tracking-widest">{app.type} Application</div>
                             <h4 className="text-xl font-bold text-white mt-1">{app.name}</h4>
                             <p className="text-[10px] text-slate-500 font-mono">{app.email}</p>
                           </div>
                         </div>
                         <div className="text-right">
                            <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-[8px] font-black uppercase tracking-widest">{app.status}</span>
                         </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                         <div className="space-y-1">
                            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Organization / Domain</p>
                            <p className="text-xs text-slate-300 font-medium">{app.organization || 'N/A'}</p>
                         </div>
                         <div className="space-y-1">
                            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Target Title</p>
                            <p className="text-xs text-slate-300 font-medium">{app.role || 'N/A'}</p>
                         </div>
                         <div className="space-y-1">
                            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Communication Channel</p>
                            <p className="text-xs text-slate-300 font-medium">{app.phone || 'N/A'}</p>
                         </div>
                         <div className="space-y-1">
                            <p className="text-[8px] font-bold text-slate-500 uppercase tracking-wider">Verification Link</p>
                            <a href={app.portfolio} target="_blank" rel="noreferrer" className="text-xs text-blue-400 hover:underline flex items-center gap-1 group/link">
                               Profile Access <ArrowUpRight className="w-3 h-3 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform" />
                            </a>
                         </div>
                      </div>
                      <div className="p-5 rounded-3xl bg-black/40 border border-white/5">
                         <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-2">Intent Statement</p>
                         <p className="text-xs text-slate-400 leading-relaxed italic line-clamp-3">"{app.whyBridgelyn}"</p>
                      </div>
                      <div className="flex gap-3">
                         <button 
                           onClick={async () => {
                             if(window.confirm('Archive this application?')) await deleteDoc(doc(db, 'applications', app.id));
                           }}
                           className="flex-1 py-4 rounded-2xl bg-white/5 border border-white/10 text-slate-500 font-bold uppercase text-[9px] hover:bg-red-500/10 hover:text-red-500 transition-all"
                         >
                           Archive
                         </button>
                         <button 
                           onClick={async () => {
                             await updateDoc(doc(db, 'applications', app.id), { status: 'reviewed' });
                             setNotification({ message: 'Marked as reviewed', type: 'success' });
                           }}
                           className="flex-1 py-4 rounded-2xl bg-blue-600 text-white font-black uppercase text-[9px] shadow-xl hover:bg-blue-500 transition-all"
                         >
                           Mark Reviewed
                         </button>
                      </div>
                   </div>
                 ))}
               </div>
             )}
          </motion.div>
        )}

        {activeView === 'tasks' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-1 space-y-8">
               <div className="p-6 md:p-8 rounded-[32px] md:rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl space-y-6 shadow-2xl">
                  <h3 className="text-xl font-bold text-white flex items-center gap-3">
                    <Plus className="w-5 h-5 text-indigo-400" /> New Assignment
                  </h3>
                  <form onSubmit={handleCreateTask} className="space-y-4 md:space-y-6">
                     <div className="space-y-2">
                        <label className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Knowledge Node (User)</label>
                        <select 
                          className="w-full px-5 py-3 md:py-4 bg-black/40 border border-white/10 rounded-2xl text-white text-sm outline-none appearance-none focus:ring-2 focus:ring-indigo-500/50"
                          value={newTask.userId}
                          onChange={(e) => setNewTask(p => ({ ...p, userId: e.target.value }))}
                        >
                          <option value="" className="bg-slate-900">Select Target...</option>
                          {users.map(u => <option key={u.id} value={u.id} className="bg-slate-900">{u.displayName || u.email}</option>)}
                        </select>
                     </div>

                     <div className="space-y-2">
                        <label className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Task Title</label>
                        <input 
                          placeholder="Assignment Title"
                          className="w-full px-5 py-3 md:py-4 bg-black/40 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500/50"
                          value={newTask.title}
                          onChange={(e) => setNewTask(p => ({ ...p, title: e.target.value }))}
                        />
                     </div>

                     <div className="space-y-2">
                        <label className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Instructions</label>
                        <textarea 
                          placeholder="Instructions..."
                          className="w-full px-5 py-3 md:py-4 bg-black/40 border border-white/10 rounded-2xl text-white text-sm outline-none h-24 resize-none focus:ring-2 focus:ring-indigo-500/50"
                          value={newTask.description}
                          onChange={(e) => setNewTask(p => ({ ...p, description: e.target.value }))}
                        />
                     </div>

                     <div className="space-y-2">
                        <label className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Due Date</label>
                        <div className="relative group">
                          <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors pointer-events-none" />
                          <input 
                            type="date" 
                            className="w-full px-5 py-3 md:py-4 bg-black/40 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 [color-scheme:dark]" 
                            value={newTask.dueDate} 
                            onChange={(e) => setNewTask(p => ({ ...p, dueDate: e.target.value }))} 
                          />
                        </div>
                     </div>

                     <button type="submit" disabled={submitting} className="w-full py-4 mt-2 rounded-2xl bg-indigo-600 text-white font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-indigo-600/20 disabled:opacity-50">
                       {submitting ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Deploy Task'}
                     </button>
                  </form>
               </div>
            </div>
            <div className="lg:col-span-2 space-y-4">
              {tasks.map(task => (
                <div key={task.id} className="p-6 rounded-[32px] bg-white/5 border border-white/10 flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm">{task.title}</h4>
                      <p className="text-[10px] text-slate-500">{task.userName} • {task.dueDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 text-[8px] font-black uppercase tracking-widest">{task.status}</span>
                    <button onClick={async() => { if(window.confirm('Erase task?')) await deleteDoc(doc(db, 'tasks', task.id)) }} className="p-2 text-slate-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeView === 'access' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-2xl font-bold text-white border-b border-white/5 pb-4">Security Access Queue</h3>
            {accessRequests.length === 0 ? <p className="text-slate-500 text-center py-20">Zero pending access requests.</p> : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {accessRequests.map(req => (
                  <div key={req.id} className="p-8 rounded-[40px] bg-white/5 border border-white/10 space-y-6 group">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500"><Lock className="w-6 h-6" /></div>
                          <div>
                            <div className="text-[8px] font-black text-amber-500 uppercase tracking-widest">Private Insight Request</div>
                            <h4 className="font-bold text-white text-sm leading-none mt-1">{req.requesterEmail}</h4>
                          </div>
                        </div>
                        <div className="text-[10px] text-slate-600 font-mono">Target ID: {req.targetUserId.slice(0, 8)}...</div>
                     </div>
                     <div className="p-4 rounded-2xl bg-black/40 text-[10px] text-slate-400 font-medium italic">
                        "Requesting decryption access for background profile verification and strategic assessment."
                     </div>
                     <div className="flex gap-3">
                        <button onClick={() => handleAccessAction(req.id, 'rejected', req.requesterEmail)} className="flex-1 py-3 rounded-xl bg-white/5 text-slate-400 font-bold uppercase text-[9px] hover:bg-red-500/10 hover:text-red-500 border border-white/5 transition-all">Reject</button>
                        <button onClick={() => handleAccessAction(req.id, 'approved', req.requesterEmail)} className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-black uppercase text-[9px] shadow-xl hover:scale-105 transition-all">Approve Access</button>
                     </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'mentors' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-2xl font-bold text-white border-b border-white/5 pb-4">Mentor Onboarding Registry</h3>
            <div className="grid grid-cols-1 gap-6">
              {mentorApps.map(app => (
                <div key={app.id} className="p-8 rounded-[40px] bg-white/5 border border-white/10 flex flex-col md:flex-row gap-8 items-center">
                   <div className="flex items-center gap-6 flex-1">
                      <div className="w-20 h-20 rounded-3xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20"><UserCheck className="w-10 h-10" /></div>
                      <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 text-[8px] font-black text-slate-500 uppercase tracking-widest">{app.category}</div>
                        <h4 className="text-2xl font-bold text-white">{app.email}</h4>
                        <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                           <span className="flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-blue-400" /> {app.company}</span>
                           <span className="flex items-center gap-1.5"><Award className="w-4 h-4 text-amber-400" /> {app.experience} EXP</span>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                           {app.expertise?.slice(0, 3).map((e: string, i: number) => (
                             <span key={i} className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-400 text-[8px] font-bold uppercase tracking-wider">{e}</span>
                           ))}
                           {app.interests?.slice(0, 2).map((e: string, i: number) => (
                             <span key={i} className="px-2 py-0.5 rounded-lg bg-pink-500/10 text-pink-400 text-[8px] font-bold uppercase tracking-wider">{e}</span>
                           ))}
                        </div>
                      </div>
                   </div>
                   <div className="w-full md:w-auto p-6 rounded-3xl bg-black/40 border border-white/5 max-w-sm">
                      <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Strategy / Motivation</h5>
                      <p className="text-xs text-slate-400 italic line-clamp-3">"{app.motivation}"</p>
                   </div>
                   <div className="flex flex-col gap-3">
                      <button onClick={() => handleMentorAction(app.id, 'approved', app.email, app.userId)} className="px-8 py-3 rounded-2xl bg-white text-slate-900 font-bold uppercase text-[10px] tracking-widest hover:bg-blue-500 hover:text-white transition-all shadow-xl">Approve Induction</button>
                      <button onClick={() => handleMentorAction(app.id, 'rejected', app.email, app.userId)} className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 font-bold uppercase text-[10px] tracking-widest hover:bg-red-500/10 hover:text-red-500 transition-all">Decline</button>
                   </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeView === 'notifications' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-2xl font-bold text-white border-b border-white/5 pb-4 flex items-center justify-between">
              Central Intelligence Feed
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest">{systemNotifications.length} Incoming Signals</span>
            </h3>
            <div className="grid grid-cols-1 gap-6">
              {systemNotifications.length === 0 ? (
                <div className="text-center py-20 bg-white/5 rounded-[40px] border border-dashed border-white/10">
                  <p className="text-slate-500 font-medium">No signals detected in the matrix.</p>
                </div>
              ) : systemNotifications.map(notif => (
                <div 
                  key={notif.id} 
                  className={`p-8 rounded-[40px] border transition-all relative overflow-hidden group ${
                    notif.status === 'unread' ? 'bg-indigo-500/10 border-indigo-500/30 shadow-lg shadow-indigo-500/5' : 'bg-white/5 border-white/10 opacity-70'
                  }`}
                >
                  <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
                    <div className="flex items-center gap-6 flex-1">
                      <div className={`w-16 h-16 rounded-3xl flex items-center justify-center border shadow-inner ${
                        notif.type === 'query_portal' ? 'bg-blue-500/20 text-blue-400 border-blue-500/20' :
                        notif.type === 'system_alert' ? 'bg-red-500/20 text-red-400 border-red-500/20' :
                        'bg-indigo-500/20 text-indigo-400 border-indigo-500/20'
                      }`}>
                        {notif.type === 'query_portal' ? <MessageSquare className="w-8 h-8" /> : 
                         notif.type === 'system_alert' ? <ShieldAlert className="w-8 h-8" /> : 
                         <Bell className="w-8 h-8" />}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className={`text-[9px] font-black uppercase tracking-[0.2em] ${notif.status === 'unread' ? 'text-indigo-400' : 'text-slate-500'}`}>
                            {notif.type?.replace('_', ' ') || 'Signal'}
                          </span>
                          <span className="w-1 h-1 rounded-full bg-slate-700" />
                          <span className="text-[10px] text-slate-500 font-mono">
                            {notif.createdAt?.toDate?.() ? notif.createdAt.toDate().toLocaleString() : 'Recent'}
                          </span>
                        </div>
                        <h4 className="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors">{notif.subject}</h4>
                        <div className="flex items-center gap-3 text-xs font-medium text-slate-400 mt-1">
                          <span className="text-slate-300">{notif.fromName || 'Anonymous'}</span>
                          {notif.fromEmail && <span className="opacity-60">{notif.fromEmail}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="w-full md:w-1/3 p-6 rounded-3xl bg-black/40 border border-white/5">
                      <p className="text-sm text-slate-400 leading-relaxed font-medium italic">"{notif.message}"</p>
                    </div>

                    <div className="flex flex-col gap-2 w-full md:w-auto">
                      {notif.status === 'unread' && (
                        <>
                          {(notif.type === 'query_portal' || notif.requiresAction) ? (
                            <div className="flex gap-2">
                              <button 
                                onClick={() => handleDecision(notif.id, 'rejected', notif.fromEmail, notif.subject)}
                                className="flex-1 px-4 py-2 rounded-xl bg-red-500/10 text-red-400 text-[10px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-white border border-red-500/20 transition-all"
                              >
                                Reject
                              </button>
                              <button 
                                onClick={() => handleDecision(notif.id, 'approved', notif.fromEmail, notif.subject)}
                                className="flex-1 px-4 py-2 rounded-xl bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500 transition-all shadow-lg"
                              >
                                Approve
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={async () => await updateDoc(doc(db, 'system_notifications', notif.id), { status: 'handled' })}
                              className="w-full px-6 py-3 rounded-2xl bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20"
                            >
                              Acknowledge
                            </button>
                          )}
                        </>
                      )}
                      {notif.status !== 'unread' && (
                        <div className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-white/5 border border-white/5 text-[10px] font-black uppercase tracking-widest text-slate-500">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" /> {notif.status}
                        </div>
                      )}
                      <button 
                         onClick={async () => { if(window.confirm('Delete record?')) await deleteDoc(doc(db, 'system_notifications', notif.id)) }}
                         className="px-6 py-3 rounded-2xl bg-white/5 border border-white/5 text-slate-600 hover:text-red-500 hover:bg-red-500/10 transition-all"
                      >
                         <Trash2 className="w-4 h-4 mx-auto" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeView === 'escalations' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-2xl font-bold text-red-500 border-b border-red-500/10 pb-4">Shield Protocol Escalations</h3>
            <div className="space-y-4">
              {escalations.map(esc => (
                <div key={esc.id} className="p-8 rounded-[40px] bg-red-500/5 border border-red-500/10 flex items-start gap-6 relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-6">
                      <span className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                        esc.urgency === 'critical' ? 'bg-red-600 text-white' : 'bg-white/5 text-slate-500 border-white/10'
                      }`}>
                         {esc.urgency}
                      </span>
                   </div>
                   <div className="w-14 h-14 rounded-2xl bg-red-600/10 flex items-center justify-center text-red-500 flex-shrink-0 animate-pulse">
                      <ShieldAlert className="w-7 h-7" />
                   </div>
                   <div className="space-y-4 flex-1">
                      <div>
                        <h4 className="text-xl font-bold text-white mb-1 uppercase tracking-tight">{esc.subject}</h4>
                        <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Requester: {esc.userEmail} • Target: {esc.targetName}</p>
                      </div>
                      <p className="text-sm text-slate-400 leading-relaxed font-medium bg-black/20 p-6 rounded-3xl border border-white/5 mt-4 italic">"{esc.description}"</p>
                      <div className="flex gap-4 pt-4">
                         <button className="px-8 py-3 rounded-2xl bg-red-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-red-500 transition-all shadow-xl">Contact User</button>
                         <button onClick={async() => await updateDoc(doc(db, 'escalations', esc.id), { status: 'resolved' })} className="px-8 py-3 rounded-2xl bg-emerald-600/10 border border-emerald-500/20 text-emerald-500 font-bold uppercase text-[10px] tracking-widest hover:bg-emerald-600 hover:text-white transition-all">Mark Resolved</button>
                         <button className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 font-bold uppercase text-[10px] tracking-widest">Mediate Conflict</button>
                      </div>
                   </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
