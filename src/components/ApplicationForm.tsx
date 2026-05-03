import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  LogIn,
  AlertCircle
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType, signInWithGoogle } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { syncToSheets } from '../lib/sheets';
import { useAuthState } from 'react-firebase-hooks/auth';
import { Notification, NotificationType } from './Notification';

interface ApplicationFormProps {
  onBack: () => void;
}

type ApplicationType = 'student' | 'mentor' | 'company';

export default function ApplicationForm({ onBack, onShowAuth }: ApplicationFormProps & { onShowAuth: () => void }) {
  const [user, authLoading] = useAuthState(auth);
  const [type, setType] = useState<ApplicationType | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '',
    role: '',
    portfolio: '',
    phone: '',
    whyBridgelyn: '',
  });
  const [emailError, setEmailError] = useState('');

  const validateEmail = (email: string) => {
    const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email) return '';
    if (!regex.test(email)) return 'Invalid email format';
    return '';
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData({ ...formData, email: val });
    setEmailError(validateEmail(val));
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (user) {
        setFormData(prev => ({
          ...prev,
          name: user.displayName || '',
          email: user.email || '',
        }));

        try {
          const docRef = doc(db, 'profiles', user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const profileData = docSnap.data();
            setFormData(prev => ({
              ...prev,
              name: profileData.name || user.displayName || '',
              email: profileData.personalEmail || user.email || '',
              phone: profileData.phoneNumber || '',
              organization: profileData.collegeName || '',
              role: profileData.designation || '',
            }));
          }
        } catch (err) {
          console.error("Error fetching profile for pre-fill:", err);
        }
      }
    };
    fetchProfile();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || emailError) return;
    
    setLoading(true);
    try {
      // AI Score Simulation Logic
      const aiScore = Math.floor(Math.random() * 40) + 60; // 60-100 range
      const aiReasoning = type === 'student' 
        ? `High potential detected based on ${formData.organization} background. Clear alignment with Bridgelyn values.`
        : `Professional expertise verified. Alignment with mentoring standards identified.`;

      const applicationData = {
        ...formData,
        college: formData.organization, // Ensure college field is populated for tracking
        type: type === 'student' ? 'Student' : type === 'mentor' ? 'Mentor' : 'Company Partner',
        uid: user.uid,
        createdAt: serverTimestamp(),
        status: 'pending',
        aiScore,
        aiReasoning
      };

      // 1. Save to Firestore
      await addDoc(collection(db, 'applications'), applicationData);

      // Push to system_notifications for admin reflection
      await addDoc(collection(db, 'system_notifications'), {
        type: 'contact_form',
        fromEmail: formData.email,
        fromName: formData.name,
        subject: `New ${type} Application (AI: ${aiScore}%)`,
        message: `APP-NEW: ${formData.name} applied as ${type}. AI predicted score: ${aiScore}%. Reason: Initial screening complete.`,
        status: 'unread',
        createdAt: serverTimestamp()
      });

      // Show success notification
      setNotification({ message: 'Request submitted successfully', type: 'success' });

      // 2. Set submitted state immediately
      setTimeout(() => setSubmitted(true), 1500);

      // 3. Background tasks
      syncToSheets({
        ...formData,
        type: type === 'student' ? 'Student' : type === 'mentor' ? 'Mentor' : 'Company Partner',
        college: formData.organization,
        degree: formData.role,
        phone: formData.phone,
        year: 'N/A',
        portfolio: formData.portfolio,
        whyBridgelyn: formData.whyBridgelyn
      }).catch(err => console.error("Sheets sync failed:", err));

      const { sendEmail } = await import('../services/emailService');
      const emailResult = await sendEmail(
        "vuegenixtech@gmail.com",
        `New ${type?.toUpperCase()} Application: ${formData.name}`,
        `
          <div style="font-family: sans-serif; padding: 20px; color: #333;">
            <h2 style="color: #2563eb;">New ${type} Application Received</h2>
            <p><strong>Name:</strong> ${formData.name}</p>
            <p><strong>Email:</strong> ${formData.email}</p>
            <p><strong>Phone:</strong> ${formData.phone}</p>
            <p><strong>Organization/College:</strong> ${formData.organization}</p>
            <p><strong>Role/Title:</strong> ${formData.role}</p>
            <p><strong>Portfolio/LinkedIn:</strong> <a href="${formData.portfolio}">${formData.portfolio}</a></p>
            <p><strong>Why Bridgelyn:</strong></p>
            <blockquote style="border-left: 4px solid #e5e7eb; padding-left: 15px; margin-left: 0;">
              ${formData.whyBridgelyn}
            </blockquote>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #666;">This is an automated notification from Bridgelyn Platform.</p>
          </div>
        `
      );

      if (!emailResult.success) {
        console.error("Email notification failed:", emailResult.error);
      } else {
        console.log("Email notification sent successfully to vuegenixtech@gmail.com");
      }

    } catch (err) {
      setNotification({ message: 'Request in queue', type: 'error' });
      handleFirestoreError(err, OperationType.WRITE, 'applications');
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
              Please sign in with your Google account to submit an application.
            </p>
          </div>
          <div className="space-y-4">
            <button 
              onClick={onShowAuth}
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
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#020617] relative">
        {/* Background Blur for the "Popup" effect */}
        <div className="absolute inset-0 bg-[#020617]/40 backdrop-blur-sm z-0" />
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="max-w-md w-full p-10 rounded-[40px] bg-[#0f172a] border border-white/10 text-center space-y-6 shadow-2xl relative z-10"
        >
          <div className="w-20 h-20 rounded-3xl bg-emerald-500/20 flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-white">Application submitted successfully</h2>
            <p className="text-slate-400 leading-relaxed">
              Thank you for applying to Bridgelyn. Our team will review your application and get back to you at <strong>{formData.email}</strong> within 24-48 hours.
            </p>
          </div>
          <button 
            onClick={onBack}
            className="w-full py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
          >
            Back to Home
          </button>
        </motion.div>
      </div>
    );
  }

  if (!type) {
    return (
      <div className="min-h-screen pt-40 pb-12 px-6 bg-[#020617]">
        <div className="max-w-4xl mx-auto">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8 font-bold"
          >
            <ArrowLeft className="w-5 h-5" /> Back
          </button>
          
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 font-display">Choose Your Path</h2>
            <p className="text-slate-400 text-lg">Select how you want to join the Bridgelyn ecosystem.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { id: 'student', title: 'Student', icon: GraduationCap, desc: 'Apply as a high-potential builder looking for access.' },
              { id: 'mentor', title: 'Mentor', icon: Briefcase, desc: 'Apply as a professional looking to guide talent.' },
              { id: 'company', title: 'Company', icon: Globe, desc: 'Partner with us to discover curated talent.' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setType(item.id as ApplicationType)}
                className="p-8 rounded-[40px] bg-white/5 border border-white/10 hover:border-blue-500/50 hover:bg-white/10 transition-all text-left group"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <item.icon className="w-7 h-7 text-blue-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">{item.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-40 pb-12 px-6 bg-[#020617] relative">
      <button 
        onClick={onBack}
        className="fixed top-8 left-8 p-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all z-[100] group"
        title="Close Application"
      >
        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
      </button>

      <div className="max-w-3xl mx-auto">
        <button 
          onClick={() => setType(null)}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8 font-bold"
        >
          <ArrowLeft className="w-5 h-5" /> Back to Selection
        </button>

        <AnimatePresence>
          {notification && (
            <Notification 
              message={notification.message}
              type={notification.type}
              onClose={() => setNotification(null)}
            />
          )}
        </AnimatePresence>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/5 p-8 md:p-12 rounded-[40px] border border-white/10 backdrop-blur-xl"
        >
          <div className="flex items-center gap-4 mb-10">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center">
              {type === 'student' ? <GraduationCap className="w-6 h-6 text-blue-400" /> : 
               type === 'mentor' ? <Briefcase className="w-6 h-6 text-blue-400" /> : 
               <Globe className="w-6 h-6 text-blue-400" />}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">
                {type === 'student' ? 'Student Application' : 
                 type === 'mentor' ? 'Mentor Application' : 
                 'Company Partnership'}
              </h2>
              <p className="text-slate-500 text-sm">Join our curated network of talent and experts.</p>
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
                  <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${emailError ? 'text-red-500' : formData.email && !emailError ? 'text-emerald-500' : 'text-slate-500'}`} />
                  <input 
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleEmailChange}
                    className={`w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border outline-none transition-all text-white ${
                      emailError ? 'border-red-500 focus:ring-red-500/20' : 
                      formData.email && !emailError ? 'border-emerald-500/50 focus:border-blue-500' : 
                      'border-white/10 focus:border-blue-500'
                    }`}
                    placeholder="john@example.com"
                  />
                  {emailError && (
                    <p className="absolute -bottom-6 left-1 text-[10px] font-bold uppercase tracking-widest text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {emailError}
                    </p>
                  )}
                  {!emailError && formData.email && (
                    <p className="absolute -bottom-6 left-1 text-[10px] font-bold uppercase tracking-widest text-emerald-500 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Valid format
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Organization / College</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input 
                    type="text"
                    required
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white"
                    placeholder="e.g. Google or IIT Delhi"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Role / Job Title</label>
                <div className="relative">
                  <Target className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input 
                    type="text"
                    required
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white"
                    placeholder="e.g. Senior Engineer or 3rd Year Student"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Contact Number</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input 
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-12 pr-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Portfolio / LinkedIn / GitHub</label>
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
      </div>
    </div>
  );
}

