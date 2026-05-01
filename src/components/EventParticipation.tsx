import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Award, 
  Upload, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  Star,
  FileText,
  Send,
  Calendar,
  ShieldAlert
} from 'lucide-react';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { awardXP, XP_VALUES } from '../services/gamification';

export default function EventParticipation() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    eventName: '',
    eventDate: '',
    feedback: '',
    participationType: 'Attendee'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setIsSubmitting(true);
    try {
      // 1. Log participation
      await addDoc(collection(db, 'event_participation'), {
        userId: auth.currentUser.uid,
        ...formData,
        status: 'pending_verification',
        createdAt: serverTimestamp()
      });

      // 2. Award XP immediately for the effort (verification can follow)
      await awardXP(auth.currentUser.uid, XP_VALUES.EVENT_PARTICIPATION, `Participation in ${formData.eventName}`);

      setSuccess(true);
      setFormData({ eventName: '', eventDate: '', feedback: '', participationType: 'Attendee' });
    } catch (error) {
      console.error("Error submitting participation:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <div className="w-24 h-24 rounded-full bg-emerald-500/20 flex items-center justify-center border-4 border-emerald-500/20">
          <CheckCircle2 className="w-12 h-12 text-emerald-500" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-white mb-2 font-display">Participation Logged!</h2>
          <p className="text-slate-400">Your points have been added to your profile. Verification is in progress.</p>
        </div>
        <button 
          onClick={() => setSuccess(false)}
          className="px-8 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all"
        >
          Submit Another
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-12">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em]">
          <Award className="w-4 h-4" /> Earn Achievement Points
        </div>
        <h2 className="text-4xl md:text-5xl font-bold text-white font-display tracking-tight">Verify Your Participation</h2>
        <p className="text-slate-400">Earn +{XP_VALUES.EVENT_PARTICIPATION} XP for attending conferences, webinars, or workshops.</p>
      </div>

      <form onSubmit={handleSubmit} className="p-8 md:p-12 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl shadow-2xl space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Event Name</label>
            <input 
              type="text" 
              required
              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm"
              placeholder="e.g. Google I/O, AI Summit 24"
              value={formData.eventName}
              onChange={(e) => setFormData(p => ({ ...p, eventName: e.target.value }))}
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Event Date</label>
            <input 
              type="date" 
              required
              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm cursor-pointer"
              value={formData.eventDate}
              onChange={(e) => setFormData(p => ({ ...p, eventDate: e.target.value }))}
            />
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Your Feedback / Learnings</label>
          <textarea 
            required
            rows={4}
            className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm resize-none"
            placeholder="Tell us what you learned or how it helped you grow professionally..."
            value={formData.feedback}
            onChange={(e) => setFormData(p => ({ ...p, feedback: e.target.value }))}
          />
        </div>

        <div className="space-y-4">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Proof of Participation</label>
          <div className="p-8 border-2 border-dashed border-white/10 rounded-[32px] bg-white/5 hover:border-blue-500/50 hover:bg-blue-600/5 transition-all text-center cursor-pointer group">
            <div className="flex flex-col items-center space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-blue-600/10 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Upload Certificate or Email Confirmation</p>
                <p className="text-xs text-slate-500 mt-1">PDF, JPG or PNG (Max 5MB)</p>
              </div>
            </div>
          </div>
        </div>

        <button 
          type="submit"
          disabled={isSubmitting}
          className="w-full py-5 rounded-3xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-blue-600/20 disabled:opacity-50"
        >
          {isSubmitting ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <>
              <Send className="w-5 h-5" />
              Submit Log for Points
            </>
          )}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-white/5 border border-white/10 flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-500"><Star className="w-5 h-5" /></div>
          <div className="text-xs text-slate-400 font-medium">Verified by AI & Mentors</div>
        </div>
        <div className="p-6 rounded-3xl bg-white/5 border border-white/10 flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500"><ShieldAlert className="w-5 h-5" /></div>
          <div className="text-xs text-slate-400 font-medium">Secured Data Encryption</div>
        </div>
        <div className="p-6 rounded-3xl bg-white/5 border border-white/10 flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500"><Calendar className="w-5 h-5" /></div>
          <div className="text-xs text-slate-400 font-medium">24/7 Support Desk</div>
        </div>
      </div>
    </div>
  );
}
