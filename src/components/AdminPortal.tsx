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
  MessageSquare,
  BrainCircuit,
  Sparkles,
  Linkedin,
  Globe
} from 'lucide-react';
import { Palette } from 'lucide-react';
import FigmaConfig from './FigmaConfig';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { analyzeCandidate } from '../services/aiService';
import { 
  collection, 
  query, 
  getDoc,
  getDocs,
  addDoc, 
  serverTimestamp, 
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc,
  limit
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
  const [activeView, setActiveView] = useState<'tasks' | 'access' | 'mentors' | 'escalations' | 'approvals' | 'data_requests' | 'student_apps' | 'notifications' | 'design' | 'recruiter_apps' | 'students'>('tasks');
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [accessRequests, setAccessRequests] = useState<any[]>([]);
  const [mentorApps, setMentorApps] = useState<any[]>([]);
  const [escalations, setEscalations] = useState<any[]>([]);
  const [systemNotifications, setSystemNotifications] = useState<any[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<User[]>([]);
  const [dataRequests, setDataRequests] = useState<any[]>([]);
  const [studentApps, setStudentApps] = useState<any[]>([]);
  const [recruiterApps, setRecruiterApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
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
    // 1. Initial counts fetch
    const fetchCounts = async () => {
      try {
        const collectionsToFetch = [
          'users', 'applications', 'tasks', 'access_requests', 
          'mentor_applications', 'escalations', 'system_notifications', 
          'bulk_data_requests', 'recruiter_applications'
        ];
        
        const safeFetch = async (collName: string) => {
          try {
            const q = query(collection(db, collName), limit(100)); // Limit initial fetch for performance
            return await getDocs(q);
          } catch (e) {
            console.warn(`Failed to fetch ${collName}:`, e);
            return { docs: [] };
          }
        };

        const results = await Promise.all(collectionsToFetch.map(c => safeFetch(c)));
        
        const userList = (results[0].docs || []).map(doc => ({ id: doc.id, ...doc.data() })) as User[];
        setUsers(userList.sort((a, b) => (a.displayName || a.email || '').localeCompare(b.displayName || b.email || '')));
        setPendingApprovals(userList.filter(u => (u.role === 'recruiter' || u.role === 'mentor') && !u.isAuthorized));
        
        setStudentApps((results[1].docs || []).map(d => ({ id: d.id, ...d.data() })));
        setTasks((results[2].docs || []).map(d => ({ id: d.id, ...d.data() })) as Task[]);
        setAccessRequests((results[3].docs || []).map(d => ({ id: d.id, ...d.data() })).filter((r: any) => r.status === 'pending'));
        setMentorApps((results[4].docs || []).map(d => ({ id: d.id, ...d.data() })).filter((a: any) => a.status === 'screening' || a.status === 'pending'));
        setEscalations((results[5].docs || []).map(d => ({ id: d.id, ...d.data() })).filter((e: any) => e.status === 'open' || e.status === 'pending' || e.status === 'active'));
        setSystemNotifications((results[6].docs || []).map(d => ({ id: d.id, ...d.data() })));
        setDataRequests((results[7].docs || []).map(d => ({ id: d.id, ...d.data() })).filter((r: any) => r.status === 'pending'));
        setRecruiterApps((results[8].docs || []).map(d => ({ id: d.id, ...d.data() })).filter((a: any) => a.status === 'pending' || a.status === 'reviewing'));
        
        setLoading(false);
      } catch (err) {
        console.error("Critical error in AdminPortal fetch:", err);
        setLoading(false);
      }
    };

    fetchCounts();
  }, []);

  // 2. Focused Real-time Listeners based on Active View
  useEffect(() => {
    let unsub: (() => void) | null = null;

    const collectionMap: Record<string, string> = {
      'tasks': 'tasks',
      'access': 'access_requests',
      'mentors': 'mentor_applications',
      'escalations': 'escalations',
      'student_apps': 'applications',
      'notifications': 'system_notifications',
      'data_requests': 'bulk_data_requests',
      'recruiter_apps': 'recruiter_applications',
      'students': 'users'
    };

    const targetCollection = collectionMap[activeView];
    if (targetCollection) {
      unsub = onSnapshot(collection(db, targetCollection), (snap) => {
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (activeView === 'students') {
          setUsers(docs as unknown as User[]);
          setPendingApprovals((docs as any).filter((u: any) => (u.role === 'recruiter' || u.role === 'mentor') && !u.isAuthorized));
        } else if (activeView === 'student_apps') {
          setStudentApps(docs.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
        } else if (activeView === 'tasks') {
          setTasks(docs as Task[]);
        } else if (activeView === 'access') {
          setAccessRequests(docs.filter((r: any) => r.status === 'pending'));
        } else if (activeView === 'mentors') {
          setMentorApps(docs.filter((a: any) => a.status === 'screening' || a.status === 'pending'));
        } else if (activeView === 'escalations') {
          setEscalations(docs.filter((e: any) => e.status === 'open' || e.status === 'pending' || e.status === 'active'));
        } else if (activeView === 'notifications') {
          setSystemNotifications(docs.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
        } else if (activeView === 'data_requests') {
          setDataRequests(docs.filter((r: any) => r.status === 'pending'));
        } else if (activeView === 'recruiter_apps') {
          setRecruiterApps(docs.filter((a: any) => a.status === 'pending' || a.status === 'reviewing'));
        }
      }, (err) => {
        if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
          console.warn(`Snapshot for ${targetCollection} failed due to quota.`);
        } else {
          handleFirestoreError(err, OperationType.LIST, targetCollection);
        }
      });
    }

    return () => {
      if (unsub) unsub();
    };
  }, [activeView]);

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

  const handleAIAnalysis = async (app: any) => {
    setAnalyzingId(app.id);
    try {
      const result = await analyzeCandidate(app);
      await updateDoc(doc(db, 'applications', app.id), {
        aiScore: result.score,
        aiReasoning: result.reasoning,
        aiAnalyzedAt: serverTimestamp()
      });
      setNotification({ message: 'AI Sequence Complete: Score generated', type: 'success' });
    } catch (err) {
      console.error("Analysis trigger failed:", err);
      setNotification({ message: 'AI Pulse Error: Neural network unreachable', type: 'error' });
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleRecruiterAction = async (appId: string, status: 'approved' | 'rejected', email: string, userId: string) => {
    try {
      await updateDoc(doc(db, 'recruiter_applications', appId), { status, updatedAt: serverTimestamp() });
      if (status === 'approved') {
        const appSnap = await getDoc(doc(db, 'recruiter_applications', appId));
        const appData = appSnap.exists() ? appSnap.data() : {};
        
        await updateDoc(doc(db, 'users', userId), { 
          role: 'recruiter',
          isAuthorized: true,
          company: appData.companyName || '',
          designation: appData.designation || '',
          linkedin: appData.linkedinProfile || ''
        });
      }
      
      await sendEmail(
        email,
        `RECRUITER APPLICATION STATUS: ${status.toUpperCase()}`,
        `<p>Your recruiter application for Bridgelyn has been <strong>${status}</strong>.</p>`
      );
      setNotification({ message: 'Request submitted successfully', type: 'success' });
    } catch (err) { 
      setNotification({ message: 'Request in queue', type: 'error' });
      console.error(err); 
    }
  };

  const filteredApps = studentApps.filter(app => {
    const searchStr = (app.name + (app.email || '') + (app.college || app.organization || '') + (app.role || '')).toLowerCase();
    return searchStr.includes(searchTerm.toLowerCase());
  });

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
          { label: 'All Students', count: users.filter(u => u.role === 'student').length, icon: Users, color: 'blue', view: 'students' },
          { label: 'Talent Apps', count: studentApps.length, icon: GraduationCap, color: 'blue', view: 'student_apps' },
          { label: 'Recruiters', count: recruiterApps.length, icon: Briefcase, color: 'emerald', view: 'recruiter_apps' },
          { label: 'Mentors', count: mentorApps.length, icon: UserCheck, color: 'blue', view: 'mentors' },
          { label: 'Security', count: accessRequests.length, icon: Lock, color: 'amber', view: 'access' },
          { label: 'Queries', count: systemNotifications.filter(n => n.type === 'query_portal' && n.status === 'unread').length, icon: MessageSquare, color: 'blue', view: 'notifications' },
          { label: 'Alerts', count: systemNotifications.filter(n => n.type !== 'query_portal' && n.status === 'unread').length, icon: Bell, color: 'indigo', view: 'notifications' },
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
        {activeView === 'recruiter_apps' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <h3 className="text-xl md:text-2xl font-bold text-white border-b border-white/5 pb-4">Recruiter Trust Verification</h3>
            {recruiterApps.length === 0 ? <p className="text-slate-500 text-center py-20">No pending recruiter applications.</p> : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {recruiterApps.map(app => (
                  <div key={app.id} className="p-6 md:p-8 rounded-3xl md:rounded-[40px] bg-white/5 border border-white/10 space-y-6 group hover:border-emerald-500/30 transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 md:gap-4">
                        <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                          <Briefcase className="w-5 h-5 md:w-6 md:h-6" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-base md:text-lg leading-none">{app.name}</h4>
                          <p className="text-[9px] md:text-[10px] text-slate-500 font-mono mt-1 break-all">{app.email}</p>
                        </div>
                      </div>
                      <div className="px-2 py-0.5 md:px-3 md:py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[7px] md:text-[8px] font-black uppercase text-emerald-400 tracking-widest">
                        {app.status}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-[7px] md:text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Company</p>
                          <p className="text-xs md:text-sm text-slate-300 font-medium">{app.companyName || 'Not Specified'}</p>
                        </div>
                        <div>
                          <p className="text-[7px] md:text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Designation</p>
                          <p className="text-xs md:text-sm text-slate-300 font-medium">{app.designation || 'Not Specified'}</p>
                        </div>
                      </div>
                      <div className="p-3 md:p-4 rounded-xl md:rounded-2xl bg-black/20 text-[10px] md:text-xs text-slate-400">
                        <p className="font-bold text-emerald-400 mb-1">Goals:</p>
                        "{app.recruitmentGoals}"
                      </div>
                      <div className="flex items-center gap-2">
                        {app.linkedinProfile && (
                          <a href={app.linkedinProfile} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[10px] text-blue-400 hover:underline">
                            <Linkedin className="w-3 h-3" /> Professional Dossier
                          </a>
                        )}
                        {app.website && (
                          <a href={app.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[10px] text-slate-500 hover:underline">
                            <Globe className="w-3 h-3" /> Website
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                      <button 
                        onClick={() => handleRecruiterAction(app.id, 'rejected', app.email, app.uid)} 
                        className="flex-1 py-3 rounded-xl bg-white/5 text-slate-500 font-bold uppercase text-[9px] hover:bg-red-500/10 border border-white/5 transition-all"
                      >
                        Decline
                      </button>
                      <button 
                        onClick={() => handleRecruiterAction(app.id, 'approved', app.email, app.uid)} 
                        className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-black uppercase text-[9px] shadow-xl hover:bg-emerald-500 transition-all"
                      >
                        Validate Recruiter
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'students' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight">Ecosystem Directory: <span className="text-blue-500">Students</span></h3>
              <div className="w-64 relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text"
                  placeholder="Filter users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500/50"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-[32px] border border-white/5 bg-white/5">
              <table className="w-full text-left min-w-[800px]">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Identity</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Email Node</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Major / Role</th>
                    <th className="px-8 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Registry Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.filter(u => u.role === 'student' && (u.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase()))).map(u => (
                    <tr key={u.id} className="hover:bg-white/5 transition-all">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
                             <UserIcon className="w-4 h-4" />
                          </div>
                          <span className="font-bold text-white text-sm">{u.displayName || 'Anonymous'}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <span className="text-xs text-slate-400 font-mono">{u.email}</span>
                      </td>
                      <td className="px-8 py-6">
                        <span className="text-xs text-slate-300 font-medium">{(u as any).collegeName || (u as any).designation || 'Scholar'}</span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <span className="text-[10px] text-slate-500 font-bold">{(u as any).createdAt ? new Date((u as any).createdAt.seconds * 1000).toLocaleDateString() : 'Historical'}</span>
                      </td>
                    </tr>
                  ))}
                  {users.filter(u => u.role === 'student').length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-20 text-center text-slate-600 italic">No students registered in current timeline.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeView === 'student_apps' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
             <div className="flex items-center justify-between">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                   <h3 className="text-xl md:text-3xl font-bold text-white tracking-tight">Candidate Discovery <span className="text-blue-500">Queue</span></h3>
                   <div className="flex items-center gap-3 w-full md:w-auto">
                     <div className="relative flex-1 md:w-64 group">
                       <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                       <input 
                         type="text"
                         placeholder="Search candidates..."
                         value={searchTerm}
                         onChange={(e) => setSearchTerm(e.target.value)}
                         className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all font-medium"
                       />
                     </div>
                     <div className="px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-500 whitespace-nowrap">
                       {filteredApps.length} Pulse Signals
                     </div>
                   </div>
                </div>
             </div>

             {studentApps.length === 0 ? (
               <div className="text-center py-32 bg-white/5 rounded-[40px] border border-dashed border-white/10">
                 <p className="text-slate-500 font-medium">No candidate signals detected in the pipeline.</p>
               </div>
             ) : (
               <div className="overflow-x-auto rounded-[40px] border border-white/10 bg-[#020617]/40 backdrop-blur-3xl shadow-2xl">
                 <table className="w-full text-left border-collapse min-w-[900px]">
                   <thead>
                     <tr className="border-b border-white/10 bg-white/5">
                       <th className="px-10 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Student Profile</th>
                       <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Status</th>
                       <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">AI Score</th>
                       <th className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">AI Feedback</th>
                       <th className="px-10 py-6 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">Actions</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-white/5">
                     {filteredApps.map(app => (
                       <tr key={app.id} className="group hover:bg-white/5 transition-all">
                         <td className="px-10 py-8">
                           <div className="flex items-center gap-4">
                             <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:bg-blue-600/20 transition-all border border-blue-500/20">
                               {app.type === 'Student' ? <GraduationCap className="w-6 h-6" /> : <Briefcase className="w-6 h-6" />}
                             </div>
                             <div>
                               <p className="font-bold text-white text-lg leading-tight mb-1">{app.name}</p>
                               <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none">
                                 {app.college || app.organization || 'Independent'} • {app.role || 'General'}
                               </p>
                             </div>
                           </div>
                         </td>
                         <td className="px-8 py-8">
                           <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                             app.status === 'pending' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                             app.status === 'reviewed' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                             'bg-slate-500/10 text-slate-500 border-slate-500/20'
                           }`}>
                             {app.status || 'PENDING'}
                           </span>
                         </td>
                         <td className="px-8 py-8">
                            <div className="flex items-center gap-3">
                              {analyzingId === app.id ? (
                                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                                  <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                                </div>
                              ) : (
                                <button 
                                  onClick={() => handleAIAnalysis(app)}
                                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm border transition-all ${
                                    app.aiScore >= 80 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-lg shadow-emerald-500/5' :
                                    app.aiScore >= 60 ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
                                    app.aiScore ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
                                    'bg-white/5 border-white/10 text-slate-500 hover:border-indigo-500/50 hover:bg-indigo-500/10 hover:text-indigo-400'
                                  }`}
                                >
                                  {app.aiScore ? `${app.aiScore}%` : <Sparkles className="w-5 h-5" />}
                                </button>
                              )}
                            </div>
                         </td>
                         <td className="px-8 py-8">
                           <div className="max-w-[280px]">
                              <p className="text-xs text-slate-400 font-medium italic line-clamp-2 group-hover:line-clamp-none transition-all">
                                {app.aiReasoning || 'No feedback available'}
                              </p>
                           </div>
                         </td>
                         <td className="px-10 py-8 text-right">
                           <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                              <button 
                                onClick={async () => { await updateDoc(doc(db, 'applications', app.id), { status: 'reviewed', updatedAt: serverTimestamp() }); setNotification({ message: 'Candidate Verified', type: 'success' }) }}
                                className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all shadow-lg shadow-emerald-500/10"
                                title="Approve Verification"
                              >
                                <CheckCircle2 className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={async () => { if(window.confirm('Mark as Rejected?')) await updateDoc(doc(db, 'applications', app.id), { status: 'rejected', updatedAt: serverTimestamp() }) }}
                                className="p-3 rounded-2xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-lg shadow-red-500/10"
                                title="Block Signal"
                              >
                                <XCircle className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={async () => { if(window.confirm('Permanently Erase Record?')) await deleteDoc(doc(db, 'applications', app.id)) }}
                                className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:bg-red-900/50 hover:text-white transition-all"
                                title="Wipe Trace"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                              <button 
                                className="p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:bg-blue-600 hover:text-white transition-all"
                                title="Open Intelligence dossier"
                              >
                                <ExternalLink className="w-5 h-5" />
                              </button>
                           </div>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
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
