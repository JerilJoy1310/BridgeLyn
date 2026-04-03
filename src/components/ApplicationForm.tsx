import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  User, 
  GraduationCap, 
  Briefcase, 
  Mail, 
  Globe, 
  MessageSquare, 
  Send, 
  CheckCircle2,
  ArrowLeft,
  Loader2,
  Target,
  LogIn
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType, signInWithGoogle } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { syncToSheets } from '../lib/sheets';
import { useAuthState } from 'react-firebase-hooks/auth';

interface ApplicationFormProps {
  onBack: () => void;
}

type ApplicationType = 'student' | 'mentor';

export default function ApplicationForm({ onBack }: ApplicationFormProps) {
  const [user, authLoading] = useAuthState(auth);
  const [type, setType] = useState<ApplicationType | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '', // College for students, Company for mentors
    role: '', // Year for students, Job Title for mentors
    portfolio: '',
    whyBridgelyn: '',
  });

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.displayName || '',
        email: user.email || '',
      }));
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!type || !user) return;
    
    setLoading(true);
    try {
      const applicationData = {
        ...formData,
        type: type === 'student' ? 'Student Application' : 'Mentor Application',
        uid: user.uid,
        createdAt: serverTimestamp(),
        status: 'pending'
      };

      // 1. Save to Firestore (Primary Action)
      console.log("Saving to Firestore...");
      await addDoc(collection(db, 'applications'), applicationData);
      console.log("Saved to Firestore successfully.");

      // 2. Set submitted state immediately to show success UI
      setSubmitted(true);

      // 3. Background tasks (non-blocking for UI)
      // Sync to Sheets
      syncToSheets({
        ...formData,
        type: type === 'student' ? 'Application' : 'Mentor Application',
        college: formData.organization,
        degree: formData.role,
        year: type === 'student' ? formData.role : 'N/A',
        portfolio: formData.portfolio,
        whyBridgelyn: formData.whyBridgelyn
      }).catch(err => console.error("Sheets sync failed:", err));

      // Send Email via Resend API
      fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: `New Bridgelyn ${type === 'student' ? 'Student' : 'Mentor'} Application: ${formData.name}`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333;">
              <h2 style="color: #2563eb;">New Application Received</h2>
              <p><strong>Type:</strong> ${type === 'student' ? 'Student' : 'Mentor'}</p>
              <p><strong>Name:</strong> ${formData.name}</p>
              <p><strong>Email:</strong> ${formData.email}</p>
              <p><strong>${type === 'student' ? 'College' : 'Company'}:</strong> ${formData.organization}</p>
              <p><strong>${type === 'student' ? 'Year' : 'Role'}:</strong> ${formData.role}</p>
              <p><strong>Portfolio/LinkedIn:</strong> <a href="${formData.portfolio}">${formData.portfolio}</a></p>
              <p><strong>Why Bridgelyn:</strong></p>
              <blockquote style="border-left: 4px solid #e5e7eb; padding-left: 15px; margin-left: 0;">
                ${formData.whyBridgelyn}
              </blockquote>
              <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
              <p style="font-size: 12px; color: #666;">This is an automated notification from Bridgelyn Platform.</p>
            </div>
          `
        })
      }).catch(err => console.error("Email notification failed:", err));

    } catch (err) {
      console.error("Submission error:", err);
      handleFirestoreError(err, OperationType.WRITE, 'applications');
      alert("Something went wrong with the submission. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617]">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#020617]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full p-10 rounded-[40px] bg-white/5 border border-white/10 text-center space-y-8 backdrop-blur-xl"
        >
          <div className="w-20 h-20 rounded-3xl bg-blue-500/20 flex items-center justify-center mx-auto">
            <LogIn className="w-10 h-10 text-blue-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-white">Login Required</h2>
            <p className="text-slate-400 leading-relaxed">
              Please sign in with your Google account to submit an application. This helps us verify your identity and keep your application secure.
            </p>
          </div>
          <div className="space-y-4">
            <button 
              onClick={signInWithGoogle}
              className="w-full py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all flex items-center justify-center gap-3"
            >
              <LogIn className="w-5 h-5" /> Sign in with Google
            </button>
            <button 
              onClick={onBack}
              className="w-full py-4 rounded-2xl bg-white/5 text-slate-400 font-bold hover:bg-white/10 transition-all"
            >
              Back to Home
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#020617]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full p-10 rounded-[40px] bg-white/5 border border-white/10 text-center space-y-6 backdrop-blur-xl"
        >
          <div className="w-20 h-20 rounded-3xl bg-emerald-500/20 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </div>
          <h2 className="text-3xl font-bold text-white">Application Sent!</h2>
          <p className="text-slate-400 leading-relaxed">
            Thank you for applying to Bridgelyn. Our curation team will review your application and get back to you at <strong>{formData.email}</strong> within 24-48 hours.
          </p>
          <button 
            onClick={onBack}
            className="w-full py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all"
          >
            Back to Home
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-12 px-6 bg-[#020617]">
      <div className="max-w-3xl mx-auto">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8 font-bold"
        >
          <ArrowLeft className="w-5 h-5" /> Back
        </button>

        {!type ? (
          <div className="space-y-12">
            <div className="text-center space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold text-white tracking-tight font-display">Join Bridgelyn</h1>
              <p className="text-slate-400 text-lg max-w-xl mx-auto">
                Select how you'd like to contribute to our curated network of talent and industry experts.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <button 
                onClick={() => setType('student')}
                className="p-8 rounded-[32px] bg-white/5 border border-white/10 hover:bg-blue-600/10 hover:border-blue-500/30 transition-all text-left group"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-7 h-7 text-blue-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Apply as Student</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Showcase your projects, get industry feedback, and connect with mentors.
                </p>
              </button>

              <button 
                onClick={() => setType('mentor')}
                className="p-8 rounded-[32px] bg-white/5 border border-white/10 hover:bg-indigo-600/10 hover:border-indigo-500/30 transition-all text-left group"
              >
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Briefcase className="w-7 h-7 text-indigo-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Join as Mentor</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Guide the next generation of talent and discover high-potential builders.
                </p>
              </button>
            </div>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-8 md:p-12 rounded-[40px] border border-white/10 backdrop-blur-xl"
          >
            <div className="flex items-center gap-4 mb-10">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${type === 'student' ? 'bg-blue-500/20' : 'bg-indigo-500/20'}`}>
                {type === 'student' ? <GraduationCap className="w-6 h-6 text-blue-400" /> : <Briefcase className="w-6 h-6 text-indigo-400" />}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {type === 'student' ? 'Student Application' : 'Mentor Application'}
                </h2>
                <button 
                  onClick={() => setType(null)}
                  className="text-xs text-slate-500 hover:text-white transition-colors font-bold uppercase tracking-widest"
                >
                  Change Type
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input 
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white"
                      placeholder="John Doe"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input 
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                    {type === 'student' ? 'College / University' : 'Company / Organization'}
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input 
                      type="text"
                      required
                      value={formData.organization}
                      onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                      className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white"
                      placeholder={type === 'student' ? 'IIT Delhi' : 'Google'}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                    {type === 'student' ? 'Current Year' : 'Job Title'}
                  </label>
                  <div className="relative">
                    <Target className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input 
                      type="text"
                      required
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white"
                      placeholder={type === 'student' ? '3rd Year' : 'Senior Engineer'}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">
                  {type === 'student' ? 'Portfolio / GitHub Link' : 'LinkedIn Profile'}
                </label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input 
                    type="url"
                    required
                    value={formData.portfolio}
                    onChange={(e) => setFormData({ ...formData, portfolio: e.target.value })}
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Why do you want to join Bridgelyn?</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-6 w-5 h-5 text-slate-500" />
                  <textarea 
                    required
                    value={formData.whyBridgelyn}
                    onChange={(e) => setFormData({ ...formData, whyBridgelyn: e.target.value })}
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white min-h-[120px] resize-none"
                    placeholder="Tell us about your goals..."
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-5 rounded-2xl bg-blue-600 text-white font-bold text-lg hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    <Send className="w-5 h-5" /> Submit Application
                  </>
                )}
              </button>
            </form>
          </motion.div>
        )}
      </div>
    </div>
  );
}

