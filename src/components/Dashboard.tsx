import React, { useState, useEffect } from 'react';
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
  User as UserIcon,
  Trophy,
  Lock as LockIcon,
  Briefcase,
  Shield,
  Rocket,
  ShieldAlert,
  Award,
  ListTodo,
  FileText,
  ArrowRightLeft,
  Calendar,
  UserCheck,
  ArrowRight,
  Sparkles,
  MessageSquare
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, orderBy, limit, doc, updateDoc, deleteDoc, onSnapshot, where, serverTimestamp, setDoc } from 'firebase/firestore';
import { useCollection } from 'react-firebase-hooks/firestore';
import ProfileForm from './ProfileForm';
import Leaderboard from './Leaderboard';
import { awardXP, XP_VALUES, BADGES } from '../services/gamification';
import RecruiterDashboard from './RecruiterDashboard';
import MentorDashboard from './MentorDashboard';
import MentorMatching from './MentorMatching';
import InitiativesHub from './InitiativesHub';
import EventParticipation from './EventParticipation';
import EscalationSystem from './EscalationSystem';
import MentorOnboarding from './MentorOnboarding';
import AdminPortal from './AdminPortal';
import MyTasks from './MyTasks';
import MyApplications from './MyApplications';
import MentorDirectory from './MentorDirectory';
import MentorScheduleManager from './MentorScheduleManager';
import QueryPortal from './QueryPortal';
import { ErrorBoundary } from './ErrorBoundary';
import { Notification, NotificationType } from './Notification';

import RecruiterOnboarding from './RecruiterOnboarding';
import CommunityFeed from './CommunityFeed';
import BridgelynChat from './BridgelynChat';
import GoogleKeepNotes from './GoogleKeepNotes';
import GoogleCalendar from './GoogleCalendar';
import GoogleChat from './GoogleChat';

import { useUser } from '../contexts/UserContext';

