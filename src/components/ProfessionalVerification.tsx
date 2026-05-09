import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Mail, 
  Phone, 
  Briefcase, 
  Building2, 
  Linkedin, 
  MapPin, 
  Award, 
  Camera,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

interface ProfessionalVerificationProps {
  role: 'mentor' | 'recruiter';
  onComplete: () => void;
  onCancel: () => void;
}

const ProfessionalVerification: React.FC<ProfessionalVerificationProps> = ({ role, onComplete, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  
  const [formData, setFormData] = useState({
    fullName: auth.currentUser?.displayName || '',
    officialEmail: auth.currentUser?.email || '',
    phone: '',
    designation: '',
    company: '',
    linkedin: '',
    experience: '',
    specialization: '', // Domain/Specialization
    location: '',
    photoURL: auth.currentUser?.photoURL || ''
  });

  React.useEffect(() => {
    const checkExistingApplication = async () => {
      if (!auth.currentUser) return;
      
      try {
        const collectionName = role === 'mentor' ? 'mentor_applications' : 'recruiter_applications';
        const docRef = doc(db, collectionName, auth.currentUser.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.status === 'pending') {
            setSubmitted(true);
          }
        }
      } catch (err) {
        console.error("Error checking existing application:", err);
      } finally {
        setCheckingExisting(false);
      }
    };

    checkExistingApplication();
  }, [role]);

  const validateLinkedIn = (url: string) => {
    const pattern = /^(https?:\/\/)?(www\.)?linkedin\.com\/(in|company)\/[a-zA-Z0-9_-]+\/?$/;
    return pattern.test(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Strict Validation
    if (!formData.fullName || !formData.officialEmail || !formData.phone || !formData.designation || !formData.company || !formData.linkedin || !formData.experience || !formData.specialization || !formData.location) {
      setError("Please fill in all mandatory fields.");
      return;
    }

    if (!validateLinkedIn(formData.linkedin)) {
      setError("Please provide a valid LinkedIn profile URL.");
      return;
    }

    setLoading(true);
    try {
      const collectionName = role === 'mentor' ? 'mentor_applications' : 'recruiter_applications';
      const userRef = doc(db, 'users', auth.currentUser!.uid);
      
      const applicationData: any = {
        uid: auth.currentUser!.uid,
        userId: auth.currentUser!.uid,
        status: 'pending',
        submittedAt: serverTimestamp(),
        ...formData
      };

      // Ensure field consistency for Super Admin Portal
      if (role === 'recruiter') {
        applicationData.companyName = formData.company;
        applicationData.domain = formData.specialization;
      } else {
        applicationData.category = 'Industry Professional';
      }

      // 1. Create Application Record
      await setDoc(doc(db, collectionName, auth.currentUser!.uid), applicationData);

      // 2. Update User Profile Status
      await updateDoc(userRef, {
        role, // Explicitly set role
        applicationSubmitted: true,
        approvalStatus: 'pending',
        isAuthorized: false,
        updatedAt: serverTimestamp(),
        // Sync basic info to user doc
        displayName: formData.fullName,
        photoURL: formData.photoURL,
        company: formData.company,
        designation: formData.designation
      });

      // 3. Optional: Send Notification Email to Super Admin (omitted for brevity here as it's secondary to functional req)

      setSubmitted(true);
      // Removed auto-close to let user read the confirmation
    } catch (err) {
      console.error("Verification submission failed:", err);
      handleFirestoreError(err, OperationType.WRITE, 'verification');
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingExisting) {
    return (
      <div className="bg-[#0f172a] border border-white/10 rounded-[40px] shadow-2xl p-20 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
      </div>
    );
  }

  if (submitted) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white/10 backdrop-blur-2xl p-10 rounded-[40px] border border-white/20 text-center max-w-lg w-full shadow-2xl"
      >
        <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-12 h-12 text-emerald-400" />
        </div>
        <h2 className="text-3xl font-bold text-white mb-4">Submission Successful</h2>
        <p className="text-slate-300 leading-relaxed mb-8">
          Your account has been submitted successfully. Your request is currently under review by the Super Admin team.
        </p>
        <div className="flex flex-col gap-4">
          <div className="text-[10px] font-black text-emerald-400 uppercase tracking-widest bg-emerald-500/10 py-2 px-4 rounded-full inline-block">
            Verification Protocol: Active
          </div>
          <button 
            onClick={() => onComplete()}
            className="w-full py-4 rounded-2xl bg-white text-slate-900 font-bold hover:bg-slate-100 transition-all"
          >
            Go to Limited Dashboard
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-[#0f172a] border border-white/10 rounded-[40px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
    >
      <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Shield className="w-7 h-7 text-blue-400" /> Professional Verification
          </h2>
          <p className="text-slate-500 text-xs mt-1 font-medium italic">Complete your registry to access the Bridgelyn ecosystem.</p>
        </div>
        <button onClick={onCancel} className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500">
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold flex items-center gap-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Profile Photo Preview/Upload */}
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="relative group">
            <div className="w-24 h-24 rounded-3xl bg-slate-800 border-2 border-white/10 overflow-hidden shadow-2xl group-hover:border-blue-500 transition-all">
              <img 
                src={formData.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${auth.currentUser?.email}&backgroundColor=b6e3f4,c0aede,d1d4f9`} 
                alt="Profile Preview"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-blue-600 border-2 border-[#0f172a] flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
              <Camera className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Profile Photo (Optional)</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Full Name *</label>
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Official Email ID *</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="email"
                required
                value={formData.officialEmail}
                onChange={(e) => setFormData({...formData, officialEmail: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Phone Number *</label>
            <div className="relative group">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Current Designation *</label>
            <div className="relative group">
              <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="text"
                required
                value={formData.designation}
                onChange={(e) => setFormData({...formData, designation: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Company/Organization Name *</label>
            <div className="relative group">
              <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="text"
                required
                value={formData.company}
                onChange={(e) => setFormData({...formData, company: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">LinkedIn Profile URL *</label>
            <div className="relative group">
              <Linkedin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="url"
                required
                placeholder="https://linkedin.com/in/yourname"
                value={formData.linkedin}
                onChange={(e) => setFormData({...formData, linkedin: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Experience *</label>
            <div className="relative group">
              <Award className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="text"
                required
                placeholder="e.g. 5+ years"
                value={formData.experience}
                onChange={(e) => setFormData({...formData, experience: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Domain/Specialization *</label>
            <div className="relative group">
              <Target className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="text"
                required
                placeholder="e.g. Full Stack Development"
                value={formData.specialization}
                onChange={(e) => setFormData({...formData, specialization: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="col-span-1 md:col-span-2 space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Location *</label>
            <div className="relative group">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input 
                type="text"
                required
                placeholder="City, Country"
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-4 pt-4">
          <button 
            type="button"
            onClick={onCancel}
            className="flex-1 py-4 rounded-2xl bg-white/5 border border-white/10 text-slate-400 font-bold uppercase text-[10px] tracking-widest hover:bg-white/10 transition-all"
          >
            Cancel
          </button>
          <button 
            type="submit"
            disabled={loading}
            className="flex-[2] py-4 rounded-2xl bg-blue-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-4 h-4" /> Submit for Verification</>}
          </button>
        </div>
      </form>
    </motion.div>
  );
};

const Shield: React.FC<{ className?: string }> = ({ className }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const Target: React.FC<{ className?: string }> = ({ className }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

export default ProfessionalVerification;
