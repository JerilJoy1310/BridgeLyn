import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, setDoc, doc, updateDoc, deleteDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { 
  Users,
  User as UserIcon,
  ShieldCheck, 
  Lock, 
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
import { Notification, NotificationType } from './Notification';
import AdminPortal from './AdminPortal';

export default function SuperAdminPortal() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'notifications' | 'system' | 'admin-team'>('notifications');
  const [filterMode, setFilterMode] = useState<'pending' | 'all'>('all');
  const [authorizedAdmins, setAuthorizedAdmins] = useState<any[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [isAdminAdding, setIsAdminAdding] = useState(false);
  const [uiNotification, setUiNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  // Secret password - in production this should be managed via Firebase Auth roles
  // but fulfilling the "username password kind" request for the demo
  const ADMIN_PASSWORD = "BridgelynSuperAdmin2024"; 

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setError('');
      
      // Auto-promote to super_admin in Firestore if possible
      if (auth.currentUser) {
        try {
          const isHardcoded = [
            'jeriljoyjoseph2000@gmail.com', 
            'adminbridgelyn@gmail.com',
            'vuegenixtech@gmail.com'
          ].includes(auth.currentUser.email?.toLowerCase() || '');

          if (isHardcoded) {
            await updateDoc(doc(db, 'users', auth.currentUser.uid), {
              role: 'super_admin',
              isAuthorized: true,
              isAdmin: true
            });
          }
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

    const unsubNotifs = onSnapshot(
      collection(db, 'system_notifications'),
      (snap) => {
        const docs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Sort in memory to avoid index requirements
        setNotifications(docs.sort((a: any, b: any) => {
          const tA = (a.createdAt?.seconds || 0);
          const tB = (b.createdAt?.seconds || 0);
          return tB - tA;
        }));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        console.error("System notifications sync failed:", err);
        setUiNotification({ message: 'Failed to sync system alerts.', type: 'error' });
      }
    );

    return () => unsubNotifs();
  }, [isAuthenticated]);

  React.useEffect(() => {
    if (!isAuthenticated) return;

    const unsub = onSnapshot(
      collection(db, 'authorized_admins'), 
      (snap) => {
        setAuthorizedAdmins(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      },
      (err) => {
        console.error("Admin list sync failed:", err);
        setUiNotification({ message: 'Failed to sync authorized admin list.', type: 'error' });
      }
    );

    return () => unsub();
  }, [isAuthenticated]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newAdminEmail.trim().toLowerCase();
    if (!email) return;

    if (authorizedAdmins.some(a => a.email === email)) {
      alert(`Admin ${email} is already whitelisted.`);
      return;
    }

    setIsAdminAdding(true);
    try {
      // Use email as doc ID for easy lookup
      await setDoc(doc(db, 'authorized_admins', email), {
        email: email,
        status: 'approved',
        addedBy: auth.currentUser?.email || 'SuperAdmin',
        createdAt: serverTimestamp()
      });
      setNewAdminEmail('');
      setUiNotification({ message: `Admin ${email} authorized successfully.`, type: 'success' });
    } catch (err) {
      console.error("Failed to add admin:", err);
      setUiNotification({ message: 'Authorization failed. Permission denied or network error.', type: 'error' });
    } finally {
      setIsAdminAdding(false);
    }
  };

  const handleRevokeAdmin = async (email: string) => {
    if (window.confirm(`Revoke admin access for ${email}?`)) {
      await deleteDoc(doc(db, 'authorized_admins', email.toLowerCase()));
    }
  };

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
      <AnimatePresence>
        {uiNotification && (
          <Notification 
            message={uiNotification.message}
            type={uiNotification.type}
            onClose={() => setUiNotification(null)}
          />
        )}
      </AnimatePresence>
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
          <button 
            onClick={() => setActiveTab('admin-team')}
            className={`p-4 rounded-2xl transition-all ${activeTab === 'admin-team' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
          >
            <Users className="w-6 h-6" />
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
          onClick={() => setActiveTab('admin-team')}
          className={`flex flex-col items-center gap-1 transition-all ${activeTab === 'admin-team' ? 'text-blue-400' : 'text-slate-500'}`}
        >
          <Users className="w-6 h-6" />
          <span className="text-[8px] font-black uppercase tracking-widest">Admins</span>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-6">
                    <Inbox className="w-6 h-6" />
                  </div>
                  <p className="text-3xl font-black mb-1">{notifications.length}</p>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Inquiries</p>
                </div>
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-400 mb-6">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <p className="text-3xl font-black mb-1">{notifications.filter(n => n.type === 'mentor_interest').length}</p>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Mentor Interests</p>
                </div>
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-6">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <p className="text-3xl font-black mb-1">{notifications.filter(n => n.status === 'handled').length}</p>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Handled Tasks</p>
                </div>
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10">
                  <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-400 mb-6">
                    <Users className="w-6 h-6" />
                  </div>
                  <p className="text-3xl font-black mb-1">{authorizedAdmins.length}</p>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Admin Team</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-4 border-b border-white/5 gap-4">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <Bell className="w-6 h-6 text-blue-400" /> Interaction Queue
                </h2>
                <div className="flex items-center gap-2 bg-white/5 p-1 rounded-2xl border border-white/10">
                  <button 
                    onClick={() => setFilterMode('all')}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filterMode === 'all' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
                  >
                    Archive
                  </button>
                  <button 
                    onClick={() => setFilterMode('pending')}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filterMode === 'pending' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
                  >
                    Active
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-32">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                </div>
              ) : notifications.filter(n => filterMode === 'pending' ? n.status !== 'handled' : true).length === 0 ? (
                <div className="text-center py-32 bg-white/5 rounded-[40px] border border-dashed border-white/10">
                  <p className="text-slate-500 font-medium">No {filterMode === 'pending' ? 'pending' : ''} messages found in the records.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {notifications
                    .filter(notification => filterMode === 'pending' ? notification.status !== 'handled' : true)
                    .map(notification => (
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
          ) : activeTab === 'admin-team' ? (
            <motion.div
              key="admin-team"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 md:space-y-12"
            >
              <div className="bg-white/5 rounded-[32px] md:rounded-[40px] border border-white/10 p-5 md:p-12">
                <div className="w-full">
                  <h2 className="text-2xl md:text-3xl font-bold mb-3 md:mb-4 flex items-center gap-3">
                    <Users className="w-6 h-6 md:w-8 h-8 text-blue-400" /> Authorized Admin Whitelist
                  </h2>
                  <p className="text-slate-400 text-sm md:text-base mb-8 md:mb-10">Only email addresses listed here can access the Bridgelyn Admin Portal.</p>

                  <form onSubmit={handleAddAdmin} className="flex flex-col sm:flex-row gap-3 mb-10 md:mb-12 max-w-2xl">
                    <div className="relative flex-1 group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-blue-400 transition-colors" />
                      <input 
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="admin@bridgelyn.com"
                        className="w-full bg-black/40 border border-white/10 rounded-xl md:rounded-2xl py-3.5 pl-12 pr-6 text-sm text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={isAdminAdding}
                      className="px-6 py-3.5 rounded-xl md:rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-[10px] tracking-widest shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      {isAdminAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                      Authorize
                    </button>
                  </form>

                  <div className="space-y-4">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2 mb-2">Active Administrative Staff</h3>
                    
                    {authorizedAdmins.length === 0 ? (
                      <div className="text-center py-24 bg-black/20 rounded-[32px] border border-dashed border-white/5">
                        <UserIcon className="w-12 h-12 text-slate-800 mx-auto mb-6" />
                        <p className="text-slate-600 text-sm font-medium">No system administrators detected.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto -mx-5 md:mx-0 rounded-[32px] md:rounded-[40px] border border-white/10 bg-[#020617]/50 backdrop-blur-xl">
                        <table className="w-full text-left border-collapse min-w-[950px]">
                          <thead>
                            <tr className="border-b border-white/10 bg-white/5">
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] min-w-[350px]">Administrator Identity</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Matrix Status</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Assignment Context</th>
                              <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">Access Controls</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {authorizedAdmins.map((admin) => (
                              <tr key={admin.id} className="group hover:bg-white/5 transition-all">
                                <td className="px-10 py-10">
                                  <div className="flex items-center gap-6">
                                    <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/10 group-hover:scale-110 transition-transform">
                                      <Mail className="w-8 h-8" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-bold text-white text-xl tracking-tight mb-1 truncate">{admin.email}</p>
                                      <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest ont-mono">Core Protocol Access</p>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-10 py-10">
                                  <div className="space-y-1.5">
                                    <div className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em]">Timestamp</div>
                                    <div className="flex items-center gap-2 text-slate-300 font-mono text-xs">
                                      <Clock className="w-3.5 h-3.5" />
                                      {admin.createdAt?.toDate ? new Date(admin.createdAt.toDate()).toLocaleString() : 'LEGACY SOURCE'}
                                    </div>
                                  </div>
                                </td>
                                <td className="px-10 py-10">
                                  <div className="space-y-1.5">
                                    <div className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em]">Origin Agent</div>
                                    <div className="flex items-center gap-2">
                                      <ShieldCheck className="w-3.5 h-3.5 text-blue-500/50" />
                                      <span className="text-xs text-slate-400 font-medium whitespace-nowrap">{admin.addedBy}</span>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-10 py-10 text-right">
                                  {admin.id === auth.currentUser?.email?.toLowerCase() ? (
                                    <span className="px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] font-black uppercase tracking-widest">Self Node</span>
                                  ) : (
                                    <button 
                                      onClick={() => handleRevokeAdmin(admin.id)}
                                      className="px-6 py-3 rounded-2xl bg-red-500/10 border border-red-500/10 text-red-500 font-black uppercase text-[10px] tracking-widest hover:bg-red-500 hover:text-white transition-all shadow-xl shadow-red-500/5"
                                    >
                                      Revoke
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-amber-500/5 border border-amber-500/20 rounded-[32px] md:rounded-[40px] p-6 md:p-12">
                <div className="flex items-start gap-4 md:gap-6">
                  <div className="w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
                    <ShieldAlert className="w-5 h-5 md:w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-lg md:text-xl font-bold text-amber-400 mb-1 md:mb-2">Security Protocol</h4>
                    <p className="text-slate-400 text-xs md:text-sm leading-relaxed">Admin authorization grants full portal access. Only add verified personnel. Revocation is immediate.</p>
                  </div>
                </div>
              </div>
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
