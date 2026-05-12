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
  X,
  Target,
  Shield
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useUser } from '../contexts/UserContext';

interface ProfessionalVerificationProps {
  role: 'mentor' | 'recruiter';
  onComplete: () => void;
  onCancel: () => void;
}

const ProfessionalVerification: React.FC<ProfessionalVerificationProps> = ({ role, onComplete, onCancel }) => {
  const { isMentorAuthorized, isRecruiterAuthorized } = useUser();
  const [loading, setLoading] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  
  const isAuthorized = role === 'mentor' ? isMentorAuthorized : isRecruiterAuthorized;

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
    // Simple LinkedIn URL validation
    const linkedinRegex = /^(https?:\/\/)?(www\.)?linkedin\.com\/.*$/;
    return linkedinRegex.test(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    if (!isAuthorized) {
      setError(`ACCESS DENIED: Your email (${auth.currentUser.email}) is not whitelisted for ${role} access. Please contact the Governance team.`);
      return;
    }

    setError(null);

    // Strict Validation for Mandatory Fields
    const mandatoryFields = [
      formData.fullName, 
      formData.officialEmail, 
      formData.phone, 
      formData.designation, 
      formData.company, 
      formData.linkedin, 
      formData.experience, 
      formData.specialization, 
      formData.location
    ];
    
    if (mandatoryFields.some(field => !field.trim())) {
      setError("Please fill in all mandatory fields to proceed.");
      return;
    }

    if (!validateLinkedIn(formData.linkedin)) {
      setError("Please provide a valid LinkedIn Profile URL (mandatory).");
      return;
    }

    setLoading(true);
    try {
      const collectionName = role === 'mentor' ? 'mentor_applications' : 'recruiter_applications';
      const userRef = doc(db, 'users', auth.currentUser.uid);
      
      const applicationData = {
        uid: auth.currentUser.uid,
        userId: auth.currentUser.uid,
        status: 'pending',
        submittedAt: serverTimestamp(),
        ...formData,
        // Aligned field names for SuperAdmin approval portal
        name: formData.fullName,
        email: formData.officialEmail,
        companyName: formData.company, // Aliased for Recruiter approval view
        industry: formData.specialization, // Aliased for Recruiter approval view
        type: role
      };

      // 1. Create Application Record
      await setDoc(doc(db, collectionName, auth.currentUser.uid), applicationData);

      // 2. Update User Profile Status
      await updateDoc(userRef, {
        role, // Set user's role to 'mentor' or 'recruiter'
        applicationSubmitted: true,
        approvalStatus: 'pending', // Approval status to 'pending'
        isAuthorized: false,
        updatedAt: serverTimestamp(),
        displayName: formData.fullName,
        photoURL: formData.photoURL,
        company: formData.company,
        designation: formData.designation,
        officialEmail: formData.officialEmail,
        linkedin: formData.linkedin
      });

      // 3. Notify Admin Team
      await setDoc(doc(db, 'system_notifications', `${role}_app_${auth.currentUser.uid}`), {
        type: `${role}_application`,
        userId: auth.currentUser.uid,
        userName: formData.fullName,
        userEmail: formData.officialEmail,
        title: `New ${role === 'mentor' ? 'Mentor' : 'Recruiter'} Application`,
        message: `${formData.fullName} from ${formData.company} has applied for verification.`,
        status: 'unread',
        createdAt: serverTimestamp()
      });

      setSubmitted(true);
    } catch (err) {
      console.error("Verification submission failed:", err);
      handleFirestoreError(err, OperationType.WRITE, 'verification');
      setError("Submission failed. Please try again.");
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
            className="w-full py-4 rounded-2xl bg-white text-slate-900 font-bold hover:bg-slate-100 transition-all font-display uppercase tracking-widest text-xs"
          >
            Acknowledge & Continue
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
          <h2 className="text-2xl font-bold text-white flex items-center gap-3 font-display">
            <Shield className="w-7 h-7 text-blue-400" /> Identity Verification
          </h2>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1 italic">Authorized Professionals Only</p>
        </div>
        <button onClick={onCancel} className="p-2 hover:bg-white/5 rounded-full transition-colors text-slate-500">
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto custom-scrollbar">
        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold flex items-center gap-3 animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="flex flex-col items-center gap-4 mb-4">
          <div className="relative group">
            <div className="w-24 h-24 rounded-3xl bg-slate-800 border-2 border-white/10 overflow-hidden shadow-2xl group-hover:border-blue-500 transition-all">
              <img 
                src={formData.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${auth.currentUser?.email}&backgroundColor=b6e3f4,c0aede,d1d4f9`} 
                alt="Profile Preview"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-blue-600 border-2 border-[#0f172a] flex items-center justify-center text-white shadow-lg">
              <Camera className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Profile Photo (Optional)</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Full Name *</label>
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="text"
                required
                placeholder="First Last"
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Official Email ID *</label>
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="email"
                required
                placeholder="name@organization.com"
                value={formData.officialEmail}
                onChange={(e) => setFormData({...formData, officialEmail: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Phone Number *</label>
            <div className="relative group">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="tel"
                required
                placeholder="+1 234 567 890"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Current Designation *</label>
            <div className="relative group">
              <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="text"
                required
                placeholder="e.g. Senior Architect"
                value={formData.designation}
                onChange={(e) => setFormData({...formData, designation: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Organization Name *</label>
            <div className="relative group">
              <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="text"
                required
                placeholder="Company or University"
                value={formData.company}
                onChange={(e) => setFormData({...formData, company: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">LinkedIn Profile URL *</label>
            <div className="relative group">
              <Linkedin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="url"
                required
                placeholder="https://linkedin.com/in/..."
                value={formData.linkedin}
                onChange={(e) => setFormData({...formData, linkedin: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Experience *</label>
            <div className="relative group">
              <Award className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="text"
                required
                placeholder="e.g. 8+ Years"
                value={formData.experience}
                onChange={(e) => setFormData({...formData, experience: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Domain/Specialization *</label>
            <div className="relative group">
              <Target className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="text"
                required
                placeholder="e.g. AI / Fintech"
                value={formData.specialization}
                onChange={(e) => setFormData({...formData, specialization: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
          </div>

          <div className="col-span-1 md:col-span-2 space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Location *</label>
            <div className="relative group">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-all" />
              <input 
                type="text"
                required
                placeholder="City, Country"
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-12 pr-6 text-white text-sm outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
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
            className="flex-[2] py-4 rounded-2xl bg-blue-600 text-white font-black uppercase text-[10px] tracking-widest hover:bg-blue-500 transition-all shadow-xl flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : <><CheckCircle2 className="w-4 h-4" /> Finalize Submission</>}
          </button>
        </div>
      </form>
    </motion.div>
  );
};

export default ProfessionalVerification;
