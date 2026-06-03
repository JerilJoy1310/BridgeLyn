import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Calendar, 
  AlertCircle, 
  ChevronRight,
  Loader2,
  Trophy,
  Target,
  Zap,
  ArrowUpRight,
  Star,
  Sparkles,
  UserPlus,
  Send,
  Plus,
  Check,
  CheckSquare,
  Smartphone
} from 'lucide-react';
import { auth, db, signInWithGoogleForTasks, getCachedTasksToken, setCachedTasksToken } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, addDoc, getDoc, getDocs } from 'firebase/firestore';
import { awardXP } from '../services/gamification';
import { useAuthState } from 'react-firebase-hooks/auth';
import { syncTaskToGoogle } from '../services/googleTasksService';

interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'pending' | 'in-progress' | 'completed';
  type: string;
  createdAt: any;
  userEmail?: string;
  userId?: string;
  userName?: string;
  assignedByEmail?: string;
  assignedByName?: string;
  googleTasksSynced?: boolean;
}

export default function MyTasks() {
  const [user] = useAuthState(auth);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState<string | null>(null);
  const [celebrations, setCelebrations] = useState<{ id: number, amount: number, title: string }[]>([]);

  // Google Tasks access token tracking in-menu state
  const [googleToken, setGoogleToken] = useState<string | null>(() => getCachedTasksToken());
  const [isSyncingMap, setIsSyncingMap] = useState<Record<string, boolean>>({});

  // Roles verification & users for assigning metrics
  const [currentUserRole, setCurrentUserRole] = useState<string>('student');
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [assigneeEmail, setAssigneeEmail] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [isSubmittingAssign, setIsSubmittingAssign] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Initialize cached token check
  useEffect(() => {
    setGoogleToken(getCachedTasksToken());
  }, []);

  // Fetch current user details & other users in system for assignment matching
  useEffect(() => {
    if (!user) return;

    // Listen to user role in real time
    const unsubUser = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        setCurrentUserRole(snap.data().role || 'student');
      }
    });

    // Listen to users directory
    const unsubAllUsers = onSnapshot(collection(db, 'users'), (snap) => {
      const usersList = snap.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));
      setAllUsers(usersList);
    }, (err) => {
      console.warn("MyTasks: could not fetch users collection for autocomplete:", err);
    });

    return () => {
      unsubUser();
      unsubAllUsers();
    };
  }, [user]);

  // Unified Double Real-time Listeners (user.uid OR user.email)
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    let tasks1: Task[] = [];
    let tasks2: Task[] = [];

    const handleUpdate = (t1: Task[], t2: Task[]) => {
      const combined = [...t1];
      t2.forEach(item => {
        if (!combined.some(c => c.id === item.id)) {
          combined.push(item);
        }
      });
      setTasks(combined.sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime;
      }));
      setLoading(false);
    };

    // Firebase DB listener for UID
    const unsub1 = onSnapshot(
      query(collection(db, 'tasks'), where('userId', '==', user.uid)),
      (snapshot) => {
        tasks1 = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Task[];
        handleUpdate(tasks1, tasks2);
      },
      (err) => {
        console.warn("MyTasks real-time UID quota/sync alert:", err);
        setLoading(false);
      }
    );

    // Firebase DB listener for Email Match
    const unsub2 = onSnapshot(
      query(collection(db, 'tasks'), where('userEmail', '==', user.email?.toLowerCase())),
      (snapshot) => {
        tasks2 = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Task[];
        handleUpdate(tasks1, tasks2);
      },
      (err) => {
        console.warn("MyTasks real-time Email quota/sync alert:", err);
        setLoading(false);
      }
    );

    return () => {
      unsub1();
      unsub2();
    };
  }, [user]);

  const triggerCelebration = (amount: number, title: string) => {
    const id = Date.now();
    setCelebrations(prev => [...prev, { id, amount, title }]);
    setTimeout(() => {
      setCelebrations(prev => prev.filter(c => c.id !== id));
    }, 4500);
  };

  const handleStatusUpdate = async (taskId: string, newStatus: 'pending' | 'in-progress' | 'completed') => {
    if (!auth.currentUser) return;
    setCompleting(taskId);

    try {
      const task = tasks.find(t => t.id === taskId);
      await updateDoc(doc(db, 'tasks', taskId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });

      if (newStatus === 'completed' && task?.status !== 'completed') {
        const xpAmount = 500;
        await awardXP(auth.currentUser.uid, xpAmount, 'Task Completion');
        triggerCelebration(xpAmount, task?.title || 'Task Complete');
      }
    } catch (err) {
      console.error("Error updating task status:", err);
    } finally {
      setCompleting(null);
    }
  };

  // Google Tasks Popup OAuth flow
  const handleConnectGoogleTasks = async () => {
    try {
      const token = await signInWithGoogleForTasks();
      setGoogleToken(token);
      setNotification({ message: "Successfully connected Google Tasks workspace!", type: 'success' });
      setTimeout(() => setNotification(null), 3000);
    } catch (err: any) {
      setNotification({ message: err.message || "Failed connecting Google Tasks", type: 'error' });
    }
  };

  // Sync individual tasks to Google Tasks
  const handleSyncToGoogle = async (task: Task) => {
    setIsSyncingMap(prev => ({ ...prev, [task.id]: true }));
    try {
      let token = getCachedTasksToken();
      if (!token) {
        token = await signInWithGoogleForTasks();
        setGoogleToken(token);
      }

      await syncTaskToGoogle(token, {
        title: task.title,
        description: `${task.description}\n\n• Assigned by: ${task.assignedByName || task.assignedByEmail || 'Bridgelyn Core'}\n• Due Date: ${task.dueDate || 'No deadline'}\n• Portal Link: ${window.location.origin}`,
        dueDate: task.dueDate
      });

      // Update flag in db to prevent double synchronization
      await updateDoc(doc(db, 'tasks', task.id), {
        googleTasksSynced: true,
        updatedAt: serverTimestamp()
      });

      setNotification({ message: `Successfully synchronized "${task.title}" with your Google Tasks app!`, type: 'success' });
      setTimeout(() => setNotification(null), 4000);
    } catch (err: any) {
      console.error("Google sync issue:", err);
      setNotification({ message: `Google Tasks Sync API: ${err.message || "Unauthorized scope or popup closed"}`, type: 'error' });
    } finally {
      setIsSyncingMap(prev => ({ ...prev, [task.id]: false }));
    }
  };

  // Assign task logic centering mutual checks and student-to-student blockage
  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigneeEmail || !title) return;
    setIsSubmittingAssign(true);
    setNotification(null);

    const targetEmail = assigneeEmail.trim().toLowerCase();

    try {
      // 1. Student Block Check ("but not between students to any other students")
      if (currentUserRole === 'student') {
        const isTargetStudentInDb = allUsers.some(u => u.email?.toLowerCase() === targetEmail && u.role === 'student');
        let whitelistedStudent = false;

        try {
          const studentDoc = await getDoc(doc(db, 'authorized_students', targetEmail));
          if (studentDoc.exists()) {
            whitelistedStudent = true;
          }
        } catch (whitelistError) {
          console.warn("Whitelist verification warning:", whitelistError);
        }

        if (isTargetStudentInDb || whitelistedStudent) {
          setNotification({
            message: "⚠️ Verification Failure: Students are restricted from assigning tasks directly to other students.",
            type: 'error'
          });
          setIsSubmittingAssign(false);
          return;
        }
      }

      // 2. Discover target credentials
      const matchedUser = allUsers.find(u => u.email?.toLowerCase() === targetEmail);
      const userId = matchedUser?.id || '';
      const userName = matchedUser?.displayName || matchedUser?.firstName || targetEmail.split('@')[0];

      // 3. Document payload
      const newTaskDoc = {
        title: title.trim(),
        description: description.trim(),
        dueDate,
        userId,
        userEmail: targetEmail,
        userName,
        status: 'pending',
        type: currentUserRole === 'student' ? 'mentor' : 'student',
        createdAt: serverTimestamp(),
        assignedByEmail: user?.email || 'Anonymous',
        assignedByName: user?.displayName || 'Bridgelyn Core Member'
      };

      await addDoc(collection(db, 'tasks'), newTaskDoc);

      // 4. Create in system_notifications
      await addDoc(collection(db, 'system_notifications'), {
        type: 'system_alert',
        fromEmail: user?.email || 'Assignor',
        fromName: user?.displayName || 'Assignor',
        subject: `Task Dispatch: ${title.trim()}`,
        message: `MISSION-DEPLOY: "${title.trim()}" dispatched to ${userName} (${targetEmail}). Dispatcher: ${user?.email}`,
        status: 'unread',
        createdAt: serverTimestamp()
      });

      setNotification({
        message: `Task deployed successfully! ${targetEmail} will find it immediately in their dashboard.`,
        type: 'success'
      });

      // Clear input fields
      setAssigneeEmail('');
      setTitle('');
      setDescription('');
      setDueDate('');
      setShowAssignForm(false);
      setTimeout(() => setNotification(null), 5000);

    } catch (err: any) {
      console.error("Task assignment error:", err);
      setNotification({
        message: `Routing Error: ${err.message || 'Check database permissions.'}`,
        type: 'error'
      });
    } finally {
      setIsSubmittingAssign(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-2" />
        <p className="text-xs text-slate-500 font-mono">Synchronizing mission database...</p>
      </div>
    );
  }

  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const finishedTasks = tasks.filter(t => t.status === 'completed');

  // Input autocompletion helper
  const suggestions = assigneeEmail 
    ? allUsers.filter(u => u.email?.toLowerCase().includes(assigneeEmail.toLowerCase()) && u.email !== user?.email)
    : [];

  return (
    <div className="space-y-8 relative">
      {/* Cartoon Celebration Overlay */}
      <div className="fixed top-24 right-8 z-[200] pointer-events-none flex flex-col items-end gap-6">
        <AnimatePresence>
          {celebrations.map((c) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, scale: 0.2, y: 100, rotate: -30 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, scale: 1.8, y: -200, rotate: 30 }}
              className="relative group"
            >
              <div className="bg-gradient-to-br from-emerald-400 to-blue-600 p-8 rounded-[3rem] shadow-[0_30px_60px_rgba(16,185,129,0.3)] border-8 border-white flex flex-col items-center justify-center gap-2 min-w-[200px]">
                <div className="absolute -top-6 -left-6 bg-yellow-400 p-4 rounded-3xl shadow-xl rotate-[-15deg] animate-bounce">
                  <Star className="w-8 h-8 text-white fill-current" />
                </div>
                <div className="absolute -bottom-4 -right-4 bg-emerald-300 p-3 rounded-2xl shadow-lg scale-90">
                  <Sparkles className="w-6 h-6 text-emerald-700" />
                </div>
                
                <h4 className="text-[10px] font-black text-white uppercase tracking-widest bg-black/20 px-3 py-1 rounded-full">{c.title}</h4>
                <div className="text-6xl font-black text-white flex items-center gap-2 drop-shadow-lg">
                  +{c.amount}
                  <span className="text-xl font-black opacity-90 mt-4">XP</span>
                </div>
                <p className="text-xs font-black text-white/90 uppercase tracking-tighter mt-2 italic shadow-sm">Mission Accomplished!</p>
                
                {/* Visual Glow */}
                <motion.div 
                  animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0.6, 0.3] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="absolute inset-0 bg-emerald-400/30 rounded-[3rem] blur-2xl -z-10"
                />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Task Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-8 rounded-[40px] bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-2xl shadow-blue-500/20">
          <div className="flex justify-between items-start mb-6">
            <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-md">
              <Target className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full">Focused</span>
          </div>
          <div className="space-y-1">
            <div className="text-4xl font-bold">{pendingTasks.length}</div>
            <div className="text-[10px] font-black uppercase tracking-widest text-blue-100">Tasks in Progress</div>
          </div>
        </div>

        <div className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl">
          <div className="flex justify-between items-start mb-6">
            <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400">
              <Trophy className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Milestones</span>
          </div>
          <div className="space-y-1">
            <div className="text-4xl font-bold text-white">{finishedTasks.length}</div>
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Objectives Achieved</div>
          </div>
        </div>

        <div className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl">
          <div className="flex justify-between items-start mb-6">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400">
              <Zap className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 font-mono">Tasks Sync</span>
          </div>
          <div className="space-y-1">
            <div className="text-sm font-semibold text-slate-400 mt-2">
              {googleToken ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                  Google Tasks Active
                </span>
              ) : (
                <button 
                  onClick={handleConnectGoogleTasks} 
                  className="text-xs hover:underline text-blue-400 flex items-center gap-1 font-black uppercase tracking-widest font-mono"
                >
                  <Plus className="w-3.5 h-3.5" /> Link Google Tasks
                </button>
              )}
            </div>
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mt-1">Calender Block Integration</div>
          </div>
        </div>
      </div>

      {/* Google Tasks Status Notification banner */}
      {notification && (
        <div className={`p-5 rounded-3xl border flex items-start gap-3.5 ${
          notification.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' 
            : 'bg-red-500/10 border-red-500/20 text-red-300'
        }`}>
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="text-xs font-semibold">{notification.message}</div>
        </div>
      )}

      {/* Main Grid: Left is Tasks, Right is Assignment Matrix if open */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Active & Completed section list */}
        <div className="lg:col-span-7 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-blue-600 rounded-full" />
              <h3 className="text-2xl font-bold text-white font-display">Active Objectives</h3>
            </div>
            
            <button 
              onClick={() => setShowAssignForm(!showAssignForm)}
              className="px-5 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 hover:bg-white/10 transition-all font-mono"
            >
              <UserPlus className="w-4 h-4 text-blue-400" />
              {showAssignForm ? "Hide Assign Matrix" : "Delegate a Task"}
            </button>
          </div>

          <div className="space-y-4">
            {pendingTasks.length === 0 ? (
              <div className="p-12 rounded-[40px] border border-dashed border-white/10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-500/20 mx-auto" />
                <p className="text-slate-500 text-sm">All clear! No pending tasks at the moment.</p>
              </div>
            ) : (
              pendingTasks.map((task, index) => (
                <motion.div 
                  key={task.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="group relative p-8 rounded-[40px] bg-white/5 border border-white/10 hover:bg-white/10 transition-all border-l-4 border-l-blue-500"
                >
                  <div className="flex flex-col gap-5">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest bg-blue-600/20 text-blue-400 border border-blue-500/20 uppercase">
                            {task.status}
                          </span>
                          {task.dueDate && (
                            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 font-mono">
                              <Calendar className="w-3.5 h-3.5" /> Due: {task.dueDate}
                            </div>
                          )}
                        </div>
                        <h4 className="text-lg font-bold text-white">{task.title}</h4>
                        {task.assignedByEmail && (
                          <div className="text-[10px] text-slate-500 font-medium">
                            Assigned by: <span className="text-slate-400 font-semibold font-mono">{task.assignedByName || task.assignedByEmail}</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Google Tasks sync widget trigger */}
                      <div>
                        {task.googleTasksSynced ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[9px] font-black font-mono">
                            <CheckSquare className="w-3.5 h-3.5" /> Synced
                          </span>
                        ) : (
                          <button
                            disabled={isSyncingMap[task.id]}
                            onClick={() => handleSyncToGoogle(task)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 hover:border-blue-500/30 text-slate-400 hover:text-white text-[9px] font-black font-mono transition-colors"
                            title="Add task straight to your personal Google Tasks block list"
                          >
                            {isSyncingMap[task.id] ? (
                              <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                            ) : (
                              <Smartphone className="w-3.5 h-3.5 text-blue-500" />
                            )}
                            Sync Google Tasks
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {task.description || "No supplemental descriptions given."}
                    </p>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-4 border-t border-white/5">
                      <div className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8] font-mono flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-blue-400" />
                        Status Controls:
                      </div>
                      <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
                        {(['pending', 'in-progress', 'completed'] as const).map((statusOption) => {
                          const isActive = task.status === statusOption;
                          const activeStyles = {
                            pending: 'bg-amber-500 text-black border-amber-500 shadow-md shadow-amber-500/15 font-bold',
                            'in-progress': 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20 font-bold',
                            completed: 'bg-emerald-500 text-black border-emerald-500 shadow-lg shadow-emerald-500/20 font-bold',
                          };
                          const inactiveStyles = 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-white';
                          
                          return (
                            <button
                              key={statusOption}
                              type="button"
                              disabled={completing === task.id}
                              onClick={() => handleStatusUpdate(task.id, statusOption)}
                              className={`px-3 py-1.5 rounded-xl text-[9px] uppercase tracking-wider font-mono border transition-all duration-200 flex items-center gap-1.5 flex-1 sm:flex-initial justify-center ${
                                isActive ? activeStyles[statusOption] : inactiveStyles
                              }`}
                            >
                              {completing === task.id && task.status === statusOption ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : statusOption === 'completed' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : null}
                              {statusOption.replace('-', ' ')}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-emerald-500 rounded-full" />
              <h3 className="text-xl font-bold text-white font-display">Completed Accomplishments</h3>
            </div>

            <div className="space-y-4">
              {finishedTasks.length === 0 ? (
                <div className="p-12 rounded-[40px] border border-dashed border-white/10 text-center text-slate-500 space-y-2">
                  <p className="text-xs italic">Finish your assigned tasks to see them logged here.</p>
                </div>
              ) : (
                finishedTasks.map((task, index) => (
                  <motion.div 
                    key={task.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-5 rounded-[32px] bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-500">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white leading-tight">{task.title}</h4>
                        <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black font-mono">Assigned Completed</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 min-w-[120px]">
                      <div className="text-[10px] font-bold text-emerald-400 font-mono tracking-wider flex items-center gap-1">
                        <Sparkles className="w-3 h-3 animate-pulse text-yellow-400" />
                        +500 XP
                      </div>
                      <select
                        disabled={completing === task.id}
                        value={task.status}
                        onChange={(e) => handleStatusUpdate(task.id, e.target.value as any)}
                        className="bg-[#0a0f24] hover:bg-[#11173d] text-slate-300 font-mono text-[8px] font-black uppercase tracking-wider px-2 py-1.5 rounded-lg border border-white/10 outline-none focus:border-emerald-500/40 focus:ring-1 focus:ring-emerald-500/20 transition-all w-full cursor-pointer max-w-[110px]"
                      >
                        <option value="completed" className="bg-[#0a0f24]">Completed</option>
                        <option value="in-progress" className="bg-[#0a0f24]">In Progress</option>
                        <option value="pending" className="bg-[#0a0f24]">Pending</option>
                      </select>
                      {task.dueDate && <div className="text-[8px] text-slate-500 font-bold font-mono">{task.dueDate}</div>}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Task Delegation Panel (Unified Form Column) */}
        <div className={`lg:col-span-5 ${showAssignForm ? 'block' : 'hidden lg:block'} space-y-6`}>
          <div className="p-8 rounded-[40px] bg-gradient-to-br from-[#020617]/90 to-[#1e1b4b]/20 border border-white/10 backdrop-blur-3xl shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-[70px] pointer-events-none" />
            
            <div className="mb-6 space-y-1">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-500 rounded-lg bg-blue-500/10 p-0.5" />
                Delegate Mission
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                Assign structured objectives to other partners. Senders can assign mutually across roles, but students are forbidden from assigning to fellow students.
              </p>
            </div>

            <form onSubmit={handleAssignTask} className="space-y-4">
              
              {/* Assignee Email */}
              <div className="space-y-2 relative">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Recipient Email Address</label>
                <div className="relative">
                  <input 
                    type="email" 
                    required
                    placeholder="Enter partner, mentor or recruiter email"
                    className="w-full px-5 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-white text-xs outline-none focus:ring-2 focus:ring-indigo-500/50"
                    value={assigneeEmail}
                    onChange={(e) => {
                      setAssigneeEmail(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                  />
                </div>

                {/* Autocomplete email recommendations */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute z-[200] left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-[#090d1f] border border-white/15 rounded-3xl shadow-2xl p-2 space-y-1">
                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest px-2.5 py-1.5 font-mono">Verified Match Matches</p>
                    {suggestions.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setAssigneeEmail(u.email);
                          setShowSuggestions(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-2xl hover:bg-white/5 text-xs text-white flex flex-col transition-colors border border-transparent hover:border-white/5"
                      >
                        <span className="font-bold font-mono">{u.email}</span>
                        <span className="text-[9px] text-slate-500 font-medium capitalize">Role: {u.role?.replace('_', ' ') || 'Member'} • {u.displayName || 'Unnamed User'}</span>
                      </button>
                    ))}
                  </div>
                )}
                {showSuggestions && assigneeEmail && suggestions.length === 0 && (
                  <div className="absolute z-[200] left-0 right-0 mt-1 bg-[#090d1f] border border-white/10 rounded-2xl p-3 shadow-2xl">
                    <p className="text-[10px] text-slate-500 font-semibold font-mono">Unmatched Email. Mission will route immediately when they login.</p>
                  </div>
                )}
              </div>

              {/* Title */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Mission Title</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Profile Portfolio Audit"
                  className="w-full px-5 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-white text-xs outline-none focus:ring-2 focus:ring-indigo-500/50"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Mission Description & Directives</label>
                <textarea 
                  placeholder="Provide precise objectives and requirements..."
                  className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl text-white text-xs outline-none h-24 resize-none focus:ring-2 focus:ring-indigo-500/50"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {/* Due Date */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Due Date</label>
                <input 
                  type="date"
                  required
                  className="w-full px-5 py-3.5 bg-black/40 border border-white/10 rounded-2xl text-slate-400 text-xs outline-none focus:ring-2 focus:ring-indigo-500/50"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmittingAssign}
                className="w-full py-4 mt-2 rounded-2xl bg-blue-600 text-white hover:bg-blue-500 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-xl shadow-blue-500/10 font-mono disabled:opacity-50"
              >
                {isSubmittingAssign ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Dispatch Task
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
