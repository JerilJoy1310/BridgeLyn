import React, { useState, useEffect } from 'react';
import { 
  User, 
  Briefcase, 
  GraduationCap, 
  Mail, 
  BookOpen, 
  Award, 
  Camera,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Building2,
  Lock,
  Heart,
  Star,
  Sparkles,
  Trophy,
  ShieldCheck,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import PrivateInsightModule from './PrivateInsightModule';
import { Notification, NotificationType } from './Notification';

interface ProfileData {
  name: string;
  designation: string;
  role: 'student' | 'mentor' | 'recruiter' | 'company';
  collegeName: string;
  personalEmail: string;
  collegeEmail: string;
  phoneNumber: string;
  stream: string;
  tenthMarks: string;
  twelfthMarks: string;
  currentSem: string;
  cgpa: string;
  photoURL: string;
  interests: string[];
  expertise?: string[];
  communicationStyle?: string[];
  availability?: string;
  projectDomains: string[];
}

const XP_PER_FIELD = 5;
const XP_BONUS_PHOTO = 25;

// Logic for handling ProfileForm
export default function ProfileForm({ user, onClose, userRole }: { user: any, onClose?: () => void, userRole?: string | null }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialData, setInitialData] = useState<ProfileData | null>(null);
  const [celebrations, setCelebrations] = useState<{ id: number, amount: number, type: string }[]>([]);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);
  const roleFromContext = userRole || 'student';

  const [formData, setFormData] = useState<ProfileData>({
    name: user?.displayName || '',
    designation: '',
    role: (roleFromContext === 'recruiter' ? 'recruiter' : roleFromContext === 'mentor' ? 'mentor' : 'student') as any,
    collegeName: '',
    personalEmail: user?.email || '',
    collegeEmail: '',
    phoneNumber: '',
    stream: '',
    tenthMarks: '',
    twelfthMarks: '',
    currentSem: '',
    cgpa: '',
    photoURL: user?.photoURL || '',
    interests: [],
    expertise: [],
    communicationStyle: ['Weekly Syncs', 'Detailed Docs'],
    availability: 'medium',
    projectDomains: []
  });

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      try {
        const docRef = doc(db, 'profiles', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as ProfileData;
          const normalizedData = {
            ...data,
            interests: data.interests || [],
            expertise: data.expertise || [],
            communicationStyle: data.communicationStyle || [],
            projectDomains: data.projectDomains || []
          };
          setFormData(normalizedData);
          setInitialData(normalizedData);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `profiles/${user.uid}`);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  const triggerCelebration = (amount: number, type: string = 'Field Focus') => {
    const id = Date.now();
    setCelebrations(prev => [...prev, { id, amount, type }]);
    setTimeout(() => {
      setCelebrations(prev => prev.filter(c => c.id !== id));
    }, 3000);
  };

  const handleFieldBlur = async (field: keyof ProfileData) => {
    const wasFilled = !!initialData?.[field];
    const isFilled = !!formData[field];
    
    if (!wasFilled && isFilled) {
      const { awardXP } = await import('../services/gamification');
      await awardXP(user.uid, XP_PER_FIELD, `Profile: ${field}`);
      
      // Update local initialData so we don't award twice for the same field
      setInitialData(prev => prev ? { ...prev, [field]: formData[field] } : { [field]: formData[field] } as any);
      triggerCelebration(XP_PER_FIELD, field);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, photoURL: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      // 1. Update Profile
      await setDoc(doc(db, 'profiles', user.uid), {
        ...formData,
        updatedAt: serverTimestamp()
      });

      // 2. Sync Role to Users collection
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        role: formData.role,
        displayName: formData.name,
        photoURL: formData.photoURL,
        profileComplete: true,
        designation: formData.designation,
        collegeName: formData.collegeName,
        // Sync matching factors
        expertise: formData.expertise || [],
        interests: formData.interests || [],
        availability: formData.availability || 'medium',
        communicationStyle: formData.communicationStyle || [],
        projectDomains: formData.projectDomains || [],
        updatedAt: serverTimestamp()
      }, { merge: true });

      // 3. Sync gamification document for leaderboard
      const gamificationRef = doc(db, 'gamification', user.uid);
      const gamificationSnap = await getDoc(gamificationRef);
      if (gamificationSnap.exists()) {
        await updateDoc(gamificationRef, {
          name: formData.name,
          photoURL: formData.photoURL,
          role: formData.role
        });
      }

      // 4. Synchronize user profile to Google Cloud SQL Database
      try {
        await fetch('/api/postgres/users/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: user.uid,
            profile: formData
          })
        });
        console.log("Profile successfully synchronized to PostgreSQL backend!");
      } catch (pgErr) {
        console.error("Non-blocking PG Profile sync error:", pgErr);
      }

      setSuccess(true);
      setNotification({ message: 'Request submitted successfully', type: 'success' });
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError("Failed to save profile. Please try again.");
      setNotification({ message: 'Request in queue', type: 'error' });
      handleFirestoreError(err, OperationType.WRITE, `profiles/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="w-12 h-12 animate-spin text-blue-500 mb-4" />
        <p className="text-slate-400 font-medium">Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto relative px-4 md:px-0">
      {/* Cartoon Celebration Overlay */}
      <div className="fixed top-24 right-4 md:right-8 z-[200] pointer-events-none flex flex-col items-end gap-4 scale-75 md:scale-100 origin-top-right">
        <AnimatePresence>
          {celebrations.map((c) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, scale: 0.2, y: 100, rotate: -45 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, scale: 2, y: -200, rotate: 45 }}
              className="relative"
            >
              <div className="bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 p-6 md:p-8 rounded-[2.5rem] md:rounded-[3rem] shadow-[0_30px_60px_rgba(249,115,22,0.4)] border-[4px] md:border-[6px] border-white flex flex-col items-center justify-center gap-1 min-w-[160px] md:min-w-[200px] relative overflow-hidden">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10"
                />
                
                <div className="absolute -top-4 -left-4 md:-top-6 md:-left-6 bg-white p-2 md:p-3 rounded-full shadow-2xl scale-110 md:scale-125 border-4 border-yellow-100">
                  <Star className="w-6 h-6 md:w-8 md:h-8 text-yellow-500 fill-current" />
                </div>
                <div className="absolute -bottom-4 -right-4 md:-bottom-6 md:-right-6 bg-white p-2 md:p-3 rounded-full shadow-2xl scale-100 md:scale-110 border-4 border-orange-100">
                  <Sparkles className="w-6 h-6 md:w-8 md:h-8 text-orange-500" />
                </div>
                
                <h4 className="text-[8px] md:text-sm font-black text-white uppercase tracking-[0.2em] mb-1 drop-shadow-md">Gained Points!</h4>
                <div className="text-5xl md:text-7xl font-black text-white flex items-center gap-2 drop-shadow-[0_5px_15px_rgba(0,0,0,0.3)]">
                  <motion.span
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.3 }}
                  >
                    +{c.amount}
                  </motion.span>
                  <span className="text-sm md:text-xl font-black bg-white text-orange-600 px-2 md:px-3 py-0.5 md:py-1 rounded-xl md:rounded-2xl">XP</span>
                </div>
                <p className="text-[8px] md:text-xs font-black text-white/90 uppercase tracking-widest mt-2 bg-black/20 px-3 md:px-4 py-1 rounded-full backdrop-blur-md">
                  🚀 {c.type} Updated!
                </p>
                
                {/* Visual "Blast" effects */}
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.5], opacity: [1, 0] }}
                  transition={{ duration: 1 }}
                  className="absolute inset-0 bg-white rounded-full -z-10"
                />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="mb-8 md:mb-10 flex flex-col md:flex-row md:items-start justify-between gap-6">
        <AnimatePresence>
          {notification && (
            <Notification 
              message={notification.message}
              type={notification.type}
              onClose={() => setNotification(null)}
            />
          )}
        </AnimatePresence>
        <div className="text-center md:text-left pt-12 md:pt-0">
          <h2 className="text-3xl md:text-5xl font-black text-white mb-3 font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
            Professional <span className="text-blue-500">Identity</span>
          </h2>
          <p className="text-slate-400 font-medium max-w-xl text-sm md:text-base px-4 md:px-0">Every field you fill powers your ranking. Complete your profile to reach <span className="text-blue-400 font-bold text-sm md:text-base">Elite Status</span>.</p>
        </div>

        {onClose && (
          <button 
            onClick={onClose}
            className="fixed md:absolute top-4 left-4 md:-top-4 md:-left-16 p-3 md:p-4 rounded-2xl md:rounded-3xl bg-white/5 border border-white/10 text-slate-500 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all group z-[100]"
            title="Close Profile"
          >
            <X className="w-5 h-5 md:w-6 md:h-6 group-hover:rotate-90 transition-transform duration-300" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Profile Picture */}
        <div className="bg-white/5 p-8 rounded-[40px] border border-white/10 backdrop-blur-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -z-10 group-hover:scale-150 transition-transform duration-700" />
          <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
            <div className="relative group/avatar">
              <div className="w-32 h-32 md:w-40 md:h-40 rounded-[3rem] overflow-hidden border-4 border-blue-500/20 bg-slate-800 shadow-2xl transition-transform group-hover/avatar:scale-105 duration-500">
                {formData.photoURL ? (
                  <img src={formData.photoURL} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User className="w-16 h-16 text-slate-700" />
                  </div>
                )}
              </div>
              <label className="absolute inset-0 flex flex-col items-center justify-center bg-blue-600/60 opacity-0 group-hover/avatar:opacity-100 transition-all rounded-[3rem] cursor-pointer backdrop-blur-sm">
                <Camera className="w-8 h-8 text-white mb-2" />
                <span className="text-[10px] font-black text-white uppercase tracking-widest">+25 XP</span>
                <input type="file" className="hidden" onChange={handlePhotoUpload} accept="image/*" />
              </label>
            </div>
            <div className="text-center md:text-left space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest mb-2">
                <Star className="w-3 h-3" /> Visual Credential
              </div>
              <h3 className="text-2xl font-bold text-white tracking-tight">Identity Image</h3>
              <p className="text-sm text-slate-400 max-w-xs">Upload a clear photo to increase trust factor and profile ranking.</p>
              <div className="pt-2">
                <label className="px-6 py-2.5 rounded-2xl bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/20 transition-all cursor-pointer inline-flex items-center gap-2">
                  <Camera className="w-4 h-4" /> Select Media
                  <input type="file" className="hidden" onChange={handlePhotoUpload} accept="image/*" />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div className="bg-white/5 p-8 rounded-[40px] border border-white/10 backdrop-blur-xl space-y-8">
          <div className="flex items-center justify-between border-b border-white/5 pb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                <User className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white tracking-tight">Core Protocol</h3>
                <p className="text-xs text-slate-500">Essential personality and contact nodes.</p>
              </div>
            </div>
            <div className="text-[10px] font-black text-blue-500 bg-blue-500/10 px-3 py-1 rounded-full uppercase tracking-widest">
              +5 XP Per Field
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">
                Full Name {formData.name && <CheckCircle2 className="w-3 h-3 text-blue-500" />}
              </label>
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text" 
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  onBlur={() => handleFieldBlur('name')}
                  className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all group-hover:bg-white/10"
                  placeholder="Enter your system name"
                  required
                />
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">
                Current Designation {formData.designation && <CheckCircle2 className="w-3 h-3 text-blue-500" />}
              </label>
              <div className="relative group">
                <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text" 
                  name="designation"
                  value={formData.designation}
                  onChange={handleInputChange}
                  onBlur={() => handleFieldBlur('designation')}
                  className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all group-hover:bg-white/10"
                  placeholder="e.g. Senior Strategist"
                  required
                />
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">
                Personal Email ID {formData.personalEmail && <CheckCircle2 className="w-3 h-3 text-blue-500" />}
              </label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="email" 
                  name="personalEmail"
                  value={formData.personalEmail}
                  onChange={handleInputChange}
                  onBlur={() => handleFieldBlur('personalEmail')}
                  className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all group-hover:bg-white/10"
                  placeholder="email@domain.com"
                  required
                />
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">
                Phone Matrix {formData.phoneNumber && <CheckCircle2 className="w-3 h-3 text-blue-500" />}
              </label>
              <div className="relative group">
                <AlertCircle className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="tel" 
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  onBlur={() => handleFieldBlur('phoneNumber')}
                  className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all group-hover:bg-white/10"
                  placeholder="+X XXX-XXX-XXXX"
                  required
                />
              </div>
            </div>
            <div className="space-y-4 md:col-span-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">Account Persona</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { id: 'student', label: 'Student / Scholar', icon: GraduationCap, color: 'emerald', visible: true },
                  { id: 'mentor', label: 'Industry Mentor', icon: Briefcase, color: 'blue', visible: true },
                  { id: 'recruiter', label: 'Recruiter / Company', icon: Building2, color: 'purple', visible: true }
                ].filter(t => t.visible).map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    disabled={userRole !== null && userRole !== undefined} // Prevent role switching if assigned by auth
                    onClick={() => setFormData(prev => ({ ...prev, role: type.id as any }))}
                    className={`group/role flex items-center justify-between p-5 rounded-[24px] border transition-all duration-300 ${
                      formData.role === type.id 
                        ? 'bg-blue-600 border-blue-600 shadow-[0_10px_30px_rgba(37,99,235,0.2)]' 
                        : 'bg-white/5 border-white/10 text-slate-500 hover:border-white/20'
                    } ${userRole ? 'cursor-default opacity-90' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <type.icon className={`w-5 h-5 transition-colors ${formData.role === type.id ? 'text-white' : 'text-slate-500'}`} />
                      <span className={`text-[10px] font-black uppercase tracking-widest ${formData.role === type.id ? 'text-white' : 'text-slate-500'}`}>{type.label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Passion & Interests */}
        <div className="bg-white/5 p-8 rounded-[40px] border border-white/10 backdrop-blur-xl space-y-6">
          <div className="flex items-center gap-4 border-b border-white/5 pb-6">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/10 flex items-center justify-center">
              <Heart className="w-6 h-6 text-pink-400" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight">Shared Interests</h3>
              <p className="text-xs text-slate-500">Connecting beyond expertise. Helps in mentor matching.</p>
            </div>
          </div>
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Interests & Hobbies (Comma Separated)</label>
              <div className="relative group">
                <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-pink-500 transition-colors" />
                <input 
                  type="text" 
                  name="interests"
                  value={(formData.interests || []).join(', ')}
                  onChange={(e) => setFormData(prev => ({ ...prev, interests: e.target.value.split(',').map(s => s.trim()).filter(s => s !== '') }))}
                  onBlur={() => handleFieldBlur('interests' as any)}
                  className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                  placeholder="e.g. Chess, Photography, Sci-Fi, Trekking..."
                />
              </div>
            </div>

            {/* Project Domains */}
            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">Project Domains / Expertise (Max 5)</label>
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
                        ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20'
                        : 'bg-white/5 border-white/10 text-slate-500 hover:border-white/20'
                    }`}
                  >
                    {domain}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Communication Style */}
              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">Communication Preferences (Max 3)</label>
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
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                          : 'bg-white/5 border-white/10 text-slate-500 hover:border-white/20'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">Time Availability / Commit Intensity</label>
                <select 
                  value={formData.availability}
                  onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-[20px] px-6 py-4 text-white text-sm outline-none focus:ring-2 focus:ring-blue-600 transition-all appearance-none"
                >
                  <option value="" className="bg-slate-900">Select intensity...</option>
                  <option value="low" className="bg-slate-900">Low (1-2 hours / week)</option>
                  <option value="medium" className="bg-slate-900">Medium (3-5 hours / week)</option>
                  <option value="high" className="bg-slate-900">High (6-10 hours / week)</option>
                  <option value="custom" className="bg-slate-900">Consultant (On-demand)</option>
                </select>
                <p className="text-[9px] text-slate-500 px-2 italic">This helps our matching algorithm find the best mentor sync levels for you.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Academic Information - ONLY for students */}
        {formData.role === 'student' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-8 rounded-[40px] border border-white/10 backdrop-blur-xl space-y-8"
          >
            <div className="flex items-center justify-between border-b border-white/5 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Academic Records</h3>
                  <p className="text-xs text-slate-500">Scholastic details for network positioning.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Primary Base (College)</label>
                <div className="relative group">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                    type="text" 
                    name="collegeName"
                    value={formData.collegeName}
                    onChange={handleInputChange}
                    onBlur={() => handleFieldBlur('collegeName')}
                    className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="Institute Name"
                  />
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Knowledge Stream</label>
                <div className="relative group">
                  <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                    type="text" 
                    name="stream"
                    value={formData.stream}
                    onChange={handleInputChange}
                    onBlur={() => handleFieldBlur('stream')}
                    className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="Department or Field"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/5">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">10th Score</label>
                <input 
                  type="text" 
                  name="tenthMarks"
                  value={formData.tenthMarks}
                  onChange={handleInputChange}
                  className="w-full px-5 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Score"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">12th Score</label>
                <input 
                  type="text" 
                  name="twelfthMarks"
                  value={formData.twelfthMarks}
                  onChange={handleInputChange}
                  className="w-full px-5 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Score"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Sync (CGPA)</label>
                <input 
                  type="text" 
                  name="cgpa"
                  value={formData.cgpa}
                  onChange={handleInputChange}
                  className="w-full px-5 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Performance"
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* Professional / Company Base Information */}
        {formData.role !== 'student' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/5 p-8 rounded-[40px] border border-white/10 backdrop-blur-xl space-y-8"
          >
            <div className="flex items-center gap-4 border-b border-white/5 pb-6">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white tracking-tight">Organization Node</h3>
                <p className="text-xs text-slate-500">Verified credentials for corporate operations.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Organization / Company Name</label>
                <input 
                  type="text" 
                  name="collegeName"
                  value={formData.collegeName}
                  onChange={handleInputChange}
                  className="w-full px-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="Company Identity"
                />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Professional Domain</label>
                <input 
                  type="text" 
                  name="stream"
                  value={formData.stream}
                  onChange={handleInputChange}
                  className="w-full px-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="e.g. Talent Acquisition, Engineering"
                />
              </div>
            </div>
          </motion.div>
        )}

        {formData.role === 'student' && user && (
          <div className="mt-12">
            <PrivateInsightModule targetUserId={user.uid} />
          </div>
        )}

        {/* Action Terminal */}
        <div className="flex flex-col sm:flex-row items-center gap-8 py-8 px-4 border-t border-white/10 bg-slate-900/50 rounded-[40px] shadow-inner">
          <div className="flex-1 space-y-2">
             <div className="flex items-center gap-3">
               <div className={`p-2 rounded-lg bg-emerald-500/20 text-emerald-400 ${success ? 'animate-bounce' : ''}`}>
                 <ShieldCheck className="w-5 h-5" />
               </div>
               <h4 className="text-xl font-bold text-white uppercase tracking-tight">Sync Protocol</h4>
             </div>
             <p className="text-xs text-slate-500 font-medium italic">Commit your progress to the distributed network for maximum exposure.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <AnimatePresence>
              {success && (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex items-center gap-3 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-black uppercase text-[10px] tracking-widest"
                >
                  <CheckCircle2 className="w-4 h-4" /> Finalized
                </motion.div>
              )}
            </AnimatePresence>

            <button 
              type="submit"
              disabled={saving}
              className="group/btn relative min-w-[220px] h-16 rounded-[24px] bg-white text-slate-950 font-black uppercase tracking-[0.2em] text-xs hover:scale-105 active:scale-95 transition-all shadow-[0_20px_50px_rgba(255,255,255,0.1)] flex items-center justify-center gap-4 disabled:opacity-50"
            >
              <div className="absolute inset-0 bg-blue-600 rounded-[24px] translate-y-full group-hover/btn:translate-y-0 transition-transform duration-500 -z-10" />
              {saving ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  Encrypting...
                </>
              ) : (
                <>
                  <Save className="w-6 h-6 group-hover/btn:text-white transition-colors" />
                  <span className="group-hover/btn:text-white transition-colors">Synchronize</span>
                </>
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 rounded-3xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold flex items-center gap-3"
            >
              <AlertCircle className="w-5 h-5" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Secret Admin Portal Access */}
      {(user?.email === 'vuegenixtech@gmail.com' || 
        user?.email === 'jeriljoyjoseph2000@gmail.com' || 
        user?.email === 'adminbridgelyn@gmail.com' ||
        userRole === 'super_admin' ||
        userRole === 'admin') && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-20 pt-12 border-t border-white/5"
        >
          <div className="bg-gradient-to-br from-indigo-500/5 to-purple-500/5 rounded-[40px] border border-white/5 p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                <Lock className="w-6 h-6 text-indigo-400" />
              </div>
              <div className="text-center md:text-left">
                <h4 className="text-lg font-bold text-white uppercase tracking-tight">Governance Terminal</h4>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Management Override Required</p>
              </div>
            </div>
            <button 
              onClick={() => {
                if (onClose) onClose();
                // We need a way to pass this back to App/Dashboard
                // For now, let's assume we can trigger the portal tab
                window.dispatchEvent(new CustomEvent('trigger-admin-portal'));
              }}
              className="px-8 py-4 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 font-black uppercase text-[10px] tracking-[0.2em] hover:bg-indigo-600 hover:text-white transition-all shadow-lg"
            >
              Enter SuperAdmin Portal
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// End of ProfileForm component

