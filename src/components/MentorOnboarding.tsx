import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  GraduationCap, 
  Briefcase, 
  Globe, 
  Linkedin, 
  Send, 
  CheckCircle2, 
  Loader2,
  Award,
  BookOpen,
  Users,
  Target,
  BarChart3
} from 'lucide-react';
import { auth, db } from '../firebase';
import { setDoc, doc, serverTimestamp } from 'firebase/firestore';

export default function MentorOnboarding() {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    experience: '',
    specialization: '',
    motivation: '',
    linkedin: '',
    organization: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSubmitting(true);
    try {
      await setDoc(doc(db, 'mentor_applications', auth.currentUser.uid), {
        ...formData,
        status: 'under_review',
        userId: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
      setComplete(true);
    } catch (err) {
      console.error("Error submitting mentor application:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const EvaluationMetric = ({ icon: Icon, label, score, total, color }: any) => (
    <div className="p-6 rounded-[32px] bg-white/5 border border-white/10 space-y-4">
      <div className="flex justify-between items-start">
        <div className={`p-3 rounded-2xl bg-${color}-600/10 text-${color}-400`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-white">{score}<span className="text-sm text-slate-500">/{total}</span></div>
          <div className="text-[10px] font-black uppercase text-slate-500">Benchmark</div>
        </div>
      </div>
      <div>
        <div className="text-xs font-bold text-white mb-2">{label}</div>
        <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
          <div className={`h-full bg-${color}-600`} style={{ width: `${(score / total) * 100}%` }} />
        </div>
      </div>
    </div>
  );

  if (complete) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center max-w-2xl mx-auto space-y-8">
        <div className="w-24 h-24 rounded-full bg-emerald-500/20 flex items-center justify-center border-4 border-emerald-500/10">
          <CheckCircle2 className="w-12 h-12 text-emerald-500" />
        </div>
        <div className="space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold text-white font-display">Application Received!</h2>
          <p className="text-slate-400 text-lg leading-relaxed">
            Our onboarding team will review your professional credentials and LinkedIn profile. You will be notified of your verification status via email within 3-5 business days.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      {/* Metrics Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <EvaluationMetric icon={Target} label="Industry Reach" score={8.2} total={10} color="blue" />
        <EvaluationMetric icon={Users} label="Mentee Retention" score={94} total={100} color="emerald" />
        <EvaluationMetric icon={BarChart3} label="Skill Impact" score={4.5} total={5} color="amber" />
        <EvaluationMetric icon={BookOpen} label="Content Quality" score={88} total={100} color="indigo" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        <div className="space-y-8 p-10 md:p-12 rounded-[50px] bg-white/5 border border-white/10 backdrop-blur-xl shadow-2xl">
          <div className="space-y-4">
            <h2 className="text-4xl font-bold text-white font-display tracking-tight">Become a Mentor</h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Join elite professionals from 500+ global brands. Guide tomorrow's leaders and shape industry standards.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Professional Name</label>
                <input 
                  type="text" required
                  className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm"
                  value={formData.fullName}
                  onChange={(e) => setFormData(p => ({ ...p, fullName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Work Email</label>
                <input 
                  type="email" required
                  className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm"
                  value={formData.email}
                  onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Primary Organization</label>
              <input 
                type="text" required
                className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm"
                placeholder="Google, Microsoft, IIT, etc."
                value={formData.organization}
                onChange={(e) => setFormData(p => ({ ...p, organization: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Professional Experience (Years)</label>
              <input 
                type="text" required
                className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm"
                value={formData.experience}
                onChange={(e) => setFormData(p => ({ ...p, experience: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Domain & Specializations</label>
              <input 
                type="text" required
                className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm"
                placeholder="Full Stack, AI/ML, Career Coaching..."
                value={formData.specialization}
                onChange={(e) => setFormData(p => ({ ...p, specialization: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">LinkedIn Profile</label>
              <div className="relative">
                <Linkedin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400" />
                <input 
                  type="url" required
                  className="w-full pl-12 pr-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm"
                  placeholder="https://linkedin.com/in/username"
                  value={formData.linkedin}
                  onChange={(e) => setFormData(p => ({ ...p, linkedin: e.target.value }))}
                />
              </div>
            </div>

            <button 
              type="submit"
              disabled={submitting}
              className="w-full py-5 rounded-3xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-blue-600/20 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Award className="w-6 h-6" />}
              Submit Application
            </button>
          </form>
        </div>

        <div className="space-y-8 pt-10">
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-white font-display">Why Mentor on Bridgelyn?</h3>
            <div className="space-y-4">
              {[
                { title: 'Global Exposure', desc: 'Interact with students from top global universities.', icon: Globe },
                { title: 'Industry Influence', desc: 'Shape the next generation of industry talent.', icon: Target },
                { title: 'Monetization', desc: 'Earn professional consultation fees for 1:1 sessions.', icon: Award },
                { title: 'Career Growth', desc: 'Build your personal brand as a thought leader.', icon: TrendingUp }
              ].map((benefit, i) => (
                <div key={i} className="flex gap-4 p-6 rounded-3xl bg-white/5 border border-white/10 group hover:bg-white/10 transition-all">
                  <div className="p-3 rounded-2xl bg-blue-600/10 text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <benefit.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{benefit.title}</h4>
                    <p className="text-xs text-slate-500 mt-1">{benefit.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrendingUp(props: any) {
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
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}
