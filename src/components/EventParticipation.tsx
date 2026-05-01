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
  ShieldAlert,
  ArrowLeft,
  X
} from 'lucide-react';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { awardXP, XP_VALUES } from '../services/gamification';

export default function EventParticipation({ onBack }: { onBack?: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    eventName: '',
    eventDate: '',
    feedback: '',
    participationType: 'Attendee',
    category: 'Conference',
    rating: 5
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
      setFormData({ 
        eventName: '', 
        eventDate: '', 
        feedback: '', 
        participationType: 'Attendee',
        category: 'Conference',
        rating: 5
      });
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
    <div className="max-w-3xl mx-auto space-y-12 relative px-4">
      {onBack && (
        <button 
          onClick={onBack}
          className="fixed top-8 left-8 p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all z-[100] group"
          title="Close Events"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
        </button>
      )}

      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em]">
          <Award className="w-4 h-4" /> Earn Achievement Points
        </div>
        <h2 className="text-4xl md:text-5xl font-bold text-white font-display tracking-tight">Verify Your Participation</h2>
        <p className="text-slate-400">Earn +{XP_VALUES.EVENT_PARTICIPATION} XP for attending conferences, webinars, or workshops.</p>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-500" />
            Upcoming Community Events
          </h3>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Live Schedule</span>
        </div>
        <div className="overflow-hidden rounded-[32px] border border-white/5 bg-white/5 backdrop-blur-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5">
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Event</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Date</th>
                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">XP Reward</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {[
                { name: 'BridgeLyn Tech Summit', date: 'Oct 15, 2024', xp: 200 },
                { name: 'Future AI Webinar', date: 'Oct 22, 2024', xp: 50 },
                { name: 'Global Hackathon 2024', date: 'Nov 05, 2024', xp: 500 },
                { name: 'Career Roadmap Workshop', date: 'Nov 12, 2024', xp: 100 }
              ].map((ev, i) => (
                <tr key={i} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{ev.name}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs text-slate-400 font-medium">{ev.date}</div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-xs font-black text-emerald-400">+{ev.xp} XP</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-8 md:p-12 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl shadow-2xl space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Event Category</label>
            <select 
              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm appearance-none cursor-pointer"
              value={formData.category}
              onChange={(e) => setFormData(p => ({ ...p, category: e.target.value }))}
            >
              <option value="Conference">Conference</option>
              <option value="Webinar">Webinar</option>
              <option value="Workshop">Workshop</option>
              <option value="Hackathon">Hackathon</option>
              <option value="Seminar">Seminar</option>
            </select>
          </div>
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

        <div className="space-y-4">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest px-1">Feedback Quality / Self-Rating</label>
          <div className="flex items-center gap-4">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setFormData(p => ({ ...p, rating: star }))}
                className={`p-3 rounded-xl transition-all ${formData.rating >= star ? 'bg-amber-500/10 text-amber-500 shadow-lg shadow-amber-500/10' : 'bg-white/5 text-slate-600'}`}
              >
                <Star className={`w-6 h-6 ${formData.rating >= star ? 'fill-amber-500' : ''}`} />
              </button>
            ))}
            <span className="ml-4 text-sm font-bold text-slate-400">
              {formData.rating === 5 ? 'Excellent Learning' : 
               formData.rating === 4 ? 'Good Insights' :
               formData.rating === 3 ? 'Average Session' :
               formData.rating === 2 ? 'Low Impact' : 'Very Poor'}
            </span>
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
