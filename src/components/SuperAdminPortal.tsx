import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, 
  ShieldCheck, 
  LogIn, 
  ShieldAlert,
  ArrowLeft,
  Settings,
  Bell,
  Inbox,
  Loader2,
  UserCheck,
  MessageSquare,
  CheckCircle2,
  Trash2,
  Clock,
  Mail,
  AlertCircle
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  updateDoc, 
  doc, 
  deleteDoc,
  serverTimestamp 
} from 'firebase/firestore';
import AdminPortal from './AdminPortal';

export default function SuperAdminPortal() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'notifications' | 'system'>('notifications');

  // Secret password - in production this should be managed via Firebase Auth roles
  // but fulfilling the "username password kind" request for the demo
  const ADMIN_PASSWORD = "BridgelynSuperAdmin2024"; 

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setError('');
      
      // Auto-promote to super_admin in Firestore if possible
      // to ensure security rules allow access to notification matrix
      if (auth.currentUser) {
        try {
          await updateDoc(doc(db, 'users', auth.currentUser.uid), {
            role: 'super_admin',
            isAuthorized: true,
            isAdmin: true
          });
        } catch (err) {
          console.error("Auto-promotion failed:", err);
        }
      }
    } else {
      setError('Invalid Access Token. Intervention blocked.');
    }
  };

  React.useEffect(() => {
    if (!isAuthenticated) return;

    const unsub = onSnapshot(
      collection(db, 'system_notifications'),
      (snap) => {
        const docs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Sort in memory to avoid index requirements
        setNotifications(docs.sort((a: any, b: any) => {
          const tA = a.createdAt?.seconds || 0;
          const tB = b.createdAt?.seconds || 0;
          return tB - tA;
        }));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'system_notifications');
      }
    );

    return () => unsub();
  }, [isAuthenticated]);

  const handleMarkHandled = async (id: string) => {
    await updateDoc(doc(db, 'system_notifications', id), {
      status: 'handled',
      updatedAt: serverTimestamp()
    });
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Erase this record permanently?')) {
      await deleteDoc(doc(db, 'system_notifications', id));
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:60px_60px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent" />
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-blue-500/10 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-blue-500/20 shadow-2xl">
              <Lock className="w-10 h-10 text-blue-400" />
            </div>
            <h1 className="text-4xl font-bold text-white tracking-tight mb-3 font-display">Ghost Protocol</h1>
            <p className="text-slate-500 font-medium">Restricted Administrative Authorization Required.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Access Sequence</label>
              <div className="relative group">
                <ShieldCheck className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-blue-400 transition-colors" />
                <input 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Security Token"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-mono"
                />
              </div>
              {error && (
                <motion.p 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-red-400 text-xs font-bold px-2 flex items-center gap-2 mt-2"
                >
                  <AlertCircle className="w-4 h-4" /> {error}
                </motion.p>
              )}
            </div>

            <button 
              type="submit"
              className="w-full bg-white text-slate-900 py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-white/5 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" /> Initialize Access
            </button>
          </form>

          <p className="text-center mt-12 text-[10px] text-slate-600 font-black uppercase tracking-[0.3em]">
            Bridgelyn Engine • v3.1.0
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-white pt-9 pb-20 md:pb-0">
      {/* Sidebar / Navigation (Desktop) */}
      <div className="hidden md:flex fixed left-0 top-9 bottom-0 w-24 bg-black/40 border-r border-white/5 flex-col items-center py-10 z-50 backdrop-blur-xl">
        <div className="w-12 h-12 bg-blue-500/20 rounded-2xl flex items-center justify-center mb-12">
          <ShieldCheck className="w-6 h-6 text-blue-400" />
        </div>

        <div className="flex flex-col gap-6 flex-1">
          <button 
            onClick={() => setActiveTab('notifications')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'notifications' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
          >
            <Inbox className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setActiveTab('system')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'system' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
          >
            <Settings className="w-6 h-6" />
          </button>
        </div>

        <button 
          onClick={() => setIsAuthenticated(false)}
          className="p-4 rounded-2xl text-slate-500 hover:text-red-500 hover:bg-red-500/10 transition-all"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Navigation (Bottom Bar) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#020617]/90 backdrop-blur-2xl border-t border-white/10 flex justify-around items-center px-6 z-50">
        <button 
          onClick={() => setActiveTab('notifications')}
          className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'notifications' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <Inbox className="w-6 h-6" />
          <span className="text-[8px] font-black uppercase tracking-widest">Queue</span>
        </button>
        <button 
          onClick={() => setActiveTab('system')}
          className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'system' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <Settings className="w-6 h-6" />
          <span className="text-[8px] font-black uppercase tracking-widest">System</span>
        </button>
        <button 
          onClick={() => setIsAuthenticated(false)}
          className="flex flex-col items-center gap-1 text-slate-500"
        >
          <ArrowLeft className="w-6 h-6" />
          <span className="text-[8px] font-black uppercase tracking-widest">Exit</span>
        </button>
      </div>

      {/* Main Content */}
      <main className="md:ml-24 p-4 sm:p-8 md:p-12 lg:p-20">
        <header className="mb-16 flex justify-between items-end">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-widest border border-emerald-500/20 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Super Admin Active
            </div>
            <h1 className="text-5xl md:text-7xl font-bold font-display tracking-tight">Command <span className="text-gradient-blue">Center</span></h1>
          </div>
          <div className="hidden md:block text-right">
            <p className="text-slate-500 font-mono text-xs mb-1 uppercase tracking-widest">Network Status</p>
            <p className="text-emerald-500 font-black text-sm uppercase">All Systems Nominal</p>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'notifications' ? (
            <motion.div 
              key="notifications"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/5">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <Bell className="w-6 h-6 text-blue-400" /> Interaction Queue
                </h2>
                <div className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-400">
                  {notifications.filter(n => n.status === 'unread').length} Unread
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-32">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                </div>
              ) : notifications.length === 0 ? (
                <div className="text-center py-32 bg-white/5 rounded-[40px] border border-dashed border-white/10">
                  <p className="text-slate-500 font-medium">No system notifications found in the matrix.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {notifications.map(notification => (
                    <div 
                      key={notification.id}
                      className={`p-8 rounded-[40px] bg-white/5 border transition-all hover:bg-white/10 flex flex-col md:flex-row gap-8 items-start md:items-center ${notification.status === 'unread' ? 'border-blue-500/50 shadow-lg shadow-blue-500/5' : 'border-white/10'}`}
                    >
                      <div className="flex items-center gap-6 flex-1">
                        <div className={`w-16 h-16 rounded-3xl flex items-center justify-center border shadow-inner ${
                          notification.type === 'contact_form' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 
                          notification.type === 'system_alert' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                          notification.type === 'mentor_interest' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                          notification.type === 'query_portal' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                          'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        }`}>
                          {notification.type === 'system_alert' ? <ShieldAlert className="w-8 h-8" /> : 
                           notification.type === 'mentor_interest' ? <UserCheck className="w-8 h-8" /> :
                           notification.type === 'query_portal' ? <MessageSquare className="w-8 h-8" /> :
                           <Mail className="w-8 h-8" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-3 mb-1">
                             <span className={`text-[10px] font-black uppercase tracking-widest ${
                               notification.type === 'system_alert' ? 'text-red-500' : 
                               notification.type === 'mentor_interest' ? 'text-amber-500' : 
                               notification.type === 'query_portal' ? 'text-blue-500' :
                               'text-indigo-500'
                             }`}>
                               {notification.type.replace('_', ' ')}
                             </span>
                             <span className="text-[10px] text-slate-600 font-mono flex items-center gap-1.5"><Clock className="w-3 h-3" /> {notification.createdAt?.toDate ? new Date(notification.createdAt.toDate()).toLocaleString() : 'Recent'}</span>
                          </div>
                          <h4 className="text-xl md:text-2xl font-bold text-white mb-2">{notification.subject || 'System Event Alert'}</h4>
                          <div className="flex items-center gap-4 text-sm font-medium text-slate-400">
                             <span className="font-bold text-slate-200">{notification.fromName || 'Anonymous User'}</span>
                             {notification.fromEmail && <span>({notification.fromEmail})</span>}
                          </div>
                        </div>
                      </div>

                      <div className="w-full md:w-1/3 p-6 rounded-3xl bg-black/40 border border-white/5">
                        <p className="text-sm text-slate-300 leading-relaxed font-medium italic">"{notification.message}"</p>
                      </div>

                      <div className="flex gap-3 w-full md:w-auto">
                        {notification.status === 'unread' && (
                          <button 
                            onClick={() => handleMarkHandled(notification.id)}
                            className="flex-1 md:flex-none px-6 py-3 rounded-2xl bg-blue-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-blue-500 shadow-xl"
                          >
                            Mark Handled
                          </button>
                        )}
                        <button 
                          onClick={() => handleDelete(notification.id)}
                          className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:text-red-500 hover:bg-red-500/10 transition-all"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="system"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <AdminPortal />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
