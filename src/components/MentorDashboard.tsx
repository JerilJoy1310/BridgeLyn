import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Search, 
  Download, 
  X,
  CheckCircle2,
  Lock,
  Cpu,
  Shield,
  BookOpen,
  MessageSquare,
  GraduationCap
} from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { sendEmail } from '../services/emailService';

export default function MentorDashboard({ user }: { user: any }) {
  const [showDataRequest, setShowDataRequest] = useState(false);
  const [dataRequestForm, setDataRequestForm] = useState({
    menteeType: 'All',
    specialization: '',
    rationale: ''
  });
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const handleMenteeDataRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRequest(true);
    try {
      await addDoc(collection(db, 'bulk_data_requests'), {
        requesterId: user.uid,
        requesterEmail: user.email,
        requesterRole: 'mentor',
        ...dataRequestForm,
        status: 'pending',
        timestamp: serverTimestamp()
      });

      await sendEmail(
        'vuegenixtech@gmail.com',
        `MENTOR TALENT DATA REQUEST: ${user.email}`,
        `
        <div style="font-family: sans-serif; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; background: #ffffff;">
          <h2 style="color: #0f172a; margin-top: 0; font-size: 24px;">Mentor Data Request</h2>
          <p style="color: #475569;">Mentor ${user.email} is requesting talent data insights.</p>
          <ul style="color: #1e293b; font-weight: bold;">
            <li>Mentee Type: ${dataRequestForm.menteeType}</li>
            <li>Specialization: ${dataRequestForm.specialization}</li>
          </ul>
          <p style="color: #64748b; font-style: italic;">" ${dataRequestForm.rationale} "</p>
          <div style="margin-top: 32px;">
            <a href="${window.location.origin}/admin" style="background: #0ea5e9; color: white; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">Review in Admin Panel</a>
          </div>
        </div>
        `
      );

      alert('Mentor requirement logged. Our team will contact you with mentee dossiers shortly.');
      setShowDataRequest(false);
    } catch (err) { console.error(err); }
    finally { setSubmittingRequest(false); }
  };

  return (
    <div className="space-y-10">
      <div className="relative p-12 rounded-[50px] bg-gradient-to-br from-blue-900 to-indigo-950 overflow-hidden shadow-2xl border border-white/5">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-white text-[10px] font-black uppercase tracking-widest backdrop-blur-md">
              <Shield className="w-4 h-4 text-blue-300" /> Mentor Authority Console
            </div>
            <h2 className="text-5xl font-bold text-white font-display tracking-tight">Guidance <span className="text-blue-400">Environment</span></h2>
            <p className="text-slate-400 max-w-lg font-medium">Manage your mentees, review project submissions, and request talent data for specialized cohorts.</p>
          </div>
          
          <div className="flex gap-4">
            <button 
              onClick={() => setShowDataRequest(true)}
              className="px-8 py-4 rounded-3xl bg-blue-600 text-white text-xs font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 flex items-center gap-2"
            >
              <Download className="w-5 h-5" /> Request Talent Data
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { label: 'Active Mentees', value: '12', icon: Users, color: 'text-blue-400' },
          { label: 'Pending Reviews', value: '05', icon: BookOpen, color: 'text-emerald-400' },
          { label: 'Community XP', value: '1,240', icon: GraduationCap, color: 'text-indigo-400' }
        ].map((stat, i) => (
          <div key={i} className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl">
             <div className="flex items-center gap-4 mb-4">
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</span>
             </div>
             <div className="text-4xl font-bold text-white">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="p-12 rounded-[50px] bg-white/5 border border-white/10 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
          <MessageSquare className="w-8 h-8 text-slate-600" />
        </div>
        <h3 className="text-2xl font-bold text-white">Mentee Communication Logs</h3>
        <p className="text-slate-500 max-w-md mx-auto">No active conversations found. Students you are assigned to will appear here once they initiate contact.</p>
      </div>

      <AnimatePresence>
        {showDataRequest && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDataRequest(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className="relative w-full max-w-2xl bg-[#0f172a] border border-white/10 rounded-[40px] p-10 overflow-hidden shadow-2xl"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 blur-[100px] pointer-events-none" />
              
              <button 
                onClick={() => setShowDataRequest(false)}
                className="absolute top-8 right-8 p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-500 hover:text-white transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-8 relative z-10">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
                    <Shield className="w-3 h-3" /> Mentor Governance
                  </div>
                  <h3 className="text-3xl font-bold text-white tracking-tight">Request Specialized Mentee Data</h3>
                  <p className="text-slate-400 text-sm">Specify the types of students you are looking to mentor or analyze. Our team will prepare a dossier of verified talent aligned with your expertise.</p>
                </div>

                <form onSubmit={handleMenteeDataRequest} className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Mentee Persona Preference</label>
                    <select 
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all appearance-none cursor-pointer"
                      value={dataRequestForm.menteeType}
                      onChange={(e) => setDataRequestForm(prev => ({ ...prev, menteeType: e.target.value }))}
                    >
                      <option value="All">All Students</option>
                      <option value="Freshers">Undergraduate Researchers</option>
                      <option value="FinalYear">Placement Ready (Final Year)</option>
                      <option value="Advanced">Niche Domain Specialists</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Domain of Interest</label>
                    <input 
                      type="text"
                      placeholder="e.g. AI Ethics, VLSI Design, Quant Finance..."
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      value={dataRequestForm.specialization}
                      onChange={(e) => setDataRequestForm(prev => ({ ...prev, specialization: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Purpose of Request</label>
                    <textarea 
                      placeholder="e.g. To select mentees for the advanced research cohort..."
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all h-24 resize-none"
                      value={dataRequestForm.rationale}
                      onChange={(e) => setDataRequestForm(prev => ({ ...prev, rationale: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="pt-4">
                    <button 
                      type="submit"
                      disabled={submittingRequest}
                      className="w-full py-5 rounded-[40px] bg-blue-600 text-white font-black uppercase tracking-widest hover:bg-blue-500 transition-all flex items-center justify-center gap-3 shadow-xl shadow-blue-600/30 disabled:opacity-50"
                    >
                      {submittingRequest ? <Cpu className="w-5 h-5 animate-spin" /> : <>Dispatched Data Requirement <CheckCircle2 className="w-4 h-4 text-blue-200" /></>}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
