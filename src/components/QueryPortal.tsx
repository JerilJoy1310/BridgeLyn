import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Send, 
  X, 
  Mail, 
  User, 
  HelpCircle,
  Zap,
  CheckCircle2,
  Loader2,
  Globe,
  ShieldCheck
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { sendEmail, ADMIN_EMAIL } from '../services/emailService';

export default function QueryPortal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    category: 'General Inquiry'
  });

  const categories = [
    'General Inquiry',
    'Technical Support',
    'Mentor Application',
    'Recruiter Access',
    'Escalation/Grievance',
    'Feedback'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = auth.currentUser;
      const payload = {
        type: 'query_portal',
        category: formData.category,
        fromName: formData.name || user?.displayName || 'Anonymous',
        fromEmail: formData.email || user?.email || 'N/A',
        userId: user?.uid || null,
        subject: formData.subject || `BridgeLyn Query: ${formData.category}`,
        message: formData.message,
        status: 'unread', // pending, approved, rejected, read
        createdAt: serverTimestamp(),
        requiresAction: true
      };

      await addDoc(collection(db, 'system_notifications'), payload);

      // Email to Admin
      await sendEmail(
        ADMIN_EMAIL,
        `[QUERY PORTAL] ${formData.category}: ${formData.subject}`,
        `
          <div style="font-family: sans-serif; padding: 30px; border: 1px solid #e2e8f0; border-radius: 20px; color: #0f172a; max-width: 600px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0;">BridgeLyn Intelligence</h1>
              <p style="color: #64748b; font-size: 14px;">Incoming Query Matrix Notification</p>
            </div>
            
            <div style="background: #f8fafc; padding: 20px; border-radius: 12px; margin-bottom: 25px; border-left: 4px solid #2563eb;">
              <p style="margin: 0 0 10px 0;"><strong>Category:</strong> ${formData.category}</p>
              <p style="margin: 0 0 10px 0;"><strong>From:</strong> ${payload.fromName} (${payload.fromEmail})</p>
              <p style="margin: 0;"><strong>Subject:</strong> ${formData.subject}</p>
            </div>

            <div style="padding: 20px; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;">
              <h4 style="margin: 0 0 10px 0; color: #1e293b;">Message / Inquiry:</h4>
              <p style="line-height: 1.6; color: #334155; margin: 0;">${formData.message}</p>
            </div>

            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
            <p style="font-size: 11px; color: #94a3b8; text-align: center; text-transform: uppercase; letter-spacing: 2px;">
              BridgeLyn Central Governance Engine
            </p>
          </div>
        `
      );

      setSubmitted(true);
      setTimeout(() => {
        setIsOpen(false);
        setSubmitted(false);
        setFormData({ name: '', email: '', subject: '', message: '', category: 'General Inquiry' });
      }, 3000);
    } catch (err) {
      console.error(err);
      handleFirestoreError(err, OperationType.WRITE, 'system_notifications');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 z-[90] w-16 h-16 rounded-full bg-blue-600 text-white shadow-2xl flex items-center justify-center border border-white/20 group overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-blue-700 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />
        <MessageSquare className="w-7 h-7 relative z-10" />
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-[#020617] animate-pulse" />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#020617]/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="w-full max-w-2xl bg-slate-900 border border-white/10 rounded-[48px] overflow-hidden relative z-10 shadow-2xl"
            >
              {/* Header */}
              <div className="relative p-10 bg-gradient-to-br from-blue-600 to-indigo-900 overflow-hidden">
                <div className="absolute inset-0 bg-grid-white/[0.1] bg-[size:20px_20px]" />
                <button 
                  onClick={() => setIsOpen(false)}
                  className="absolute top-8 right-8 p-3 rounded-2xl bg-white/10 text-white hover:bg-white/20 transition-all border border-white/10"
                >
                  <X className="w-6 h-6" />
                </button>
                
                <div className="relative z-10 space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-[10px] font-black uppercase tracking-[0.2em] border border-white/20">
                    <Zap className="w-3.5 h-3.5" /> Intelligence Network
                  </div>
                  <h2 className="text-4xl font-bold text-white tracking-tight font-display">BridgeLyn <span className="text-blue-200">Query Portal</span></h2>
                  <p className="text-blue-100/70 font-medium">Direct line to the supreme administration and governance team.</p>
                </div>
              </div>

              <div className="p-10">
                {submitted ? (
                  <div className="text-center py-16 space-y-8">
                    <div className="w-24 h-24 bg-emerald-500/20 rounded-[32px] flex items-center justify-center mx-auto border-4 border-emerald-500/20">
                      <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-3xl font-bold text-white">Transmission Successful</h3>
                      <p className="text-slate-400 max-w-md mx-auto">Your query has been indexed and routed to the central administration. We will get back to you via your registered email shortly.</p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="grid md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Identity / Alias</label>
                        <div className="relative group">
                          <User className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-blue-400 transition-colors" />
                          <input 
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                            placeholder="Your full name"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Communication Link (Email)</label>
                        <div className="relative group">
                          <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 group-focus-within:text-blue-400 transition-colors" />
                          <input 
                            type="email"
                            required
                            value={formData.email}
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-14 pr-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                            placeholder="Your email address"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8">
                       <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Query Classification</label>
                        <select 
                          value={formData.category}
                          onChange={(e) => setFormData({...formData, category: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all appearance-none"
                        >
                          {categories.map(c => <option key={c} value={c} className="bg-slate-900">{c}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Primary Subject</label>
                        <input 
                          type="text"
                          required
                          value={formData.subject}
                          onChange={(e) => setFormData({...formData, subject: e.target.value})}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                          placeholder="e.g. Mentor Application Update"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Detail Matrix (Message)</label>
                      <textarea 
                        required
                        value={formData.message}
                        onChange={(e) => setFormData({...formData, message: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-3xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-blue-500/50 min-h-[140px] resize-none transition-all"
                        placeholder="Provide deep details regarding your inquiry..."
                      />
                    </div>

                    <button 
                      type="submit"
                      disabled={loading}
                      className="w-full bg-white text-blue-950 py-5 rounded-[24px] font-black uppercase text-xs tracking-[0.2em] shadow-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-5 h-5" /> Initialize Transmission
                        </>
                      )}
                    </button>
                    
                    <div className="flex items-center gap-4 p-4 rounded-2xl bg-blue-500/5 border border-blue-500/10">
                       <ShieldCheck className="w-5 h-5 text-blue-400" />
                       <p className="text-[9px] text-blue-300 font-bold uppercase tracking-widest leading-relaxed">
                         Strict Privacy: All queries are encrypted and routed via Bridgelyn's secure communication matrix to our supreme administration team.
                       </p>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
