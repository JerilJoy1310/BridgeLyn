import React, { useState, useEffect } from 'react';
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
  Award,
  Video,
  Clock,
  X,
  Image as ImageIcon,
  ArrowLeft,
  ChevronRight,
  Lock
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, onSnapshot } from 'firebase/firestore';

export default function MentorOnboarding() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [userLevel, setUserLevel] = useState<number | null>(null);
  const [loadingLevel, setLoadingLevel] = useState(true);
  const [formData, setFormData] = useState({
    category: 'Industry Professional',
    industry: '',
    company: '',
    experience: '',
    linkedin: '',
    motivation: '',
    expertise: [] as string[],
    interests: [] as string[],
    projects: [] as string[],
    videoIntro: '',
    availability: 'medium',
    communicationStyle: [] as string[],
    projectDomains: [] as string[]
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  useEffect(() => {
    if (!auth.currentUser) return;

    const unsub = onSnapshot(doc(db, 'gamification', auth.currentUser.uid), (snap) => {
      if (snap.exists()) {
        setUserLevel(snap.data().level || 1);
      } else {
        setUserLevel(1);
      }
      setLoadingLevel(false);
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("MentorOnboarding: Quota exceeded for gamification data.");
        setUserLevel(1); // Default to 1 to avoid blocking UI or let user know
      } else {
        handleFirestoreError(err, OperationType.GET, `gamification/${auth.currentUser?.uid}`);
      }
      setLoadingLevel(false);
    });

    return () => unsub();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'mentor_applications'), {
        userId: auth.currentUser.uid,
        email: auth.currentUser.email,
        name: auth.currentUser.displayName,
        ...formData,
        status: 'pending',
        type: 'mentor',
        evaluation: {
          proactiveness: 0,
          expertise: 0,
          leadership: 0,
          communication: 0
        },
        createdAt: serverTimestamp()
      });

      // Push to system_notifications for admin reflection
      await addDoc(collection(db, 'system_notifications'), {
        type: 'mentor_application',
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Wizard Applicant',
        userEmail: auth.currentUser.email,
        title: 'New Mentor Application',
        message: `${auth.currentUser.displayName || auth.currentUser.email} applied as ${formData.category} mentor. Experience: ${formData.experience}.`,
        status: 'unread',
        createdAt: serverTimestamp()
      });

      // Update basic user profile with these details
      const userRef = doc(db, 'users', auth.currentUser.uid);
      await updateDoc(userRef, {
        company: formData.company,
        designation: formData.industry, 
        expertise: formData.expertise,
        interests: formData.interests,
        experience: formData.experience,
        availability: formData.availability,
        communicationStyle: formData.communicationStyle,
        projectDomains: formData.projectDomains,
        applicationSubmitted: true,
        approvalStatus: 'pending'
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
              A new high-potential mentor has applied via the wizard. Please initiate screening.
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

  if (loadingLevel) {
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-4">
        <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Verifying Level Grade...</p>
      </div>
    );
  }

  if (userLevel !== null && userLevel < 8) {
    return (
      <div className="p-12 md:p-20 text-center space-y-10 bg-zinc-900 border border-amber-500/30 rounded-[60px] text-white shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-amber-500/5 blur-[120px] -z-10" />
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-24 h-24 rounded-[32px] bg-amber-500/20 flex items-center justify-center mx-auto border border-amber-500/30"
        >
          <Lock className="w-12 h-12 text-amber-500" />
        </motion.div>
        
        <div className="space-y-6">
          <h2 className="text-4xl md:text-5xl font-black italic tracking-tighter uppercase leading-none">Ineligible Level <span className="text-amber-500">Node</span></h2>
          <p className="text-lg text-slate-400 font-medium max-w-xl mx-auto leading-relaxed">
            Access to the Mentor Onboarding Wizard requires <span className="text-white font-bold">Level 8 (8,000 XP)</span>. 
            You are currently at <span className="text-amber-500 font-bold">Level {userLevel}</span>.
          </p>
          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 text-xs text-slate-500 italic max-w-sm mx-auto">
            Engage with the platform, complete projects, and Receive feedback to increase your level rank.
          </div>
        </div>

        <div className="pt-6">
          <button 
            onClick={() => window.location.reload()}
            className="px-10 py-4 rounded-2xl bg-white text-zinc-950 font-black uppercase tracking-widest text-xs hover:scale-105 transition-all"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="p-12 md:p-20 text-center space-y-10 bg-zinc-900 border border-emerald-500/30 rounded-[60px] text-white shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-emerald-500/5 blur-[120px] -z-10" />
        <motion.div 
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          className="w-24 h-24 rounded-[32px] bg-emerald-500 flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/20"
        >
          <ShieldCheck className="w-12 h-12 text-white" />
        </motion.div>
        
        <div className="space-y-6">
          <h2 className="text-4xl md:text-6xl font-black italic tracking-tighter uppercase">Submission Success</h2>
          <p className="text-lg md:text-xl text-emerald-400 font-bold uppercase tracking-widest">Account submitted successfully</p>
          <p className="text-zinc-400 max-w-xl mx-auto font-medium">
            Your application is currently being reviewed by our strategic screening council. 
            Standard verification window: 24 - 48 hours.
          </p>
        </div>

        <div className="pt-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[10px] font-black uppercase tracking-widest">
            Status: Under Review
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      <div className="text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
          <Star className="w-4 h-4" /> Step {step} of 4 • Mentor Wizard
        </div>
        <h2 className="text-5xl md:text-7xl font-bold text-white font-display tracking-tighter leading-none">
          Mentor <span className="text-blue-500">Onboarding</span>
        </h2>
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4].map(s => (
            <div key={s} className={`h-1.5 rounded-full transition-all ${step >= s ? 'w-12 bg-blue-500' : 'w-4 bg-white/10'}`} />
          ))}
        </div>
      </div>

      <div className="p-12 rounded-[50px] bg-white/5 border border-white/10 backdrop-blur-3xl shadow-2xl">
        <form onSubmit={step === 4 ? handleSubmit : (e) => e.preventDefault()} className="space-y-10">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Mentor Category</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(['Industry Professional', 'Academic Expert', 'Startup Founder', 'Research Lead'] as const).map(cat => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, category: cat }))}
                        className={`p-6 rounded-2xl border text-left flex items-center justify-between transition-all ${
                          formData.category === cat ? 'bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-600/20' : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <span className="text-sm font-bold">{cat}</span>
                        {formData.category === cat && <CheckCircle2 className="w-5 h-5" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Primary Organization</label>
                    <input 
                      type="text" required
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                      placeholder="e.g. Google"
                      value={formData.company}
                      onChange={(e) => setFormData(p => ({ ...p, company: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Total Experience</label>
                    <input 
                      type="text" required
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                      placeholder="e.g. 5+ Years"
                      value={formData.experience}
                      onChange={(e) => setFormData(p => ({ ...p, experience: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">LinkedIn Profile URL</label>
                  <input 
                    type="url" required
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                    placeholder="https://linkedin.com/in/username"
                    value={formData.linkedin}
                    onChange={(e) => setFormData(p => ({ ...p, linkedin: e.target.value }))}
                  />
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Expertise Fields (Tags)</label>
                  <input 
                    type="text"
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                    placeholder="AI, Software Engineering, Product Design (comma separated)"
                    value={(formData.expertise || []).join(', ')}
                    onChange={(e) => setFormData(p => ({ ...p, expertise: e.target.value.split(',').map(s => s.trim()) }))}
                  />
                  <div className="flex flex-wrap gap-2">
                    {(formData.expertise || []).map((tag, i) => tag && (
                      <span key={i} className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold uppercase border border-blue-500/20">{tag}</span>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Project Domains / Guidance Expertise (Max 5)</label>
                  <div className="flex flex-wrap gap-2">
                    {['Web Dev', 'AI/ML', 'Blockchain', 'UI/UX', 'Cloud', 'Data Science', 'Mobile', 'Cybersecurity', 'IoT', 'DevOps'].map((domain) => (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => {
                          const domains = formData.projectDomains || [];
                          if (domains.includes(domain)) {
                            setFormData({ ...formData, projectDomains: domains.filter(d => d !== domain) });
                          } else if (domains.length < 5) {
                            setFormData({ ...formData, projectDomains: [...domains, domain] });
                          }
                        }}
                        className={`px-4 py-2 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all ${
                          formData.projectDomains?.includes(domain)
                            ? 'bg-blue-600 border-blue-500 text-white shadow-lg'
                            : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        {domain}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Shared Interests (Hobbies)</label>
                  <input 
                    type="text"
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                    placeholder="Chess, Hiking, Sci-Fi (comma separated)"
                    value={(formData.interests || []).join(', ')}
                    onChange={(e) => setFormData(p => ({ ...p, interests: e.target.value.split(',').map(s => s.trim()) }))}
                  />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div 
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Video Introduction (YouTube/Vimeo/Drive Link)</label>
                  <div className="p-8 rounded-[32px] bg-white/5 border border-dashed border-white/20 text-center space-y-4">
                    <ImageIcon className="w-10 h-10 text-slate-700 mx-auto" />
                    <p className="text-slate-500 text-xs italic">A 60-second intro helps students connect with you faster.</p>
                    <input 
                      type="url"
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium text-center"
                      placeholder="Paste link here..."
                      value={formData.videoIntro}
                      onChange={(e) => setFormData(p => ({ ...p, videoIntro: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Your Motivation</label>
                  <textarea 
                    rows={4}
                    className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium resize-none italic"
                    placeholder="Why do you want to mentor at Bridgelyn?"
                    value={formData.motivation}
                    onChange={(e) => setFormData(p => ({ ...p, motivation: e.target.value }))}
                  />
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div 
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Time Availability Intensity</label>
                    <select 
                      className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium appearance-none"
                      value={formData.availability}
                      onChange={(e) => setFormData(p => ({ ...p, availability: e.target.value }))}
                    >
                      <option className="bg-slate-900" value="low">Low (1-2 hours / week)</option>
                      <option className="bg-slate-900" value="medium">Medium (3-5 hours / week)</option>
                      <option className="bg-slate-900" value="high">High (6-10 hours / week)</option>
                      <option className="bg-slate-900" value="custom">Consultant (On-demand)</option>
                    </select>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Mentoring Style Preference (Max 3)</label>
                    <div className="flex flex-wrap gap-2">
                      {['Asynchronous', 'Weekly Syncs', 'Detailed Docs', 'Video Calls', 'Code Reviews', 'Voice Notes'].map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => {
                            const styles = formData.communicationStyle || [];
                            if (styles.includes(style)) {
                              setFormData({ ...formData, communicationStyle: styles.filter(s => s !== style) });
                            } else if (styles.length < 3) {
                              setFormData({ ...formData, communicationStyle: [...styles, style] });
                            }
                          }}
                          className={`px-4 py-2 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all ${
                            formData.communicationStyle?.includes(style)
                              ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg'
                              : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-8 rounded-[32px] bg-blue-500/5 border border-blue-500/10">
                   <div className="flex items-center gap-4 text-blue-400 mb-4">
                      <ShieldCheck className="w-6 h-6" />
                      <h4 className="font-bold">Protocol Statement</h4>
                   </div>
                   <p className="text-sm text-slate-400 italic">"I commit to fostering transparency, academic integrity, and strategic growth for my assigned mentees within the Bridgelyn network."</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-4 pt-6 border-t border-white/5">
            {step > 1 && (
              <button 
                type="button"
                onClick={prevStep}
                className="px-8 py-4 rounded-2xl bg-white/5 border border-white/10 text-slate-400 font-bold text-sm hover:bg-white/10 transition-all flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>
            )}
            <button 
              type={step === 4 ? "submit" : "button"}
              onClick={step < 4 ? nextStep : undefined}
              disabled={isSubmitting}
              className="flex-1 px-8 py-4 rounded-2xl bg-white text-indigo-950 font-black uppercase tracking-widest text-sm hover:bg-blue-500 hover:text-white transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <>
                  {step === 4 ? 'Commit Profile' : 'Continue'} 
                  {step < 4 && <ChevronRight className="w-4 h-4" />}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
