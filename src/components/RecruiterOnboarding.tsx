import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building2, 
  Linkedin, 
  Target, 
  Send, 
  ArrowRight,
  CheckCircle2,
  Globe,
  Briefcase,
  Users,
  ShieldCheck,
  AlertCircle,
  Loader2,
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Clock
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { doc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { sendEmail } from '../services/emailService';
import { Notification, NotificationType } from './Notification';

interface RecruiterOnboardingProps {
  onComplete?: () => void;
}

export default function RecruiterOnboarding({ onComplete }: RecruiterOnboardingProps) {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);
  const [formData, setFormData] = useState({
    fullName: auth.currentUser?.displayName || '',
    officialEmail: auth.currentUser?.email || '',
    phone: '',
    companyName: '',
    designation: '',
    linkedinProfile: '',
    experience: '',
    location: '',
    website: '',
    industry: '',
    recruitmentGoals: '',
    hiringDomains: [] as string[],
    referralSource: '',
    photoURL: ''
  });

  const domains = [
    'Software Engineering',
    'Data Science',
    'Product Management',
    'Design/UI/UX',
    'Marketing',
    'Sales/Business Development',
    'Operations',
    'AI/ML Research'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setIsSubmitting(true);
    try {
      const applicationData = {
        uid: auth.currentUser.uid,
        ...formData,
        status: 'pending',
        type: 'recruiter',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // 1. Create Recruiter Application
      await setDoc(doc(db, 'recruiter_applications', auth.currentUser.uid), applicationData);

      // 2. Update user basic info
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        displayName: formData.fullName,
        company: formData.companyName,
        designation: formData.designation,
        linkedin: formData.linkedinProfile,
        phone: formData.phone,
        location: formData.location,
        experience: formData.experience,
        photoURL: formData.photoURL || auth.currentUser.photoURL,
        approvalStatus: 'pending',
        applicationSubmitted: true,
      });

      // 3. Notify Admin
      await setDoc(doc(db, 'system_notifications', `recruiter_app_${auth.currentUser.uid}`), {
        type: 'recruiter_application',
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName,
        userEmail: auth.currentUser.email,
        title: 'New Recruiter Application',
        message: `${formData.fullName} from ${formData.companyName} has applied to join as a recruiter.`,
        status: 'unread',
        createdAt: serverTimestamp()
      });

      // Synchronize recruiter application data to PostgreSQL Cloud SQL
      try {
        await fetch('/api/postgres/users/recruiter-app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: auth.currentUser.uid,
            application: formData
          })
        });
        console.log("Recruiter application synchronized to PostgreSQL backend successfully!");
      } catch (pgErr) {
        console.error("Non-blocking PG Recruiter onboarding sync error:", pgErr);
      }

      // 4. Send Email to Super-Admin
      await sendEmail(
        'vuegenixtech@gmail.com',
        `New Recruiter Application: ${formData.fullName}`,
        `
          <div style="font-family: sans-serif; padding: 20px; border: 2px solid #3b82f6; border-radius: 20px;">
            <h2 style="color: #3b82f6;">New Recruiter Application</h2>
            <p><strong>Name:</strong> ${formData.fullName}</p>
            <p><strong>Official Email:</strong> ${formData.officialEmail}</p>
            <p><strong>Phone:</strong> ${formData.phone}</p>
            <p><strong>Company:</strong> ${formData.companyName}</p>
            <p><strong>Designation:</strong> ${formData.designation}</p>
            <p><strong>Experience:</strong> ${formData.experience}</p>
            <p><strong>Location:</strong> ${formData.location}</p>
            <p><strong>LinkedIn:</strong> ${formData.linkedinProfile}</p>
            <p><strong>Hiring Domains:</strong> ${formData.hiringDomains.join(', ')}</p>
            <p><strong>Recruitment Goals:</strong> ${formData.recruitmentGoals}</p>
            <div style="margin-20px 0; padding: 15px; background: #f8fafc; border-radius: 10px;">
              Please review the application in the Super Admin Portal.
            </div>
          </div>
        `
      );

      setNotification({ 
        message: 'Your account has been submitted successfully. Your request is currently under review by the Super Admin team.', 
        type: 'success' 
      });
      
      setStep(3); // Completion step
      if (onComplete) {
        setTimeout(onComplete, 3000);
      }
    } catch (err) {
      console.error("Recruiter onboarding failed:", err);
      handleFirestoreError(err, OperationType.WRITE, 'recruiter_applications');
      setNotification({ message: 'Failed to submit application. Please try again.', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleDomain = (domain: string) => {
    setFormData(prev => ({
      ...prev,
      hiringDomains: prev.hiringDomains.includes(domain)
        ? prev.hiringDomains.filter(d => d !== domain)
        : [...prev.hiringDomains, domain]
    }));
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message} 
            type={notification.type} 
            onClose={() => setNotification(null)} 
          />
        )}
      </AnimatePresence>

      <div className="mb-12 text-center space-y-4">
        <div className="w-20 h-20 rounded-[28px] bg-blue-600 flex items-center justify-center mx-auto shadow-2xl shadow-blue-500/20 mb-6">
          <Briefcase className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-4xl font-black text-white tracking-tight italic uppercase">Recruiter Credentials</h1>
        <p className="text-zinc-500 max-w-lg mx-auto font-medium">
          Verify your professional identity to gain access to Bridgelyn's elite talent ecosystem.
        </p>

        {/* Progress Stepper */}
        <div className="flex items-center justify-center gap-4 pt-4">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                step >= s ? 'bg-blue-600 border-blue-600 text-white' : 'border-zinc-800 text-zinc-500'
              }`}>
                {step > s ? <CheckCircle2 className="w-5 h-5" /> : <span className="text-xs font-bold">{s}</span>}
              </div>
              {s < 3 && <div className={`w-12 h-1 ${step > s ? 'bg-blue-600' : 'bg-zinc-800'} rounded-full`} />}
            </div>
          ))}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 md:p-12 backdrop-blur-xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[100px] -z-10" />
        
        {step === 1 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                  <UserIcon className="w-3 h-3" /> Full Name
                </label>
                <input 
                  type="text"
                  required
                  placeholder="Official Profile Name"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                  value={formData.fullName}
                  onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                  <Mail className="w-3 h-3" /> Official Email ID
                </label>
                <input 
                  type="email"
                  required
                  placeholder="name@company.com"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                  value={formData.officialEmail}
                  onChange={(e) => setFormData({...formData, officialEmail: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                  <Phone className="w-3 h-3" /> Phone Number
                </label>
                <input 
                  type="tel"
                  required
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                  <MapPin className="w-3 h-3" /> Current Location
                </label>
                <input 
                  type="text"
                  required
                  placeholder="City, Country"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                  <Building2 className="w-3 h-3" /> Company/Organization
                </label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Google, Tesla, StartupX"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                  value={formData.companyName}
                  onChange={(e) => setFormData({...formData, companyName: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                  <Briefcase className="w-3 h-3" /> Current Designation
                </label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Talent Acquisition Lead"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                  value={formData.designation}
                  onChange={(e) => setFormData({...formData, designation: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                  <Clock className="w-3 h-3" /> Years of Experience
                </label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. 5+ years"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                  value={formData.experience}
                  onChange={(e) => setFormData({...formData, experience: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-3">
                   {formData.photoURL || auth.currentUser?.photoURL ? (
                     <img src={formData.photoURL || auth.currentUser?.photoURL || ''} className="w-8 h-8 rounded-full object-cover" />
                   ) : (
                     <UserIcon className="w-3 h-3" />
                   )}
                   Profile Photo URL (Optional)
                </label>
                <input 
                  type="url"
                  placeholder="Direct image link"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                  value={formData.photoURL}
                  onChange={(e) => setFormData({...formData, photoURL: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                <Linkedin className="w-3 h-3" /> LinkedIn Profile URL (Mandatory)
              </label>
              <input 
                type="url"
                required
                placeholder="https://linkedin.com/in/username"
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                value={formData.linkedinProfile}
                onChange={(e) => setFormData({...formData, linkedinProfile: e.target.value})}
              />
            </div>

            <button 
              onClick={() => setStep(2)}
              disabled={!formData.fullName || !formData.officialEmail || !formData.phone || !formData.companyName || !formData.designation || !formData.linkedinProfile || !formData.location || !formData.experience}
              className="w-full py-5 rounded-2xl bg-blue-600 text-white font-black text-sm uppercase tracking-widest hover:bg-blue-500 transition-all flex items-center justify-center gap-3 shadow-xl disabled:opacity-50"
            >
              Continue to Preferences <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleSubmit} className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-4">
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                <Users className="w-3 h-3" /> Targeted Hiring Domains
              </label>
              <div className="flex flex-wrap gap-2">
                {domains.map(domain => (
                  <button
                    key={domain}
                    type="button"
                    onClick={() => toggleDomain(domain)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                      formData.hiringDomains.includes(domain)
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white/5 text-zinc-500 border-white/10 hover:border-white/20'
                    }`}
                  >
                    {domain}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 flex items-center gap-2">
                <Target className="w-3 h-3" /> Primary Recruitment Goals
              </label>
              <textarea 
                required
                rows={4}
                placeholder="What kind of talent are you looking for? (e.g. Interns, Senior Devs, Industry Specialists)"
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all placeholder:text-zinc-600"
                value={formData.recruitmentGoals}
                onChange={(e) => setFormData({...formData, recruitmentGoals: e.target.value})}
              />
            </div>

            <div className="flex items-center gap-4">
              <button 
                type="button"
                onClick={() => setStep(1)}
                className="px-8 py-5 rounded-2xl bg-white/5 border border-white/10 text-white font-black text-sm uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-3"
              >
                Back
              </button>
              <button 
                type="submit"
                disabled={isSubmitting || formData.hiringDomains.length === 0 || !formData.recruitmentGoals}
                className="flex-1 py-5 rounded-2xl bg-white text-slate-900 font-black text-sm uppercase tracking-widest hover:bg-slate-100 transition-all flex items-center justify-center gap-3 shadow-xl disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                ) : (
                  <>Submit Application <Send className="w-5 h-5" /></>
                )}
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div className="text-center py-12 space-y-8 animate-in fade-in zoom-in duration-700">
            <div className="w-24 h-24 rounded-full bg-emerald-500/10 border-2 border-emerald-500/50 flex items-center justify-center mx-auto mb-8 relative">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 12 }}
              >
                <ShieldCheck className="w-12 h-12 text-emerald-500" />
              </motion.div>
              <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-[20px] -z-10" />
            </div>
            
            <div className="space-y-4">
              <h2 className="text-4xl font-black text-white italic tracking-tight">Application Transmitted</h2>
              <p className="text-zinc-400 max-w-md mx-auto text-lg">
                Your credentials have been successfully submitted to the Bridgelyn review board.
              </p>
            </div>

            <div className="p-6 rounded-[32px] bg-emerald-500/5 border border-emerald-500/20 max-w-sm mx-auto">
              <div className="flex items-start gap-4 text-left">
                <AlertCircle className="w-6 h-6 text-emerald-500 shrink-0 mt-1" />
                <div className="space-y-1">
                  <p className="text-white font-bold text-sm">Status: Under Review</p>
                  <p className="text-zinc-500 text-xs">Standard verification time: 24-48 business hours. You'll receive a notification upon access grant.</p>
                </div>
              </div>
            </div>

            <p className="text-zinc-600 text-xs uppercase tracking-[0.2em] font-black pt-8">
              System Instance: Curated Access Logic v4.2.1
            </p>
          </div>
        )}
      </motion.div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 opacity-50">
        <div className="p-6 rounded-[24px] bg-white/5 border border-white/10 flex items-center gap-4">
          <ShieldCheck className="w-6 h-6 text-blue-500" />
          <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-none">KYC Verified</span>
        </div>
        <div className="p-6 rounded-[24px] bg-white/5 border border-white/10 flex items-center gap-4">
          <Target className="w-6 h-6 text-indigo-500" />
          <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-none">Smart Matching</span>
        </div>
        <div className="p-6 rounded-[24px] bg-white/5 border border-white/10 flex items-center gap-4">
          <Globe className="w-6 h-6 text-emerald-500" />
          <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-none">Global Network</span>
        </div>
      </div>
    </div>
  );
}
