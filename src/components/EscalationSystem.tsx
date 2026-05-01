import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertTriangle, 
  Send, 
  Clock, 
  CheckCircle2, 
  Shield, 
  UserX, 
  MessageSquare,
  AlertCircle,
  Hash,
  Search,
  ArrowRight
} from 'lucide-react';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const ESCALATION_LEVELS = [
  { level: 1, title: 'Assigned Mentor', desc: 'Direct resolution with your personal guide.' },
  { level: 2, title: 'Head Mentor', desc: 'Regional oversight for systemic issues.' },
  { level: 3, title: 'Admin Team', desc: 'Final executive decision and mediation.' }
];

export default function EscalationSystem() {
  const [ticket, setTicket] = useState({
    subject: '',
    targetName: '',
    description: '',
    urgency: 'medium'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'escalations'), {
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        ...ticket,
        status: 'open',
        level: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Special notification as requested
      const { sendEmail } = await import('../services/emailService');
      await sendEmail(
        'vuegenixtech@gmail.com',
        `URGENT ESCALATION: ${ticket.subject}`,
        `
          <div style="font-family: sans-serif; padding: 20px; border-left: 5px solid #ef4444; background: #fef2f2;">
            <h2 style="color: #ef4444;">Shield Protocol Activated</h2>
            <p><strong>Student:</strong> ${auth.currentUser.email}</p>
            <p><strong>Target:</strong> ${ticket.targetName}</p>
            <p><strong>Issue:</strong> ${ticket.subject}</p>
            <p style="padding: 15px; background: white; border-radius: 8px;">${ticket.description}</p>
            <p><strong>Urgency:</strong> ${ticket.urgency.toUpperCase()}</p>
            <hr>
            <p style="font-size: 12px; color: #64748b;">BridgeLyn Internal Governance Engine</p>
          </div>
        `
      );

      setSuccess(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="p-12 rounded-[50px] bg-emerald-500/10 border border-emerald-500/20 text-center space-y-6">
        <div className="w-24 h-24 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto border-4 border-emerald-500/20">
          <CheckCircle2 className="w-12 h-12 text-emerald-500" />
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl font-bold text-white font-display">Escalation Transmitted</h2>
          <p className="text-slate-400">Your ticket has been logged and the Shield Protocol has been notified.</p>
        </div>
        <button 
          onClick={() => setSuccess(false)}
          className="px-8 py-3 rounded-2xl bg-white text-slate-900 font-bold hover:scale-105 transition-all uppercase tracking-widest text-[10px]"
        >
          View Tracking Console
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <div className="relative p-12 rounded-[50px] bg-gradient-to-br from-red-600 to-rose-900 overflow-hidden shadow-2xl">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4">
             <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-[10px] font-black uppercase tracking-widest">
               <Shield className="w-4 h-4" /> Integrity Protocol
             </div>
             <h2 className="text-5xl font-bold text-white font-display tracking-tight">Escalation <span className="text-red-300">Matrix</span></h2>
             <p className="text-red-100/70 max-w-md font-medium">Ensure accountability. Raise issues regarding mentor responses or platform integrity directly to the governance team.</p>
          </div>
          <div className="flex -space-x-4">
            {ESCALATION_LEVELS.map((lev, i) => (
              <div key={i} className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xl flex items-center justify-center text-white font-black text-xl hover:scale-110 transition-transform">
                {lev.level}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
        <div className="lg:col-span-2 space-y-8">
           <div className="space-y-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <Hash className="w-5 h-5 text-red-400" /> Resolution Tiers
              </h3>
              <div className="space-y-4">
                 {ESCALATION_LEVELS.map((lev) => (
                   <div key={lev.level} className="p-6 rounded-3xl bg-white/5 border border-white/10 space-y-2">
                     <div className="flex items-center justify-between">
                       <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Tier {lev.level}</span>
                       <ArrowRight className="w-4 h-4 text-slate-700" />
                     </div>
                     <h4 className="font-bold text-white">{lev.title}</h4>
                     <p className="text-[10px] text-slate-500 font-medium">{lev.desc}</p>
                   </div>
                 ))}
              </div>
           </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-3 p-10 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl space-y-8 shadow-2xl">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Primary Subject</label>
                <input 
                  type="text" required
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="e.g. Mentor Unresponsive"
                  value={ticket.subject}
                  onChange={(e) => setTicket(p => ({ ...p, subject: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Target Personnel</label>
                <input 
                  type="text" required
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white text-sm outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="Name of Mentor/Officer"
                  value={ticket.targetName}
                  onChange={(e) => setTicket(p => ({ ...p, targetName: e.target.value }))}
                />
              </div>
           </div>

           <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Urgency Level</label>
              <div className="flex gap-4">
                 {['low', 'medium', 'high', 'critical'].map(u => (
                   <button
                    key={u}
                    type="button"
                    onClick={() => setTicket(p => ({ ...p, urgency: u }))}
                    className={`flex-1 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${
                      ticket.urgency === u ? 'bg-red-600 border-red-600 text-white' : 'bg-white/5 border-white/10 text-slate-500 hover:text-white'
                    }`}
                   >
                     {u}
                   </button>
                 ))}
              </div>
           </div>

           <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Conflict Description</label>
              <textarea 
                required
                rows={5}
                className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-[32px] text-white text-sm outline-none focus:ring-2 focus:ring-red-500 resize-none"
                placeholder="Provide specific details, dates, and evidence of the issue..."
                value={ticket.description}
                onChange={(e) => setTicket(p => ({ ...p, description: e.target.value }))}
              />
           </div>

           <button 
             type="submit"
             disabled={isSubmitting}
             className="relative w-full py-5 rounded-[24px] bg-white text-red-950 font-black uppercase tracking-[0.2em] text-xs hover:scale-[1.02] active:scale-95 transition-all shadow-xl flex items-center justify-center gap-3"
           >
             {isSubmitting ? <Clock className="w-6 h-6 animate-spin" /> : <Send className="w-5 h-5" />}
             Initiate Shield Protocol
           </button>
           
           <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-500/5 border border-red-500/10">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <p className="text-[10px] text-red-400 font-bold uppercase tracking-widest">Tickets are logged with timestamp and routed to vuegenixtech@gmail.com</p>
           </div>
        </form>
      </div>
    </div>
  );
}
