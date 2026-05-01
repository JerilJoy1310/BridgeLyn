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
  Briefcase
} from 'lucide-react';
import { auth, db } from '../firebase';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  serverTimestamp, 
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc
} from 'firebase/firestore';

interface User {
  id: string;
  displayName: string;
  email: string;
  role: string;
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

import { sendEmail } from '../services/emailService';

export default function AdminPortal() {
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pendingRecruiters, setPendingRecruiters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  // New Task Form
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    userId: '',
    dueDate: '',
    type: 'student' as 'student' | 'mentor'
  });

  useEffect(() => {
    // Fetch all users to assign tasks
    const fetchUsers = async () => {
      const q = query(collection(db, 'users'));
      const snapshot = await getDocs(q);
      const userList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as User[];
      setUsers(userList);
      
      // Also find recruiters who are not authorized but might have requested it
      // In a real app, you'd query where isAuthorized === false and role === 'recruiter'
      setPendingRecruiters(userList.filter(u => u.role === 'recruiter' && !u.isAuthorized));
    };

    // Real-time tasks listener
    const qTasks = query(collection(db, 'tasks'));
    const unsubscribe = onSnapshot(qTasks, (snapshot) => {
      const taskList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Task[];
      setTasks(taskList.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds));
      setLoading(false);
    });

    fetchUsers();
    return () => unsubscribe();
  }, []);

  const handleAuthorizeRecruiter = async (recruiterId: string, recruiterEmail: string) => {
    try {
      await updateDoc(doc(db, 'users', recruiterId), {
        isAuthorized: true,
        authorizedAt: serverTimestamp()
      });
      
      // Notify Recruiter
      await sendEmail(
        recruiterEmail,
        'DATA ACCESS GRANTED: BridgeLyn Talent Pool',
        `
          <div style="font-family: sans-serif; padding: 20px; color: #020617;">
            <h1 style="color: #10b981;">Access Granted!</h1>
            <p>Your request for BridgeLyn data access has been approved by the supreme authority.</p>
            <p>You can now download student records and project portfolios from your Recruiter Dashboard.</p>
            <a href="${window.location.origin}/dashboard" style="display: inline-block; background-color: #10b981; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">Go to Dashboard</a>
            <p style="margin-top: 30px; font-size: 12px; color: #64748b;">Best regards,<br>BridgeLyn Admin Depot</p>
          </div>
        `
      );

      setPendingRecruiters(prev => prev.filter(r => r.id !== recruiterId));
      alert("Recruiter Authorized Successfully!");
    } catch (err) {
      console.error("Error authorizing recruiter:", err);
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
        userName: selectedUser?.displayName || selectedUser?.title || selectedUser?.email || 'Unknown User',
        adminId: auth.currentUser?.uid,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        notificationSent: true
      });
      
      // Notify User via Email
      if (selectedUser?.email) {
        await sendEmail(
          selectedUser.email,
          `NEW TASK ASSIGNED: ${newTask.title}`,
          `
            <div style="font-family: sans-serif; padding: 20px; color: #020617;">
              <h2 style="color: #6366f1;">New Assignment Received</h2>
              <p>Hi ${selectedUser.displayName || 'Member'},</p>
              <p>An administrator has assigned a new task to your portfolio.</p>
              <div style="margin: 20px 0; padding: 20px; background-color: #f8fafc; border-radius: 12px; border-left: 4px solid #6366f1;">
                <h3 style="margin-top: 0;">${newTask.title}</h3>
                <p>${newTask.description}</p>
                <p><strong>Due Date:</strong> ${newTask.dueDate}</p>
              </div>
              <p>Please log in to your dashboard to track your progress and earn XP.</p>
              <a href="${window.location.origin}/dashboard" style="display: inline-block; background-color: #6366f1; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">Check Tasks</a>
            </div>
          `
        );
      }

      setNewTask({ title: '', description: '', userId: '', dueDate: '', type: 'student' });
    } catch (err) {
      console.error("Error creating task:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await deleteDoc(doc(db, 'tasks', id));
    } catch (err) {
      console.error("Error deleting task:", err);
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto space-y-12">
      {/* Recruiter Authorizations */}
      {pendingRecruiters.length > 0 && (
        <div className="p-12 rounded-[50px] bg-amber-500/10 border border-amber-500/20 backdrop-blur-xl space-y-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-white flex items-center gap-3">
              <Shield className="w-6 h-6 text-amber-500" />
              Pending Recruiter Authorizations
            </h3>
            <span className="text-[10px] font-black text-amber-500 bg-amber-500/10 px-4 py-2 rounded-full uppercase tracking-widest border border-amber-500/20">
              {pendingRecruiters.length} Requests
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pendingRecruiters.map((recruiter) => (
              <div key={recruiter.id} className="p-6 rounded-[32px] bg-white/5 border border-white/10 hover:bg-white/10 transition-all space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{recruiter.displayName || recruiter.email.split('@')[0]}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{recruiter.email}</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleAuthorizeRecruiter(recruiter.id, recruiter.email)}
                  className="w-full py-3 rounded-xl bg-amber-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-amber-500 transition-all flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4" /> Authorize Access
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin Header */}
      <div className="relative p-12 rounded-[50px] bg-gradient-to-br from-indigo-600 to-violet-900 overflow-hidden shadow-2xl shadow-indigo-500/20">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
              <Shield className="w-4 h-4 text-indigo-400" /> Executive Command
            </div>
            <h2 className="text-5xl font-bold text-white font-display tracking-tight">Task <span className="text-indigo-200">Initiation</span> Hub</h2>
            <p className="text-indigo-100/70 max-w-md">Assign strategic goals and technical challenges to Bridgelyn members.</p>
          </div>
          <div className="flex gap-6">
            <div className="px-8 py-4 rounded-[32px] bg-white/10 border border-white/20 backdrop-blur-md text-center">
              <div className="text-3xl font-bold text-white">{tasks.length}</div>
              <div className="text-[10px] font-black uppercase text-indigo-200">Active Tasks</div>
            </div>
            <div className="px-8 py-4 rounded-[32px] bg-white/10 border border-white/20 backdrop-blur-md text-center">
              <div className="text-3xl font-bold text-white">{tasks.filter(t => t.status === 'completed').length}</div>
              <div className="text-[10px] font-black uppercase text-indigo-200">Goals Met</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Create Task Form */}
        <div className="lg:col-span-1 space-y-8">
          <div className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl space-y-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <Plus className="w-5 h-5 text-indigo-400" /> New Assignment
            </h3>
            <form onSubmit={handleCreateTask} className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">Select Recipient</label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" 
                    placeholder="Search users..."
                    className="w-full pl-12 pr-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1 mt-2 rounded-xl bg-white/5 p-1 no-scrollbar">
                  {filteredUsers.slice(0, 5).map(user => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => setNewTask(p => ({ ...p, userId: user.id }))}
                      className={`w-full flex items-center justify-between p-3 rounded-lg text-left transition-all ${
                        newTask.userId === user.id ? 'bg-indigo-600 text-white' : 'hover:bg-white/10 text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold">{user.displayName || user.email.split('@')[0]}</div>
                      <div className="text-[8px] uppercase tracking-widest opacity-60 font-black">{user.role}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">Task Title</label>
                <input 
                  type="text" required
                  className="w-full px-5 py-3 bg-white/5 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g. Portfolio Review"
                  value={newTask.title}
                  onChange={(e) => setNewTask(p => ({ ...p, title: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">Member Type</label>
                <div className="flex gap-2">
                  {(['student', 'mentor'] as const).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setNewTask(p => ({ ...p, type }))}
                      className={`flex-1 py-2 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${
                        newTask.type === type 
                          ? 'bg-indigo-600 border-indigo-600 text-white' 
                          : 'bg-white/5 border-white/10 text-slate-500 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">Deadline</label>
                <input 
                  type="date" required
                  className="w-full px-5 py-3 bg-white/5 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask(p => ({ ...p, dueDate: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">Details</label>
                <textarea 
                  className="w-full px-5 py-3 bg-white/5 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-indigo-500 h-24 resize-none"
                  placeholder="Additional instructions..."
                  value={newTask.description}
                  onChange={(e) => setNewTask(p => ({ ...p, description: e.target.value }))}
                />
              </div>

              <button 
                type="submit"
                disabled={submitting}
                className="w-full py-4 rounded-2xl bg-white text-indigo-950 font-black uppercase tracking-widest text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl flex items-center justify-center gap-3"
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-4 h-4" />}
                Initiate & Notify User
              </button>
            </form>
          </div>
        </div>

        {/* Existing Tasks List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center px-4">
            <h3 className="text-xl font-bold text-white flex items-center gap-3">
              <Clock className="w-5 h-5 text-indigo-400" /> Active Operations
            </h3>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-500" /></div>
            ) : tasks.length === 0 ? (
              <div className="p-12 rounded-[40px] border border-dashed border-white/10 text-center space-y-4 text-slate-500">
                <AlertCircle className="w-10 h-10 mx-auto opacity-20" />
                <p>No active tasks in the system.</p>
              </div>
            ) : (
              tasks.map((task) => (
                <motion.div 
                  key={task.id}
                  layout
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="p-6 rounded-[32px] bg-white/5 border border-white/10 flex flex-col md:flex-row items-center justify-between gap-6 hover:bg-white/10 transition-all border-l-4"
                  style={{ borderLeftColor: task.status === 'completed' ? '#10b981' : task.status === 'in-progress' ? '#3b82f6' : '#6366f1' }}
                >
                  <div className="flex items-center gap-5 flex-1">
                    <div className={`p-4 rounded-2xl ${
                      task.type === 'mentor' ? 'bg-indigo-600/10 text-indigo-400' : 'bg-violet-600/10 text-violet-400'
                    }`}>
                      {task.type === 'mentor' ? <Briefcase className="w-6 h-6" /> : <UserCheck className="w-6 h-6" />}
                    </div>
                    <div className="space-y-1">
                      <div className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                        {task.userName} • {task.type}
                      </div>
                      <h4 className="text-lg font-bold text-white">{task.title}</h4>
                      <p className="text-xs text-slate-400 line-clamp-1">{task.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-8">
                    <div className="text-center">
                      <div className="text-[9px] font-black uppercase text-slate-500 mb-1">Due Date</div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" /> {task.dueDate}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-[9px] font-black uppercase text-slate-500 mb-1">Status</div>
                      <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                        task.status === 'completed' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20' :
                        task.status === 'in-progress' ? 'bg-blue-500/20 text-blue-400 border-blue-500/20' :
                        'bg-amber-500/20 text-amber-400 border-amber-500/20'
                      }`}>
                        {task.status}
                      </span>
                    </div>
                    <button 
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-3 rounded-2xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-all shadow-lg"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
