import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  UserPlus, 
  ShieldCheck, 
  Search, 
  Target, 
  Users, 
  Briefcase, 
  Loader2, 
  CheckCircle2, 
  Mail,
  Zap,
  Star,
  Award
} from 'lucide-react';
import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function MentorOnboarding() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    category: 'Industry Professional',
    industry: '',
    company: '',
    experience: '',
    linkedin: '',
    motivation: '',
    expertise: [] as string[],
    interests: [] as string[],
    projects: [] as string[]
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'mentor_applications'), {
        userId: auth.currentUser.uid,
        email: auth.currentUser.email,
        ...formData,
        status: 'screening',
        evaluation: {
          proactiveness: 0,
          expertise: 0,
          leadership: 0,
          communication: 0
        },
        createdAt: serverTimestamp()
      });

      // Notify Admin
      const { sendEmail } = await import('../services/emailService');
      await sendEmail(
        'vuegenixtech@gmail.com',
        'NEW MENTOR APPLICATION: Screening Required',
        `
          <div style="font-family: sans-serif; padding: 20px; border: 2px solid #3b82f6; border-radius: 20px;">
            <h2 style="color: #3b82f6;">New Portfolio Review</h2>
            <p><strong>Candidate:</strong> ${auth.currentUser.email}</p>
            <p><strong>Company:</strong> ${formData.company}</p>
            <p><strong>Category:</strong> ${formData.category}</p>
            <div style="margin: 20px 0; padding: 15px; background: #f8fafc; border-radius: 10px;">
              A new high-potential mentor has applied. Please initiate the screening and evaluation protocol.
            </div>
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
      <div className="p-20 text-center space-y-8 bg-blue-600 rounded-[60px] text-white shadow-2xl">
        <div className="w-24 h-24 rounded-[32px] bg-white/20 flex items-center justify-center mx-auto scale-110 shadow-2xl overflow-hidden relative">
          <CheckCircle2 className="w-12 h-12" />
        </div>
        <div className="space-y-4">
          <h2 className="text-5xl font-bold font-display tracking-tight">Application Transmitted</h2>
          <p className="text-xl text-blue-100 max-w-xl mx-auto font-medium">Your credentials have been encrypted and sent to the Head Mentor for strategic screening.</p>
        </div>
        <div className="pt-8 flex flex-col items-center gap-4">
          <div className="px-6 py-2 rounded-full bg-white/10 border border-white/20 text-xs font-black uppercase tracking-widest">
            Phase: Screening & Evaluation
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      <div className="text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
          <Star className="w-4 h-4" /> Strategic Onboarding
        </div>
        <h2 className="text-5xl md:text-7xl font-bold text-white font-display tracking-tighter leading-none">Become a <span className="text-blue-500">Bridgelyn Mentor</span></h2>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto font-medium">Join the elite core of industry leaders shaping the future of Indian innovation.</p>
      </div>

      <form onSubmit={handleSubmit} className="p-12 rounded-[50px] bg-white/5 border border-white/10 backdrop-blur-3xl shadow-2xl space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Mentor Category</label>
            <div className="grid grid-cols-1 gap-3">
              {(['Industry Professional', 'Academic Expert', 'Startup Founder', 'Research Lead'] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFormData(p => ({ ...p, category: cat }))}
                  className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all ${
                    formData.category === cat ? 'bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-600/20' : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                  }`}
                >
                  <span className="text-xs font-bold">{cat}</span>
                  {formData.category === cat && <CheckCircle2 className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Primary Organization</label>
                <div className="relative group">
                  <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" required
                    className="w-full pl-12 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                    placeholder="e.g. Google, ISRO, IIT Madras"
                    value={formData.company}
                    onChange={(e) => setFormData(p => ({ ...p, company: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Professional Industry</label>
                <div className="relative group">
                  <Target className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" required
                    className="w-full pl-12 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                    placeholder="e.g. Aerospace, DeepTech, EdTech"
                    value={formData.industry}
                    onChange={(e) => setFormData(p => ({ ...p, industry: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Experience (Years)</label>
                <div className="relative group">
                  <Award className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" required
                    className="w-full pl-12 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                    placeholder="e.g. 8+ Years"
                    value={formData.experience}
                    onChange={(e) => setFormData(p => ({ ...p, experience: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">LinkedIn Portfolio</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    type="url" required
                    className="w-full pl-12 pr-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                    placeholder="https://linkedin.com/in/username"
                    value={formData.linkedin}
                    onChange={(e) => setFormData(p => ({ ...p, linkedin: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Areas of Expertise</label>
                <input 
                  type="text" required
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                  placeholder="AI, FinTech, SpaceTech..."
                  value={formData.expertise.join(', ')}
                  onChange={(e) => setFormData(p => ({ ...p, expertise: e.target.value.split(',').map(s => s.trim()) }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Shared Interests (Hobbies)</label>
                <input 
                  type="text" required
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                  placeholder="Photography, Chess, Trekking..."
                  value={formData.interests.join(', ')}
                  onChange={(e) => setFormData(p => ({ ...p, interests: e.target.value.split(',').map(s => s.trim()) }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Notable Projects (Titles)</label>
                <input 
                  type="text" required
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                  placeholder="OpenSource Lib, Mars Rover, BioTech Patent..."
                  value={formData.projects.join(', ')}
                  onChange={(e) => setFormData(p => ({ ...p, projects: e.target.value.split(',').map(s => s.trim()) }))}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
           <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Direct Motivation</label>
           <textarea 
             required
             rows={5}
             className="w-full px-8 py-6 bg-white/5 border border-white/10 rounded-[40px] text-white outline-none focus:ring-2 focus:ring-blue-500 text-base font-medium resize-none italic"
             placeholder="How will your experience catalyze the Bridgelyn student pool?"
             value={formData.motivation}
             onChange={(e) => setFormData(p => ({ ...p, motivation: e.target.value }))}
           />
        </div>

        <button 
          type="submit"
          disabled={isSubmitting}
          className="relative group w-full h-20 rounded-[32px] bg-white text-indigo-950 font-black uppercase tracking-[0.2em] text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-2xl flex items-center justify-center gap-4"
        >
          <div className="absolute inset-0 bg-blue-600 rounded-[32px] translate-y-full group-hover:translate-y-0 transition-transform duration-500 -z-10" />
          {isSubmitting ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : (
            <>
              <UserPlus className="w-6 h-6 group-hover:text-white transition-colors" />
              <span className="group-hover:text-white transition-colors">Submit Mentor Portfolio</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
