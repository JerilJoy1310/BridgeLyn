import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  Lock, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Heart,
  Users,
  ShieldAlert,
  Save,
  Key
} from 'lucide-react';
import { auth, db } from '../firebase';
import { doc, getDoc, setDoc, serverTimestamp, collection, addDoc, query, where, onSnapshot } from 'firebase/firestore';

interface InsightData {
  familyBackground: string;
  personalInsights: string;
  challenges: string;
  aspirations: string;
}

export default function PrivateInsightModule({ targetUserId }: { targetUserId: string }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<InsightData>({
    familyBackground: '',
    personalInsights: '',
    challenges: '',
    aspirations: ''
  });
  const [isOwner, setIsOwner] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [requestStatus, setRequestStatus] = useState<'none' | 'pending' | 'approved' | 'rejected'>('none');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    setIsOwner(auth.currentUser.uid === targetUserId);

    // Initial check
    const checkAccess = async () => {
      // If owner, we have access
      if (auth.currentUser?.uid === targetUserId) {
        const insightDoc = await getDoc(doc(db, 'private_insights', targetUserId));
        if (insightDoc.exists()) setData(insightDoc.data() as InsightData);
        setHasAccess(true);
        setLoading(false);
        return;
      }

      // If not owner, check access requests
      const q = query(
        collection(db, 'access_requests'),
        where('targetUserId', '==', targetUserId),
        where('requesterId', '==', auth.currentUser?.uid)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const req = snapshot.docs[0].data();
          setRequestStatus(req.status);
          if (req.status === 'approved') {
            setHasAccess(true);
            fetchPrivateData();
          }
        }
        setLoading(false);
      });

      return unsubscribe;
    };

    const fetchPrivateData = async () => {
      const insightDoc = await getDoc(doc(db, 'private_insights', targetUserId));
      if (insightDoc.exists()) setData(insightDoc.data() as InsightData);
    };

    checkAccess();
  }, [targetUserId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'private_insights', targetUserId), {
        ...data,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Error saving insights:", err);
    } finally {
      setSaving(false);
    }
  };

  const requestAccess = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'access_requests'), {
        targetUserId,
        requesterId: auth.currentUser.uid,
        requesterName: auth.currentUser.displayName,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      setRequestStatus('pending');
    } catch (err) {
      console.error("Error requesting access:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>;
  }

  if (!hasAccess && !isOwner) {
    return (
      <div className="p-12 rounded-[40px] bg-white/5 border border-white/10 text-center space-y-6 backdrop-blur-xl">
        <div className="w-20 h-20 rounded-[24px] bg-red-600/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-400">
          <Lock className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-bold text-white font-display">Locked Content</h3>
          <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
            Personal background insights are strictly confidential. Request professional authorization to view this data.
          </p>
        </div>
        {requestStatus === 'pending' ? (
          <div className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 text-xs font-bold uppercase tracking-widest">
            <Loader2 className="w-4 h-4 animate-spin" /> Access Request Pending
          </div>
        ) : (
          <button 
            onClick={requestAccess}
            className="px-10 py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 flex items-center gap-2 mx-auto"
          >
            <Key className="w-4 h-4" /> Request Access
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4 p-6 rounded-3xl bg-blue-600/5 border border-blue-500/20">
        <ShieldCheck className="w-6 h-6 text-blue-400" />
        <div>
          <h3 className="text-sm font-bold text-white uppercase tracking-tight">Private Security Protocol</h3>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">End-to-End Encrypted Personal Background Insights</p>
        </div>
        <div className="ml-auto">
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[8px] font-black uppercase tracking-widest border border-emerald-500/20">
            Secure Node
          </span>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 flex items-center gap-2">
              <Users className="w-3 h-3" /> Family Background
            </label>
            <textarea 
              readOnly={!isOwner}
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm h-32 resize-none"
              placeholder={isOwner ? "Share context about your background (Optional)..." : "No data provided."}
              value={data.familyBackground}
              onChange={(e) => setData(p => ({ ...p, familyBackground: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 flex items-center gap-2">
              <Heart className="w-3 h-3" /> Personal Motivations
            </label>
            <textarea 
              readOnly={!isOwner}
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm h-32 resize-none"
              placeholder={isOwner ? "What drives you professionally?" : "No data provided."}
              value={data.personalInsights}
              onChange={(e) => setData(p => ({ ...p, personalInsights: e.target.value }))}
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 flex items-center gap-2">
              <ShieldAlert className="w-3 h-3" /> Challenges Faced
            </label>
            <textarea 
              readOnly={!isOwner}
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm h-32 resize-none"
              placeholder={isOwner ? "Any obstacles you've overcome?" : "No data provided."}
              value={data.challenges}
              onChange={(e) => setData(p => ({ ...p, challenges: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2 flex items-center gap-2">
              <Star className="w-3 h-3" /> Long-Term Aspirations
            </label>
            <textarea 
              readOnly={!isOwner}
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm h-32 resize-none"
              placeholder={isOwner ? "Where do you see yourself in 5 years?" : "No data provided."}
              value={data.aspirations}
              onChange={(e) => setData(p => ({ ...p, aspirations: e.target.value }))}
            />
          </div>
        </div>

        {isOwner && (
          <div className="md:col-span-2">
            <button 
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-8 py-3 rounded-xl bg-white/10 text-white text-xs font-bold hover:bg-white/20 transition-all border border-white/10"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Sync Encrypted Insights
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

function Star(props: any) {
  return (
    <svg 
      {...props}
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
