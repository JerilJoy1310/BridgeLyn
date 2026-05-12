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
  Sparkles
} from 'lucide-react';
import { auth, db } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { awardXP } from '../services/gamification';

import { useAuthState } from 'react-firebase-hooks/auth';

interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'pending' | 'in-progress' | 'completed';
  type: 'student' | 'mentor';
  createdAt: any;
}

export default function MyTasks() {
  const [user] = useAuthState(auth);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState<string | null>(null);
  const [celebrations, setCelebrations] = useState<{ id: number, amount: number, title: string }[]>([]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, 'tasks'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Task[];
      setTasks(taskList.sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime;
      }));
      setLoading(false);
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("MyTasks: Quota exceeded, skipping real-time task sync.");
      } else {
        console.error("Task sync error:", err);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const triggerCelebration = (amount: number, title: string) => {
    const id = Date.now();
    setCelebrations(prev => [...prev, { id, amount, title }]);
    setTimeout(() => {
      setCelebrations(prev => prev.filter(c => c.id !== id));
    }, 4500);
  };

  const handleStatusUpdate = async (taskId: string, newStatus: 'in-progress' | 'completed') => {
    if (!auth.currentUser) return;
    setCompleting(taskId);

    try {
      const task = tasks.find(t => t.id === taskId);
      await updateDoc(doc(db, 'tasks', taskId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });

      if (newStatus === 'completed') {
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

  if (loading) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>;
  }

  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const finishedTasks = tasks.filter(t => t.status === 'completed');

  return (
    <div className="space-y-12 relative">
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
              <div className="mt-4 flex items-center gap-3 bg-white px-6 py-2 rounded-full border-4 border-emerald-500 shadow-xl self-center">
                <Trophy className="w-5 h-5 text-emerald-500" />
                <span className="text-xs font-black text-emerald-600 uppercase tracking-widest italic animate-pulse">Master Achiever</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Task Summary Stat */}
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
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Potential</span>
          </div>
          <div className="space-y-1">
            <div className="text-4xl font-bold text-white">+{pendingTasks.length * 500}</div>
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Available XP Points</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Active Tasks */}
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-4">
            <div className="w-1.5 h-6 bg-blue-600 rounded-full" />
            <h3 className="text-2xl font-bold text-white font-display">Active Objectives</h3>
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
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="group relative p-8 rounded-[40px] bg-white/5 border border-white/10 hover:bg-white/10 transition-all border-l-4 border-l-blue-500"
                >
                  <div className="flex flex-col gap-6">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                            task.status === 'in-progress' ? 'bg-blue-600/20 text-blue-400 border-blue-500/20' : 'bg-amber-600/20 text-amber-400 border-amber-500/20'
                          }`}>
                            {task.status}
                          </span>
                          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                            <Calendar className="w-3.5 h-3.5" /> Due: {task.dueDate}
                          </div>
                        </div>
                        <h4 className="text-xl font-bold text-white line-clamp-1">{task.title}</h4>
                      </div>
                      <div className="p-3 rounded-2xl bg-blue-600/10 text-blue-400">
                        <Clock className="w-5 h-5" />
                      </div>
                    </div>

                    <p className="text-sm text-slate-400 leading-relaxed min-h-[40px]">
                      {task.description || "Complete this task to earn professional experience points and build your profile legacy."}
                    </p>

                    <div className="flex gap-3 pt-4">
                      {task.status === 'pending' && (
                        <button 
                          disabled={!!completing}
                          onClick={() => handleStatusUpdate(task.id, 'in-progress')}
                          className="flex-1 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all"
                        >
                          Start Progress
                        </button>
                      )}
                      <button 
                        disabled={!!completing}
                        onClick={() => handleStatusUpdate(task.id, 'completed')}
                        className="flex-1 py-3.5 rounded-2xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 transition-all flex items-center justify-center gap-2 shadow-xl shadow-blue-600/20"
                      >
                        {completing === task.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                        Mark as Complete
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Completed History */}
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-4">
            <div className="w-1.5 h-6 bg-emerald-500 rounded-full" />
            <h3 className="text-2xl font-bold text-white font-display">Completed Accomplishments</h3>
          </div>

          <div className="space-y-4">
            {finishedTasks.length === 0 ? (
              <div className="p-12 rounded-[40px] border border-dashed border-white/10 text-center space-y-4 text-slate-500">
                <p className="text-sm italic">Finish your first task to see it here.</p>
              </div>
            ) : (
              finishedTasks.map((task, index) => (
                <motion.div 
                  key={task.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-6 rounded-[32px] bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-between group"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{task.title}</h4>
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Completed & XP Awarded</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="text-[10px] font-bold text-emerald-400">+500 XP</div>
                    <div className="text-[8px] text-slate-500 font-bold uppercase">{task.dueDate}</div>
                  </div>
                </motion.div>
              ))
            )}

            {finishedTasks.length > 0 && (
              <div className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl relative overflow-hidden group hover:border-blue-500/30 transition-all cursor-pointer">
                <div className="absolute top-[20%] right-[-10%] w-32 h-32 bg-blue-500/10 rounded-full blur-3xl group-hover:scale-150 transition-transform" />
                <div className="relative z-10 flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="text-lg font-bold text-white">Legacy Certificate</h4>
                    <p className="text-xs text-slate-500">Download your verified task completion record.</p>
                  </div>
                  <ArrowUpRight className="w-6 h-6 text-slate-500 group-hover:text-blue-500 transition-colors" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
