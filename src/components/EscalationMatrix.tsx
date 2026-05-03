import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertTriangle, 
  ChevronRight, 
  MessageSquare, 
  History, 
  Send, 
  Loader2,
  CheckCircle2,
  ShieldAlert,
  Clock
} from 'lucide-react';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp, query, where, orderBy } from 'firebase/firestore';
import { useCollection } from 'react-firebase-hooks/firestore';

const ESCALATION_LEVELS = [
  { level: 1, label: 'Level 1: Mentor Support', desc: 'Direct issue resolution with assigned mentor.', color: 'blue' },
  { level: 2, label: 'Level 2: Lead Mentor', desc: 'Escalation to domain lead for intervention.', color: 'amber' },
  { level: 3, label: 'Level 3: Bridgelyn Admin', desc: 'Critical review by platform administrators.', color: 'red' }
];

export default function EscalationMatrix() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    issueType: 'Communication',
    description: '',
    mentorId: ''
  });

  const [ticketsValue] = useCollection(
    auth.currentUser 
      ? query(collection(db, 'escalations'), where('userId', '==', auth.currentUser.uid), orderBy('createdAt', 'desc'))
      : null
  );

  const tickets = ticketsValue?.docs.map(doc => ({ id: doc.id, ...doc.data() })) || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'escalations'), {
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        subject: formData.issueType,
        ...formData,
        status: 'open',
        level: 1,
        urgency: 'routine',
        createdAt: serverTimestamp()
      });
      setSubmitted(true);
      setFormData({ issueType: 'Communication', description: '', mentorId: '' });
    } catch (err) {
      console.error("Error raising escalation:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <div className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl">
            <h3 className="text-xl font-bold text-white mb-6 font-display flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-400" /> Escalation Flow
            </h3>
            <div className="space-y-4">
              {ESCALATION_LEVELS.map((level) => (
                <div key={level.level} className="p-4 rounded-2xl bg-white/5 border border-white/10 relative group hover:bg-white/10 transition-all">
                  <div className="flex items-center gap-4">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                      level.level === 1 ? 'bg-blue-600/20 text-blue-400' :
                      level.level === 2 ? 'bg-amber-600/20 text-amber-400' :
                      'bg-red-600/20 text-red-400'
                    }`}>
                      {level.level}
                    </div>
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-white">{level.label}</h4>
                      <p className="text-[10px] text-slate-500">{level.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 p-4 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-[10px] text-blue-200/80 leading-relaxed italic">
              "Bridgelyn maintains a zero-tolerance policy for unprofessional conduct. All tickets are logged and reviewed within 24-48 working hours."
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <div className="p-10 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl shadow-2xl">
            <h3 className="text-2xl font-bold text-white mb-8 font-display">Raise Professional Issue</h3>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">Issue Category</label>
                  <select 
                    className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm"
                    value={formData.issueType}
                    onChange={(e) => setFormData(prev => ({ ...prev, issueType: e.target.value }))}
                  >
                    <option value="Communication">Communication Lag</option>
                    <option value="Unprofessionalism">Unprofessional Conduct</option>
                    <option value="Content">Irrelevant Content</option>
                    <option value="Scheduling">Scheduling Conflicts</option>
                    <option value="Other">Other Issues</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">Assigned Mentor ID / Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. John Doe, MENT-420..."
                    className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm placeholder:text-slate-600"
                    value={formData.mentorId}
                    onChange={(e) => setFormData(prev => ({ ...prev, mentorId: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-2">Detailed Incident Report</label>
                <textarea 
                  required
                  rows={6}
                  placeholder="Please provide specific details and timestamps if possible..."
                  className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm resize-none placeholder:text-slate-600"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-2xl bg-red-600 text-white font-bold hover:bg-red-500 transition-all flex items-center justify-center gap-3 shadow-xl shadow-red-600/20 disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <AlertTriangle className="w-5 h-5" />}
                Lodge Official Complaint
              </button>
            </form>
            {submitted && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold text-center"
              >
                Ticket successfully lodged. Tracking ID: ESC-{Math.random().toString(36).substr(2, 5).toUpperCase()}
              </motion.div>
            )}
          </div>

          <div className="bg-white/5 rounded-[40px] border border-white/10 overflow-hidden backdrop-blur-xl">
            <div className="p-8 border-b border-white/5 flex items-center gap-4">
              <History className="w-6 h-6 text-slate-500" />
              <h3 className="text-xl font-bold text-white font-display">Escalation History</h3>
            </div>
            <div className="divide-y divide-white/5">
              {tickets.length === 0 ? (
                <div className="p-12 text-center text-slate-500 italic text-sm">No active or past escalation tickets found.</div>
              ) : (
                tickets.map((ticket: any) => (
                  <div key={ticket.id} className="p-6 hover:bg-white/5 transition-all group">
                    <div className="flex justify-between items-start mb-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-white">{ticket.issueType} Report</span>
                          <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                            ticket.status === 'open' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                          }`}>
                            {ticket.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {ticket.createdAt?.toDate().toLocaleDateString()}</span>
                          <span>Mentor: {ticket.mentorId}</span>
                        </div>
                      </div>
                      <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                        Level {ticket.level} Review
                      </div>
                    </div>
                    <p className="text-slate-400 text-xs line-clamp-2 italic">"{ticket.description}"</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