export default function Dashboard({ onBack, userRole, onViewShowcase, user, applicationStatus }: { 
  onBack: () => void, 
  userRole: string | null,
  onViewShowcase: (uid: string) => void,
  user: any,
  applicationStatus: 'pending' | 'reviewing' | 'approved' | 'rejected' | null
}) {
  const { 
    userData: contextUserData, 
    isSpecialAdmin, 
    isAdminRole,
    isQuotaExceeded
  } = useUser();

  const isAdmin = isAdminRole;
  const isRecruiter = userRole === 'recruiter' || userRole === 'company';
  const [searchTerm, setSearchTerm] = useState('');
  const [authorizingId, setAuthorizingId] = useState<string | null>(null);
  const [systemNotification, setSystemNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  React.useEffect(() => {
    // Check for authorization URL parameter
    const params = new URLSearchParams(window.location.search);
    const authId = params.get('authorize');
    if (authId && isSpecialAdmin) {
      setAuthorizingId(authId);
    }
  }, [isSpecialAdmin]);

  const handleAuthorizeRecruiter = async (id: string) => {
    try {
      await updateDoc(doc(db, 'users', id), {
        isAuthorized: true
      });
      setSystemNotification({ message: 'Request submitted successfully', type: 'success' });
      setAuthorizingId(null);
      // Remove param from URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (err) {
      console.error("Authorization failed:", err);
    }
  };

  const [activeTab, setActiveTab] = useState<string>('');
  const initialRoleSet = React.useRef(false);
  const [userXP, setUserXP] = useState<any>(null);
  const userData = contextUserData;

  React.useEffect(() => {
    if (!userRole) return;
    
    // Only set default tab if it hasn't been set yet
    if (!initialRoleSet.current || !activeTab) {
      if (isSpecialAdmin) setActiveTab('admin_portal');
      else if (isRecruiter) setActiveTab('recruiter_explorer');
      else if (userRole === 'mentor') setActiveTab('mentor_dashboard');
      else if (isAdmin) setActiveTab('applications');
      else setActiveTab('tasks');
      initialRoleSet.current = true;
    }
  }, [userRole, isSpecialAdmin, isAdmin]);

  React.useEffect(() => {
    if (!user) return;

    const unsubXP = onSnapshot(doc(db, 'gamification', user.uid), (snap) => {
      if (snap.exists()) {
        setUserXP(snap.data());
      }
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("Gamification data snapshot failed due to quota.");
      } else {
        handleFirestoreError(err, OperationType.GET, `gamification/${user.uid}`);
      }
    });

    // Award daily usage XP
    const lastSession = localStorage.getItem('last_session_xp');
    const today = new Date().toDateString();
    if (lastSession !== today) {
      handleAwardXP(user.uid, XP_VALUES.DAILY_USAGE, 'Daily Reward');
      localStorage.setItem('last_session_xp', today);
    }

    return () => {
      unsubXP();
    };
  }, [user]);

  React.useEffect(() => {
    const handleTriggerAdmin = () => setActiveTab('admin_portal');
    window.addEventListener('trigger-admin-portal', handleTriggerAdmin);
    return () => window.removeEventListener('trigger-admin-portal', handleTriggerAdmin);
  }, []);

  const [notification, setNotification] = useState<{ type: 'level' | 'badge', value: any } | null>(null);
  const [pendingTasksCount, setPendingTasksCount] = useState(0);

  // Online status is handled globally in App.tsx to cover all views/routes

  const handleAwardXP = async (uid: string, amount: number, reason: string) => {
    const result = await awardXP(uid, amount, reason);
    if (result.levelUp) {
      setNotification({ type: 'level', value: result.newLevel });
    } else if (result.badgeAwarded) {
      setNotification({ type: 'badge', value: result.badgeAwarded });
    }
  };

  const applicationsQuery = React.useMemo(() => {
    if (!user) return null;
    if (isAdmin) {
      return query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(50));
    } else {
      return query(collection(db, 'applications'), where('uid', '==', user.uid));
    }
  }, [user, isAdmin]);

  const [applicationsValue, loading, error] = useCollection(applicationsQuery);

  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);

  const applications = React.useMemo(() => {
    const apps = applicationsValue?.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) || [];
    // Sort clientside to be safe and consistent
    return apps.sort((a, b) => {
      const timeA = (a as any).createdAt?.seconds || 0;
      const timeB = (b as any).createdAt?.seconds || 0;
      return timeB - timeA;
    });
  }, [applicationsValue]);

  const filteredApplications = React.useMemo(() => applications.filter(app => 
    (app as any).name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (app as any).college?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (app as any).organization?.toLowerCase().includes(searchTerm.toLowerCase())
  ), [applications, searchTerm]);

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'applications', id), {
        status: newStatus
      });
      setSystemNotification({ 
        message: `Application marked as ${newStatus}`, 
        type: newStatus === 'Selected' ? 'success' : 'info' 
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

  const stats = React.useMemo(() => ({
    total: applications.length,
    selected: applications.filter(a => (a as any).status === 'Selected').length,
    pending: applications.filter(a => (a as any).status === 'pending').length
  }), [applications]);

  const canDelete = userRole === 'admin' || userRole === 'super_admin';

  return (
    <div className="min-h-screen bg-black text-zinc-200 font-sans">
      <AnimatePresence>
        {systemNotification && (
          <Notification 
            message={systemNotification.message}
            type={systemNotification.type}
            onClose={() => setSystemNotification(null)}
          />
        )}
      </AnimatePresence>
      {/* Gamification Notifications */}
      <AnimatePresence>
        {notification && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.5, opacity: 0, rotate: -10 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.5, opacity: 0, rotate: 10 }}
              className="bg-zinc-900 border-4 border-blue-600 rounded-[48px] p-12 text-center space-y-8 relative overflow-hidden shadow-[0_0_100px_rgba(37,99,235,0.3)]"
            >
              <div className="absolute top-0 left-0 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
              
              <div className="relative z-10">
                <div className="w-32 h-32 rounded-3xl bg-blue-600 flex items-center justify-center mx-auto shadow-2xl animate-bounce mb-8">
                  {notification.type === 'level' ? (
                    <Trophy className="w-16 h-16 text-white" />
                  ) : (
                    <Award className="w-16 h-16 text-white" />
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-4xl font-black text-white uppercase tracking-tighter italic">
                    {notification.type === 'level' ? 'System Evolution!' : 'Commendation Target!'}
                  </h3>
                  <p className="text-blue-400 font-black uppercase tracking-[0.3em] text-xs">
                    {notification.type === 'level' ? 'Level Increased' : 'New Badge Unlocked'}
                  </p>
                </div>

                <div className="py-8">
                  {notification.type === 'level' ? (
                    <div className="text-8xl font-black text-white shadow-sm">L{notification.value}</div>
                  ) : (
                    <div className="space-y-2">
                      <div className="text-2xl font-bold text-white mb-2">
                        {BADGES[notification.value as keyof typeof BADGES]?.title || notification.value}
                      </div>
                      <p className="text-slate-400 text-sm max-w-xs mx-auto italic">
                        "{BADGES[notification.value as keyof typeof BADGES]?.description}"
                      </p>
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => setNotification(null)}
                  className="w-full py-5 rounded-3xl bg-white text-zinc-950 font-black uppercase tracking-widest text-[10px] hover:scale-105 active:scale-95 transition-all shadow-xl"
                >
                  Continue Build
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <header className="sticky top-9 z-30 bg-black/80 backdrop-blur-xl border-b border-white/5 px-4 md:px-8 py-3 md:py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div className="flex items-center gap-3 md:gap-6">
            <button onClick={onBack} className="p-2 md:p-3 hover:bg-white/5 rounded-xl md:rounded-2xl transition-all border border-white/5 group flex-shrink-0">
              <ArrowLeft className="w-5 h-5 md:w-6 md:h-6 text-slate-400 group-hover:text-white transition-colors" />
            </button>
            <div className="flex items-center gap-4">
              <div className="relative group cursor-help">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center p-0.5 shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
                  <div className="w-full h-full rounded-[14px] bg-zinc-950 flex items-center justify-center overflow-hidden">
                    <img 
                      src={`https://api.dicebear.com/7.x/adventurer/svg?seed=${user?.email || 'guest'}&backgroundColor=b6e3f4,c0aede,d1d4f9`} 
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 md:w-4 md:h-4 bg-emerald-500 border-2 border-zinc-950 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <h1 className="text-sm md:text-lg font-black text-white tracking-tight font-display line-clamp-1 uppercase">
                    Welcome, {userData?.firstName || user?.email?.split('@')[0] || 'Member'}
                  </h1>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-blue-500 animate-pulse" />
                  <span className="text-[8px] md:text-[10px] font-black text-blue-400 uppercase tracking-widest">{(userData?.role || userRole)?.replace('_', ' ')} System Active</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto overflow-hidden">
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 gap-1 overflow-x-auto scrollbar-hide scroll-smooth flex-1 md:flex-initial pb-2">
              <div className="flex gap-1.5 min-w-max px-2">
                {userRole === 'mentor' && (
                  <button 
                    onClick={() => setActiveTab('mentor_dashboard')}
                    className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'mentor_dashboard' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    <Briefcase className="w-3 h-3 inline mr-1" /> Dashboard
                  </button>
                )}
                {userRole === 'mentor' && (
                  <button 
                    onClick={() => setActiveTab('applications')}
                    className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'applications' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    Student Requests
                  </button>
                )}
                {(userRole === 'student' || userRole === 'mentor' || isRecruiter || isSpecialAdmin) && (
                  <button 
                    onClick={() => setActiveTab('tasks')}
                    className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-1 ${activeTab === 'tasks' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    <ListTodo className="w-3 h-3 inline" /> 
                    {userRole === 'student' ? 'Student Dash' : 'Tasks'}
                    {pendingTasksCount > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[8px] animate-pulse">
                        {pendingTasksCount}
                      </span>
                    )}
                  </button>
                )}
                {userRole === 'student' && (
                  <button 
                    onClick={() => setActiveTab('my_applications')}
                    className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'my_applications' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    <FileText className="w-3 h-3 inline mr-1" /> My Apps
                  </button>
                )}
                {isRecruiter && (
                  <button 
                    onClick={() => setActiveTab('recruiter_explorer')}
                    className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'recruiter_explorer' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    Intelligence Node
                  </button>
                )}
                <button 
                  onClick={() => setActiveTab('community_feed')}
                  className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-1 ${activeTab === 'community_feed' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  <Sparkles className="w-3 h-3 text-amber-400 group-hover:scale-110" /> Community Feed
                </button>
                <button 
                  onClick={() => setActiveTab('chat')}
                  className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'chat' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-blue-400" /> Workspace Chat
                </button>
                <button 
                  onClick={() => setActiveTab('google_chat')}
                  className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'google_chat' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" /> Google Chat
                </button>
                <button 
                  onClick={() => setActiveTab('keep_notes')}
                  className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'keep_notes' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  <FileText className="w-3.5 h-3.5 text-amber-400" /> Keep Notes
                </button>
                <button 
                  onClick={() => setActiveTab('google_calendar')}
                  className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'google_calendar' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  <Calendar className="w-3.5 h-3.5 text-blue-400" /> Calendar
                </button>
                <button 
                  onClick={() => setActiveTab('profile')}
                  className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'profile' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  Profile
                </button>
                <button 
                  onClick={() => setActiveTab('leaderboard')}
                  className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'leaderboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  Rankings
                </button>
                {userRole === 'mentor' && (
                  <button 
                    onClick={() => setActiveTab('mentor_apply')}
                    className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'mentor_apply' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    Onboarding
                  </button>
                )}
                {userRole === 'student' && (
                  <>
                    <button 
                      onClick={() => setActiveTab('mentor_directory')}
                      className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'mentor_directory' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      <Users className="w-3 h-3 inline mr-1" /> Mentors
                    </button>
                    <button 
                      onClick={() => setActiveTab('projects')}
                      className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'projects' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Initiatives
                    </button>
                    <button 
                      onClick={() => setActiveTab('mentor_matching')}
                      className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'mentor_matching' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Mentor Sync
                    </button>
                    <button 
                      onClick={() => setActiveTab('escalate')}
                      className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'escalate' ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      <ShieldAlert className="w-3 h-3 inline mr-1" /> Shield
                    </button>
                  </>
                )}

                {userRole === 'mentor' && (
                  <>
                    <button 
                      onClick={() => setActiveTab('mentor_schedule')}
                      className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'mentor_schedule' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      <Calendar className="w-3 h-3 inline mr-1" /> Schedule
                    </button>
                    <button 
                      onClick={() => setActiveTab('mentor_directory')}
                      className={`px-3 md:px-4 py-1.5 rounded-lg text-[9px] md:text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === 'mentor_directory' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      <Users className="w-3 h-3 inline mr-1" /> Peers
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="relative hidden lg:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input 
                type="text" 
                placeholder="Search..."
                className="pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 outline-none w-48 transition-all text-white placeholder:text-zinc-600"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12">
        {/* Mentor/Recruiter Onboarding Flow */}
        {((isRecruiter || userRole === 'mentor') && applicationStatus === null) && (
          <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 md:p-12 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-4xl"
            >
              <div className="flex justify-end mb-4">
                <button 
                  onClick={onBack}
                  className="p-3 rounded-full bg-white/5 border border-white/10 text-zinc-500 hover:text-white transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              {userRole === 'mentor' ? <MentorOnboarding /> : <RecruiterOnboarding />}
            </motion.div>
          </div>
        )}

        {/* Access Pending Approval */}
        {((isRecruiter || userRole === 'mentor') && (applicationStatus === 'pending' || applicationStatus === 'reviewing' || applicationStatus === 'rejected')) && activeTab !== 'profile' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mb-12 p-8 rounded-[40px] border backdrop-blur-2xl text-center space-y-6 ${applicationStatus === 'rejected' ? 'bg-red-500/10 border-red-500/30' : 'bg-amber-500/10 border-amber-500/30'}`}
          >
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto shadow-2xl ${applicationStatus === 'rejected' ? 'bg-red-500/20' : 'bg-amber-500/20'}`}>
              {applicationStatus === 'rejected' ? <ShieldAlert className="w-10 h-10 text-red-400" /> : <LockIcon className="w-10 h-10 text-amber-400" />}
            </div>
            <div className="space-y-2">
              <h3 className="text-3xl font-bold text-white tracking-tight italic uppercase">
                {applicationStatus === 'rejected' ? 'Application Rejected' : 'Account under review'}
              </h3>
              <p className="text-zinc-400 max-w-lg mx-auto">
                {applicationStatus === 'rejected' 
                  ? 'Your professional application has been rejected by the admin board. Please reach out to support if you believe this is an error.' 
                  : 'Your credentials have been submitted. Professional Access is granted after verification by the Bridgelyn admin board.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest">
                <CheckCircle2 className="w-3 h-3" /> Submitted Successfully
              </div>
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full border text-[10px] font-black uppercase tracking-widest ${applicationStatus === 'rejected' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-400'}`}>
                Status: {applicationStatus === 'rejected' ? 'REJECTED' : 'PENDING APPROVAL'}
              </div>
            </div>
            {applicationStatus === 'rejected' && (
              <button 
                onClick={onBack}
                className="mt-4 px-8 py-3 rounded-2xl bg-white text-black font-bold hover:bg-zinc-200 transition-all"
              >
                Return to Home
              </button>
            )}
          </motion.div>
        )}

        {userXP && applicationStatus === 'approved' && (
          <div className="mb-12 space-y-6">
            <div className="p-6 md:p-8 rounded-[32px] bg-gradient-to-br from-blue-600/10 to-indigo-600/5 border border-blue-500/20 backdrop-blur-xl flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-2xl bg-blue-600 flex items-center justify-center shadow-2xl shadow-blue-600/20">
                  <div className="text-3xl font-black text-white">L{userXP.level}</div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white mb-1">XP Progression</h3>
                  <p className="text-slate-400 text-sm font-medium">You are in the top 15% of active users this month!</p>
                </div>
              </div>
              
              <div className="flex-1 w-full max-w-xl space-y-4">
                <div className="flex justify-between items-end">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Level {userXP.level} Mastery</span>
                  <span className="text-lg font-bold text-blue-400">{userXP.xp} <span className="text-[10px] text-slate-500 uppercase">Points</span></span>
                </div>
                <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden border border-white/5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: userXP.level >= 10 && userXP.xp >= 10000 ? '100%' : `${(userXP.xp % 1000) / 10}%` }}
                    className="h-full bg-blue-600 shadow-[0_0_20px_rgba(37,99,235,0.4)]"
                  />
                </div>
                <div className="flex justify-between text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                  <span>Current Level</span>
                  <span>
                    {userXP.level < 8 
                      ? `${8000 - userXP.xp} XP to Level 8 Mentor Grade Unlock`
                      : userXP.level < 10 
                        ? `${10000 - userXP.xp} XP to Maximum Global Tier`
                        : 'Maximum Elite Status Achieved'}
                  </span>
                </div>
              </div>
            </div>

            {userRole === 'student' && userXP.level >= 8 && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-[32px] bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-between gap-6"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg">
                    <UserCheck className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-white mb-1 uppercase tracking-tight">Mentor Eligibility Unlocked</h4>
                    <p className="text-slate-400 text-xs">You have achieved Level {userXP.level}. You are now eligible to apply for internal mentorship roles.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('mentor_apply')}
                  className="px-6 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold uppercase tracking-widest hover:bg-indigo-500 transition-all flex items-center gap-2"
                >
                  Apply Now <ArrowRight className="w-3 h-3" />
                </button>
              </motion.div>
            )}

            {userXP.badges && userXP.badges.length > 0 && (
              <div className="flex flex-wrap gap-4">
                {userXP.badges.map((badgeId: string) => {
                  const badge = BADGES[badgeId.toUpperCase() as keyof typeof BADGES];
                  if (!badge) return null;
                  return (
                    <motion.div 
                      key={badgeId}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3 group hover:border-blue-500/50 transition-all cursor-help"
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-${badge.color}-500/20 text-${badge.color}-400`}>
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-white">{badge.title}</span>
                        <span className="text-[10px] text-slate-500 line-clamp-1">{badge.description}</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {authorizingId && isSpecialAdmin && (
          <div className="mb-12 p-8 rounded-[40px] bg-indigo-600/10 border border-indigo-500/30 backdrop-blur-2xl flex flex-col md:flex-row items-center justify-between gap-8 animate-in fade-in zoom-in duration-500">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Pending Recruiter Authorization</h3>
                <p className="text-slate-400 text-sm">Action required for UID: <span className="font-mono text-indigo-400">{authorizingId}</span></p>
              </div>
            </div>
            <div className="flex gap-4">
              <button 
                onClick={() => setAuthorizingId(null)}
                className="px-6 py-3 rounded-xl bg-white/5 text-slate-400 font-bold hover:bg-white/10"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleAuthorizeRecruiter(authorizingId)}
                className="px-8 py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-500 shadow-xl shadow-indigo-600/20"
              >
                Approve Access
              </button>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'community_feed' ? (
              <ErrorBoundary>
                <CommunityFeed userRole={userRole} />
              </ErrorBoundary>
            ) : activeTab === 'profile' ? (
              <ErrorBoundary>
                <ProfileForm 
                  user={user} 
                  onClose={() => setActiveTab(isRecruiter ? 'recruiter_explorer' : userRole === 'mentor' ? 'mentor_dashboard' : isSpecialAdmin ? 'admin_portal' : 'tasks')} 
                  userRole={userRole} 
                />
              </ErrorBoundary>
            ) : ((isRecruiter || userRole === 'mentor') && applicationStatus !== 'approved' && !isAdmin) ? (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
                <div className="w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center border border-white/10 shadow-2xl">
                  <LockIcon className="w-10 h-10 text-slate-500" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-white">Feature Locked</h3>
                  <p className="text-slate-500 max-w-sm mx-auto">This node is inactive until your professional credentials are fully verified by the Super Admin team.</p>
                </div>
              </div>
            ) : activeTab === 'leaderboard' ? (
              <ErrorBoundary>
                <Leaderboard />
              </ErrorBoundary>
            ) : activeTab === 'mentor_directory' ? (
              <MentorDirectory />
            ) : activeTab === 'mentor_schedule' ? (
              <MentorScheduleManager />
            ) : activeTab === 'recruiter_explorer' ? (
              <RecruiterDashboard user={user} onViewShowcase={onViewShowcase} userRole={userRole} />
            ) : activeTab === 'mentor_dashboard' ? (
              <MentorDashboard user={user} />
            ) : activeTab === 'mentor_matching' ? (
              <MentorMatching />
            ) : activeTab === 'projects' ? (
              <InitiativesHub />
            ) : activeTab === 'events' ? (
              <EventParticipation />
            ) : activeTab === 'escalate' ? (
              <EscalationSystem />
            ) : activeTab === 'mentor_apply' ? (
              <MentorOnboarding />
            ) : activeTab === 'admin_portal' ? (
              <AdminPortal />
            ) : activeTab === 'chat' ? (
              <ErrorBoundary>
                <BridgelynChat />
              </ErrorBoundary>
            ) : activeTab === 'google_chat' ? (
              <ErrorBoundary>
                <GoogleChat />
              </ErrorBoundary>
            ) : activeTab === 'keep_notes' ? (
              <ErrorBoundary>
                <GoogleKeepNotes />
              </ErrorBoundary>
            ) : activeTab === 'google_calendar' ? (
              <ErrorBoundary>
                <GoogleCalendar />
              </ErrorBoundary>
            ) : activeTab === 'tasks' ? (
              <MyTasks />
            ) : activeTab === 'my_applications' ? (
              <MyApplications />
            ) : loading ? (
              <div className="flex flex-col items-center justify-center py-20 md:py-32">
                <Loader2 className="w-12 h-12 md:w-16 md:h-16 animate-spin text-blue-500 mb-4 md:mb-6" />
                <p className="text-zinc-500 font-bold text-lg md:text-xl">Synchronizing applications...</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-8 md:mb-12">
                  {[
                    { label: 'Total Applications', value: stats.total, icon: Users, color: 'text-blue-400', bg: 'bg-blue-600/10', border: 'border-blue-600/20' },
                    { label: 'Selected Talent', value: stats.selected, icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
                    { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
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

                <div className="bg-white/5 rounded-[24px] md:rounded-[40px] border border-white/5 shadow-2xl overflow-hidden backdrop-blur-xl group/table">
                  <div className="overflow-x-auto scrollbar-thin scrollbar-track-white/5 scrollbar-thumb-white/10">
                    <div className="inline-block min-w-full align-middle">
                      <div className="md:hidden flex items-center justify-center gap-2 py-3 bg-blue-600/5 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em] animate-pulse">
                        <ArrowRightLeft className="w-3 h-3" /> Swipe for Analysis & Status
                      </div>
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
                                <div className="font-bold text-white text-base md:text-lg mb-0.5 md:mb-1 group-hover/name:text-blue-400 transition-colors flex items-center gap-2">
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
                                app.status === 'pending' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                                'bg-slate-500/10 text-slate-400 border-slate-500/20'
                              }`}>
                                {app.status}
                              </span>
                            </td>
                            <td className="px-6 md:px-8 py-4 md:py-6 text-center">
                              <div className="flex flex-col items-center gap-1">
                                <div className="inline-flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-blue-600/10 border border-blue-600/20 text-blue-400 font-bold text-sm md:text-base relative group/score">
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
                                    <div className="font-bold text-blue-400 mb-1 md:mb-2 uppercase tracking-widest text-[8px] md:text-[10px]">Full AI Analysis</div>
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
              </div>
            </>
            )}
          </motion.div>
        </AnimatePresence>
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
              <button 
                onClick={() => setShowDeleteModal(null)}
                className="absolute top-4 left-4 p-2 rounded-xl bg-white/5 border border-white/10 text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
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
      <QueryPortal />
    </div>
  );
}
