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
import { Palette } from 'lucide-react';
import FigmaConfig from './FigmaConfig';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { 
  collection, 
  query, 
  getDoc,
  addDoc, 
  serverTimestamp, 
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc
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
  const [activeView, setActiveView] = useState<'tasks' | 'access' | 'mentors' | 'escalations' | 'approvals' | 'data_requests' | 'student_apps' | 'notifications' | 'design'>('tasks');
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
    // 1. Fetch Users & Approvals with diagnostics
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      const userList = snap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as User[];
      setUsers(userList.sort((a, b) => (a.displayName || a.email || '').localeCompare(b.displayName || b.email || '')));
      const pending = userList.filter(u => (u.role === 'recruiter' || u.role === 'mentor') && !u.isAuthorized);
      setPendingApprovals(pending);
      console.log("DIAGNOSTIC: Users Count:", userList.length);
      console.log("DIAGNOSTIC: Pending Inductions:", pending.length, pending.map(u => u.email));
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

    const unsubAccess = onSnapshot(collection(db, 'access_requests'), (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setAccessRequests(docs.filter((r: any) => r.status === 'pending'));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'access_requests'));

    const unsubMentors = onSnapshot(collection(db, 'mentor_applications'), (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMentorApps(docs.filter((a: any) => a.status === 'screening' || a.status === 'pending'));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'mentor_applications'));

    const unsubEscalations = onSnapshot(collection(db, 'escalations'), (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Added 'open' status to filtering core for real-time reflection
      setEscalations(docs.filter((e: any) => e.status === 'open' || e.status === 'pending' || e.status === 'active').sort((a: any, b: any) => {
        const tA = a.createdAt?.seconds || 0;
        const tB = b.createdAt?.seconds || 0;
        return tB - tA;
      }));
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

    const unsubDataRequests = onSnapshot(collection(db, 'bulk_data_requests'), (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setDataRequests(docs.filter((r: any) => r.status === 'pending'));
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

      setNotification({ message: 'Task deployed successfully', type: 'success' });
      setNewTask({ title: '', description: '', userId: '', dueDate: '', type: 'student' });
    } catch (err: any) { 
      setNotification({ 
        message: `Deployment failed: ${err.message}`, 
        type: 'error' 
      });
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
        `<div style="font-family: sans-serif; padding: 20px;">
           <h2 style="color: ${decision === 'approved' ? '#10b981' : '#ef4444'};">Request ${decision.toUpperCase()}</h2>
           <p>The Bridgelyn Governance Team has reviewed your request: <strong>${subject}</strong></p>
           <p>Outcome: <strong>${decision.toUpperCase()}</strong></p>
         </div>`
      );
      setNotification({ message: `Request ${decision}`, type: 'success' });
    } catch (err) {
      console.error(err);
      setNotification({ message: 'Decision failed', type: 'error' });
    }
  };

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
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-6">
        {[
          { label: 'Inductions', count: pendingApprovals.length, icon: UserIcon, color: 'emerald', view: 'approvals' },
          { label: 'Talent Apps', count: studentApps.length, icon: GraduationCap, color: 'blue', view: 'student_apps' },
          { label: 'Security', count: accessRequests.length, icon: Lock, color: 'amber', view: 'access' },
          { label: 'Queries', count: systemNotifications.filter(n => n.type === 'query_portal' && n.status === 'unread').length, icon: MessageSquare, color: 'blue', view: 'notifications' },
          { label: 'Alerts', count: systemNotifications.filter(n => n.type !== 'query_portal' && n.status === 'unread').length, icon: Bell, color: 'indigo', view: 'notifications' },
          { label: 'Mentors', count: mentorApps.length, icon: UserCheck, color: 'blue', view: 'mentors' },
          { label: 'Shield', count: escalations.length, icon: ShieldAlert, color: 'red', view: 'escalations' },
          { label: 'Data', count: dataRequests.length, icon: Zap, color: 'indigo', view: 'data_requests' },
          { label: 'Figma', count: 'SYS', icon: Palette, color: 'slate', view: 'design' }
        ].map(stat => (
          <button 
            key={stat.view}
            onClick={() => setActiveView(stat.view as any)}
            className={`p-4 md:p-8 rounded-2xl md:rounded-[40px] text-left transition-all border-b-2 md:border-b-4 ${
              activeView === stat.view ? `bg-${stat.color}-500/10 border-${stat.color}-500 shadow-xl` : 'bg-white/5 border-transparent opacity-60 hover:opacity-100'
            }`}
          >
            <div className={`w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-2xl bg-${stat.color}-500/20 flex items-center justify-center text-${stat.color}-500 mb-3 md:mb-6`}>
              <stat.icon className="w-4 h-4 md:w-6 md:h-6" />
            </div>
            <div className="text-xl md:text-3xl font-bold text-white mb-1">{stat.count}</div>
            <div className="text-[8px] md:text-[10px] font-black uppercase text-slate-500 tracking-widest leading-tight">{stat.label}</div>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeView === 'approvals' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-xl md:text-2xl font-bold text-white border-b border-white/5 pb-4">Professional Onboarding Queue</h3>
            {pendingApprovals.length === 0 ? <p className="text-slate-500 text-center py-20">No pending inductions.</p> : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                 {pendingApprovals.map(u => (
                  <div key={u.id} className="p-6 md:p-8 rounded-3xl md:rounded-[40px] bg-white/5 border border-white/10 space-y-6 group">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-2xl flex items-center justify-center ${u.role === 'recruiter' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}>
                            {u.role === 'recruiter' ? <Briefcase className="w-5 h-5 md:w-6 md:h-6" /> : <UserCheck className="w-5 h-5 md:w-6 md:h-6" />}
                          </div>
                          <div>
                            <div className={`text-[7px] md:text-[8px] font-black uppercase tracking-widest ${u.role === 'recruiter' ? 'text-emerald-500' : 'text-blue-500'}`}>
                              New {u.role?.toUpperCase()} Node
                            </div>
                            <h4 className="font-bold text-white text-sm leading-none mt-1">{u.displayName || 'System User'}</h4>
                            <p className="text-[9px] md:text-[10px] text-slate-500 mt-1 font-mono break-all">{u.email}</p>
                          </div>
                        </div>
                     </div>
                     <div className="flex flex-col sm:flex-row gap-3">
                        <button onClick={async () => { if (window.confirm('Reject?')) await deleteDoc(doc(db, 'users', u.id)) }} className="flex-1 py-3 rounded-xl bg-white/5 text-slate-400 font-bold uppercase text-[9px] hover:bg-red-500/10 border border-white/5 transition-all">Reject</button>
                        <button 
                          onClick={async () => { 
                            try {
                              await updateDoc(doc(db, 'users', u.id), { isAuthorized: true }); 
                              setNotification({ message: `Access granted to ${u.displayName || u.email}`, type: 'success' });
                            } catch (err) {
                              setNotification({ message: 'Approval failed', type: 'error' });
                            }
                          }} 
                          className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-black uppercase text-[9px] shadow-xl hover:scale-[1.02] active:scale-95 transition-all"
                        >
                          Approve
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
             <h3 className="text-xl md:text-2xl font-bold text-white border-b border-white/5 pb-4">Matrix Discovery Queue</h3>
             {studentApps.length === 0 ? <p className="text-slate-500 text-center py-20">Zero signals in pipeline.</p> : (
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                 {studentApps.map(app => (
                    <div key={app.id} className="p-6 md:p-8 rounded-3xl md:rounded-[40px] bg-slate-900 border border-white/10 space-y-6 group hover:border-blue-500/30 transition-all relative overflow-hidden">
                       <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl -z-10" />
                       
                       {/* AI Data Layer */}
                       <div className="absolute top-4 right-4 md:top-6 md:right-6">
                          <div className={`p-2 md:p-3 rounded-xl md:rounded-2xl border border-white/10 bg-black/40 backdrop-blur-md text-center ${
                            (app.aiScore || 0) >= 85 ? 'text-emerald-400' : 
                            (app.aiScore || 0) >= 70 ? 'text-blue-400' : 'text-amber-400'
                          }`}>
                            <p className="text-[6px] md:text-[7px] font-black uppercase tracking-[0.2em] mb-0.5 md:mb-1 opacity-60">AI Sync</p>
                            <p className="text-sm md:text-lg font-black">{app.aiScore || '??'}%</p>
                          </div>
                       </div>

                       <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 md:gap-4">
                            <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20">
                              {app.type === 'Student' ? <GraduationCap className="w-6 h-6 md:w-7 md:h-7" /> : <Briefcase className="w-6 h-6 md:w-7 md:h-7" />}
                            </div>
                            <div>
                              <div className="text-[7px] md:text-[8px] font-black text-blue-500 uppercase tracking-widest">{app.type} Application</div>
                              <h4 className="text-lg md:text-xl font-bold text-white mt-0.5">{app.name}</h4>
                              <p className="text-[9px] md:text-[10px] text-slate-500 font-mono italic break-all">{app.email}</p>
                            </div>
                          </div>
                       </div>
                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                             <p className="text-[7px] md:text-[8px] font-bold text-slate-500 uppercase tracking-wider">Institution / Organism</p>
                             <p className="text-xs text-slate-300 font-medium">{app.college || app.organization || 'N/A'}</p>
                          </div>
                          <div className="space-y-1">
                             <p className="text-[7px] md:text-[8px] font-bold text-slate-500 uppercase tracking-wider">Target Role</p>
                             <p className="text-xs text-slate-300 font-medium">{app.role || 'N/A'}</p>
                          </div>
                       </div>
                       {app.aiReasoning && (
                         <div className="p-3 md:p-4 rounded-xl md:rounded-2xl bg-indigo-500/5 border border-indigo-500/10 text-[9px] md:text-[10px] text-slate-400 italic">
                            AI Reasoning: {app.aiReasoning}
                         </div>
                       )}
                       <div className="flex flex-col sm:flex-row gap-3">
                          <button onClick={async () => { if(window.confirm('Archive?')) await deleteDoc(doc(db, 'applications', app.id)) }} className="flex-1 py-3 md:py-4 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 text-slate-500 font-bold uppercase text-[9px] hover:bg-red-500/10 transition-all">Archive</button>
                          <button onClick={async () => { await updateDoc(doc(db, 'applications', app.id), { status: 'reviewed', updatedAt: serverTimestamp() }); setNotification({ message: 'Reviewed', type: 'success' }) }} className="flex-1 py-3 md:py-4 rounded-xl md:rounded-2xl bg-blue-600 text-white font-black uppercase text-[9px] shadow-xl hover:bg-blue-500 transition-all">Mark Reviewed</button>
                       </div>
                    </div>
                 ))}
               </div>
             )}
          </motion.div>
        )}

        {activeView === 'mentors' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-xl md:text-2xl font-bold text-white border-b border-white/5 pb-4">Mentor Application Screening</h3>
            {mentorApps.length === 0 ? <p className="text-slate-500 text-center py-20">No mentor applications currently in screening.</p> : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {mentorApps.map(app => (
                  <div key={app.id} className="p-6 md:p-8 rounded-3xl md:rounded-[40px] bg-white/5 border border-white/10 space-y-6 group hover:border-blue-500/30 transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 md:gap-4">
                        <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                          <UserCheck className="w-5 h-5 md:w-6 md:h-6" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-base md:text-lg leading-none">{app.name}</h4>
                          <p className="text-[9px] md:text-[10px] text-slate-500 font-mono mt-1 break-all">{app.email}</p>
                        </div>
                      </div>
                      <div className="px-2 py-0.5 md:px-3 md:py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-[7px] md:text-[8px] font-black uppercase text-blue-400 tracking-widest">
                        {app.status}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[7px] md:text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Company</p>
                          <p className="text-xs md:text-sm text-slate-300 font-medium">{app.company || 'Not Specified'}</p>
                        </div>
                        <div>
                          <p className="text-[7px] md:text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Expertise</p>
                          <div className="flex flex-wrap gap-1">
                            {app.expertise?.slice(0, 2).map((exp: string) => (
                              <span key={exp} className="text-[8px] md:text-[9px] bg-white/5 px-2 py-0.5 rounded border border-white/5">{exp}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="p-3 md:p-4 rounded-xl md:rounded-2xl bg-black/20 text-[10px] md:text-xs text-slate-400 italic">
                        "{app.reason?.substring(0, 80)}..."
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                      <button 
                        onClick={() => handleMentorAction(app.id, 'rejected', app.email, app.uid)} 
                        className="flex-1 py-3 rounded-xl bg-white/5 text-slate-500 font-bold uppercase text-[9px] hover:bg-red-500/10 border border-white/5 transition-all"
                      >
                        Reject
                      </button>
                      <button 
                        onClick={() => handleMentorAction(app.id, 'approved', app.email, app.uid)} 
                        className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-black uppercase text-[9px] shadow-xl hover:bg-blue-500 transition-all"
                      >
                        Approve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'tasks' && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-12">
            <div className="lg:col-span-1">
               <div className="p-6 md:p-8 rounded-3xl md:rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl space-y-6 shadow-2xl">
                  <h3 className="text-lg md:text-xl font-bold text-white flex items-center gap-3">
                    <Plus className="w-5 h-5 text-indigo-400" /> New Assignment
                  </h3>
                  <form onSubmit={handleCreateTask} className="space-y-4 md:space-y-6">
                     <div className="space-y-2">
                        <label className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Target Node</label>
                        <select 
                          className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white text-sm outline-none appearance-none focus:ring-2 focus:ring-indigo-500/50"
                          value={newTask.userId}
                          onChange={(e) => setNewTask(p => ({ ...p, userId: e.target.value }))}
                        >
                          <option value="" className="bg-slate-900">Select...</option>
                          {users.sort((a,b) => (a.role||'').localeCompare(b.role||'')).map(u => (
                            <option key={u.id} value={u.id} className="bg-slate-900">
                              {u.displayName || u.email} [{u.role?.toUpperCase() || 'STUDENT'}]
                            </option>
                          ))}
                        </select>
                     </div>
                     <div className="space-y-2">
                        <label className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Assignment Identifier</label>
                        <input placeholder="Title" className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500/50" value={newTask.title} onChange={(e) => setNewTask(p => ({ ...p, title: e.target.value }))} />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] px-2">Operational Bounds</label>
                        <textarea placeholder="Instructions..." className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white text-sm outline-none h-24 resize-none focus:ring-2 focus:ring-indigo-500/50" value={newTask.description} onChange={(e) => setNewTask(p => ({ ...p, description: e.target.value }))} />
                     </div>
                     <button type="submit" disabled={submitting} className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] shadow-xl disabled:opacity-50">
                       {submitting ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Deploy Signal'}
                     </button>
                  </form>
               </div>
            </div>
            <div className="lg:col-span-2 space-y-4">
              {tasks.map(task => (
                <div key={task.id} className="p-6 rounded-[32px] bg-white/5 border border-white/10 flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400"><Target className="w-5 h-5" /></div>
                    <div>
                      <h4 className="font-bold text-white text-sm">{task.title}</h4>
                      <p className="text-[10px] text-slate-500">{task.userName} • {task.status}</p>
                    </div>
                  </div>
                  <button onClick={async() => { if(window.confirm('Delete?')) await deleteDoc(doc(db, 'tasks', task.id)) }} className="p-2 text-slate-600 hover:text-red-500 opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeView === 'access' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-xl md:text-2xl font-bold text-white border-b border-white/5 pb-4">Security Access Matrix</h3>
            {accessRequests.length === 0 ? <p className="text-slate-500 text-center py-20">No pending access requests.</p> : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {accessRequests.map(req => (
                  <div key={req.id} className="p-6 md:p-8 rounded-3xl md:rounded-[40px] bg-white/5 border border-white/10 space-y-6 group">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/10">
                            <Lock className="w-5 h-5 md:w-6 md:h-6" />
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-base md:text-lg leading-none">{req.name}</h4>
                            <p className="text-[9px] md:text-[10px] text-slate-500 font-mono italic mt-1 break-all">{req.email}</p>
                          </div>
                        </div>
                     </div>
                     <div className="p-4 md:p-5 rounded-2xl md:rounded-3xl bg-black/40 border border-white/5 space-y-2">
                        <p className="text-[7px] md:text-[8px] font-black text-slate-500 uppercase tracking-widest">Access Signal</p>
                        <p className="text-xs md:text-sm text-slate-300 italic">"{req.reason}"</p>
                     </div>
                     <div className="flex flex-col sm:flex-row gap-3">
                        <button onClick={() => handleAccessAction(req.id, 'rejected', req.email)} className="flex-1 py-3 md:py-4 rounded-xl md:rounded-2xl bg-white/5 text-slate-500 font-bold uppercase text-[9px] hover:bg-red-500/10 border border-white/5 transition-all">Deny</button>
                        <button onClick={() => handleAccessAction(req.id, 'approved', req.email)} className="flex-1 py-3 md:py-4 rounded-xl md:rounded-2xl bg-amber-500 text-black font-black uppercase text-[9px] shadow-xl hover:bg-amber-400 transition-all">Authorize</button>
                     </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'data_requests' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-xl md:text-2xl font-bold text-white border-b border-white/5 pb-4">Bulk Data Retrieval Pipeline</h3>
            {dataRequests.length === 0 ? <p className="text-slate-500 text-center py-20">No pending data signals.</p> : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {dataRequests.map(req => (
                  <div key={req.id} className="p-6 md:p-8 rounded-3xl md:rounded-[40px] bg-white/5 border border-white/10 space-y-6 group">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 md:gap-4">
                          <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                            <Zap className="w-5 h-5 md:w-6 md:h-6" />
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-sm md:text-lg break-all">{req.requestedByEmail}</h4>
                            <p className="text-[7px] md:text-[8px] text-slate-500 uppercase tracking-widest font-black mt-1">Entity: {req.requestType}</p>
                          </div>
                        </div>
                     </div>
                     <div className="flex flex-col sm:flex-row gap-3">
                        <button onClick={async () => await updateDoc(doc(db, 'bulk_data_requests', req.id), { status: 'rejected' })} className="flex-1 py-3 rounded-xl bg-white/5 text-slate-500 font-bold uppercase text-[9px] border border-white/5">Halt</button>
                        <button onClick={async () => await updateDoc(doc(db, 'bulk_data_requests', req.id), { status: 'approved' })} className="flex-1 py-3 rounded-xl bg-indigo-600 text-white font-black uppercase text-[9px] shadow-xl">Process</button>
                     </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'design' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <FigmaConfig />
          </motion.div>
        )}

        {activeView === 'notifications' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-xl md:text-2xl font-bold text-white border-b border-white/5 pb-4">Central Intelligence Feed</h3>
            <div className="grid grid-cols-1 gap-4 md:gap-6">
              {systemNotifications.map(notif => (
                <div key={notif.id} className={`p-6 md:p-8 rounded-3xl md:rounded-[40px] border transition-all relative overflow-hidden group ${notif.status === 'unread' ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-white/5 border-white/10 opacity-70'}`}>
                  <div className="flex flex-col md:flex-row gap-4 md:gap-8 md:items-center">
                    <div className="flex items-center gap-4 md:gap-6 flex-1">
                      <div className={`w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-3xl flex items-center justify-center border ${notif.type === 'query_portal' ? 'bg-blue-500/20 text-blue-400' : 'bg-indigo-500/20 text-indigo-400'}`}>
                        {notif.type === 'query_portal' ? <MessageSquare className="w-6 h-6 md:w-8 md:h-8" /> : <Bell className="w-6 h-6 md:w-8 md:h-8" />}
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-lg md:text-xl font-bold text-white leading-tight">{notif.subject}</h4>
                        <p className="text-[8px] md:text-[10px] text-slate-500 tracking-widest uppercase font-black break-all">{notif.fromEmail} • {notif.type}</p>
                        <p className="text-xs md:text-sm text-slate-400 italic">"{notif.message}"</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                       {notif.status === 'unread' && <button onClick={async () => await updateDoc(doc(db, 'system_notifications', notif.id), { status: 'handled' })} className="px-4 md:px-6 py-2.5 md:py-3 rounded-xl md:rounded-2xl bg-indigo-600 text-white text-[9px] md:text-[10px] font-black uppercase tracking-widest hover:bg-indigo-500">Solve</button>}
                       <button onClick={async () => { if(window.confirm('Clear?')) await deleteDoc(doc(db, 'system_notifications', notif.id)) }} className="p-2.5 md:p-3 rounded-xl md:rounded-2xl bg-white/5 text-slate-600 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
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
                <div key={esc.id} className="p-8 rounded-[40px] bg-red-500/5 border border-red-500/10 space-y-4">
                   <div className="flex items-center justify-between">
                     <h4 className="text-xl font-bold text-white uppercase tracking-tight">{esc.subject}</h4>
                     <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${esc.urgency === 'critical' ? 'bg-red-600 text-white' : 'bg-white/5 text-slate-500'}`}>{esc.urgency}</span>
                   </div>
                   <p className="text-sm text-slate-400 font-medium bg-black/20 p-6 rounded-3xl italic">"{esc.description}"</p>
                   <div className="flex gap-3">
                      <button onClick={async() => await updateDoc(doc(db, 'escalations', esc.id), { status: 'resolved' })} className="px-8 py-3 rounded-2xl bg-emerald-600 text-white font-bold uppercase text-[10px] tracking-widest shadow-xl">Resolve System</button>
                      <div className="text-[10px] text-slate-500 font-mono self-center ml-auto">UID: {esc.userEmail} Target: {esc.targetName || 'Global'}</div>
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
