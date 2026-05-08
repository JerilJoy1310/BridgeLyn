import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, 
  ShieldCheck, 
  Eye, 
  Users, 
  Briefcase, 
  Home, 
  Mail, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { db, auth } from '../firebase';
import { doc, getDoc, updateDoc, setDoc, serverTimestamp, collection, addDoc, query, where } from 'firebase/firestore';
import { sendEmail } from '../services/emailService';
import { Notification, NotificationType } from './Notification';

interface BackgroundData {
  fatherName: string;
  fatherProfession: string;
  motherName: string;
  motherProfession: string;
  personalNotes: string;
}

export default function PrivateInsightModule({ targetUserId }: { targetUserId: string }) {
  const [data, setData] = useState<BackgroundData>({
    fatherName: '',
    fatherProfession: '',
    motherName: '',
    motherProfession: '',
    personalNotes: ''
  });
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [requestStatus, setRequestStatus] = useState<'none' | 'pending' | 'approved' | 'rejected'>('none');
  const [saving, setSaving] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  const isOwner = auth.currentUser?.uid === targetUserId;

  useEffect(() => {
    const checkStatus = async () => {
      if (!auth.currentUser) return;
      
      // 1. Get user role
      const userSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
      const role = userSnap.data()?.role;
      setUserRole(role);

      // 2. Head admin check
      if (auth.currentUser.email === 'vuegenixtech@gmail.com' || role === 'admin') {
        setHasAccess(true);
      }

      // 3. Fetch data if owner
      if (isOwner || auth.currentUser.email === 'vuegenixtech@gmail.com' || auth.currentUser.email === 'jeriljoyjoseph2000@gmail.com') {
        const snap = await getDoc(doc(db, 'private_insights', targetUserId));
        if (snap.exists()) setData(snap.data() as BackgroundData);
      }

      // 4. Check for existing access request
      if (!isOwner) {
        try {
          const { getDoc } = await import('firebase/firestore');
          const reqRef = doc(db, 'access_requests', `${auth.currentUser.uid}_${targetUserId}`);
          const snap = await getDoc(reqRef);
          if (snap.exists()) {
            const status = snap.data().status;
            setRequestStatus(status);
            if (status === 'approved') {
              setHasAccess(true);
              // Fetch data if approved
              const s = await getDoc(doc(db, 'private_insights', targetUserId));
              if (s.exists()) setData(s.data() as BackgroundData);
            }
          }
        } catch (err) {
          console.error("PrivateInsight: Access check failed", err);
        }
      }
      setLoading(false);
    };

    checkStatus();
  }, [targetUserId, auth.currentUser, isOwner]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'private_insights', targetUserId), {
        ...data,
        updatedAt: serverTimestamp()
      });
      setNotification({ message: 'Sync Successful', type: 'success' });
    } catch (err) {
      console.error(err);
      setNotification({ message: 'Request in queue', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const requestAccess = async () => {
    if (!auth.currentUser) return;
    
    try {
      await setDoc(doc(db, 'access_requests', `${auth.currentUser.uid}_${targetUserId}`), {
        requesterId: auth.currentUser.uid,
        requesterEmail: auth.currentUser.email,
        targetUserId,
        status: 'pending',
        type: 'private_insight',
        createdAt: serverTimestamp()
      });
      
      // Notify Admin
      await sendEmail(
        'vuegenixtech@gmail.com',
        'URGENT: Private Access Request',
        `
          <div style="font-family: sans-serif; padding: 20px; border: 2px solid #6366f1; border-radius: 20px;">
            <h2 style="color: #6366f1;">New Access Request</h2>
            <p><strong>Requester:</strong> ${auth.currentUser.email}</p>
            <p><strong>Target User ID:</strong> ${targetUserId}</p>
            <p>A recruiter/mentor is requesting access to private background insights.</p>
            <div style="margin: 20px 0; padding: 15px; background: #f8fafc; border-radius: 10px;">
              Please log in to the admin portal to approve or reject this request.
            </div>
            <a href="${window.location.origin}/dashboard" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Review Request</a>
          </div>
        `
      );

      setRequestStatus('pending');
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOwner && !hasAccess) {
    return (
      <div className="p-12 rounded-[50px] bg-slate-900/50 border border-white/5 backdrop-blur-3xl text-center space-y-8 relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-fuchsia-500/5 -z-10 group-hover:scale-125 transition-transform duration-1000" />
        <div className="w-24 h-24 rounded-[32px] bg-white/5 flex items-center justify-center mx-auto border border-white/10 relative">
          <Lock className="w-10 h-10 text-slate-500" />
          <motion.div 
            animate={{ opacity: [0.1, 0.4, 0.1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 bg-blue-500/20 rounded-[32px] blur-xl"
          />
        </div>
        <div className="space-y-4 max-w-md mx-auto">
          <h3 className="text-3xl font-bold text-white tracking-tight">Personal <span className="text-indigo-400">Insights</span> Module</h3>
          <p className="text-sm text-slate-400 leading-relaxed font-medium">This encrypted layer contains background context restricted to verified mentors and approved recruiters only.</p>
        </div>
        
        {requestStatus === 'pending' ? (
          <div className="inline-flex items-center gap-3 px-8 py-4 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-500 font-bold uppercase text-[10px] tracking-widest shadow-xl">
            <Clock className="w-5 h-5 animate-pulse" /> Awaiting Administrative Sync
          </div>
        ) : (
          <button 
            onClick={requestAccess}
            className="group relative px-10 py-5 rounded-[24px] bg-white text-indigo-950 font-black uppercase tracking-[0.2em] text-xs hover:scale-105 transition-all shadow-2xl overflow-hidden"
          >
            <div className="absolute inset-0 bg-indigo-600 translate-y-full group-hover:translate-y-0 transition-transform duration-500 -z-10" />
            <span className="group-hover:text-white transition-colors flex items-center gap-3">
              Request Authorized Access <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        )}
        
        <div className="flex justify-center gap-8 pt-4">
           {[
             { label: 'Family Data', icon: Home },
             { label: 'Roots Node', icon: Users },
             { label: 'Admin Verified', icon: ShieldCheck }
           ].map((item, i) => (
             <div key={i} className="flex flex-col items-center gap-1.5 opacity-40">
               <item.icon className="w-4 h-4" />
               <span className="text-[8px] font-black uppercase tracking-tighter">{item.label}</span>
             </div>
           ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-12 rounded-[50px] bg-white/5 border border-white/10 backdrop-blur-3xl space-y-12">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      <div className="flex items-center justify-between border-b border-white/5 pb-8">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-[24px] bg-indigo-500/10 flex items-center justify-center text-indigo-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white tracking-tight">Roots & Background</h3>
            <p className="text-sm text-slate-500 font-medium">Confidential insights module - Secure Interface</p>
          </div>
        </div>
        {!isOwner && (
          <div className="px-6 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Access Granted
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Family Details */}
        <div className="space-y-8">
          <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] flex items-center gap-2">
            <Home className="w-4 h-4" /> Family Lineage
          </h4>
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Father's Full Name</label>
              <input 
                type="text" 
                readOnly={!isOwner}
                className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm font-medium"
                value={data.fatherName}
                onChange={(e) => setData(p => ({ ...p, fatherName: e.target.value }))}
                placeholder="Name"
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Father's Profession</label>
              <input 
                type="text" 
                readOnly={!isOwner}
                className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm font-medium"
                value={data.fatherProfession}
                onChange={(e) => setData(p => ({ ...p, fatherProfession: e.target.value }))}
                placeholder="Profession"
              />
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <h4 className="text-[10px] font-black text-fuchsia-400 uppercase tracking-[0.2em] flex items-center gap-2">
            <Users className="w-4 h-4" /> Maternal Node
          </h4>
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Mother's Full Name</label>
              <input 
                type="text" 
                readOnly={!isOwner}
                className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-fuchsia-500 transition-all text-sm font-medium"
                value={data.motherName}
                onChange={(e) => setData(p => ({ ...p, motherName: e.target.value }))}
                placeholder="Name"
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Mother's Profession</label>
              <input 
                type="text" 
                readOnly={!isOwner}
                className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-fuchsia-500 transition-all text-sm font-medium"
                value={data.motherProfession}
                onChange={(e) => setData(p => ({ ...p, motherProfession: e.target.value }))}
                placeholder="Profession"
              />
            </div>
          </div>
        </div>

        {/* Notes Section */}
        <div className="md:col-span-2 space-y-4">
           <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Extended Personal Insights / Context</label>
           <textarea 
             readOnly={!isOwner}
             rows={4}
             className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-[32px] text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium resize-none italic"
             placeholder="Additional context about background, challenges, or unique story..."
             value={data.personalNotes}
             onChange={(e) => setData(p => ({ ...p, personalNotes: e.target.value }))}
           />
        </div>
      </div>

      {isOwner && (
        <div className="pt-8 border-t border-white/5 flex justify-end">
          <button 
            onClick={handleSave}
            disabled={saving}
            className="px-12 py-5 rounded-[24px] bg-white text-indigo-950 font-black uppercase tracking-[0.2em] text-xs hover:scale-105 active:scale-95 transition-all shadow-xl flex items-center gap-3"
          >
            {saving ? <Clock className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-6 h-6" />}
            Sync Private Details
          </button>
        </div>
      )}
    </div>
  );
}
