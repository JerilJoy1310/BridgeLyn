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
  Trophy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import PrivateInsightModule from './PrivateInsightModule';

interface ProfileData {
  name: string;
  designation: string;
  role: 'student' | 'professional' | 'company';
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
}

const XP_PER_FIELD = 5;
const XP_BONUS_PHOTO = 25;

export default function ProfileForm({ user }: { user: any }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialData, setInitialData] = useState<ProfileData | null>(null);
  const [celebrations, setCelebrations] = useState<{ id: number, amount: number }[]>([]);
  const [formData, setFormData] = useState<ProfileData>({
    name: user?.displayName || '',
    designation: '',
    role: 'student',
    collegeName: '',
    personalEmail: user?.email || '',
    collegeEmail: '',
    phoneNumber: '',
    stream: '',
    tenthMarks: '',
    twelfthMarks: '',
    currentSem: '',
    cgpa: '',
    photoURL: user?.photoURL || ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      try {
        const docRef = doc(db, 'profiles', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as ProfileData;
          setFormData(data);
          setInitialData(data);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `profiles/${user.uid}`);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  const triggerCelebration = (amount: number) => {
    const id = Date.now();
    setCelebrations(prev => [...prev, { id, amount }]);
    setTimeout(() => {
      setCelebrations(prev => prev.filter(c => c.id !== id));
    }, 4000);
  };

  const calculateXPGain = () => {
    let gain = 0;
    const fields: (keyof ProfileData)[] = [
      'name', 'designation', 'collegeName', 'personalEmail', 
      'collegeEmail', 'phoneNumber', 'stream', 'tenthMarks', 
      'twelfthMarks', 'currentSem', 'cgpa'
    ];

    fields.forEach(field => {
      const wasFilled = !!initialData?.[field];
      const isFilled = !!formData[field];
      if (!wasFilled && isFilled) {
        gain += XP_PER_FIELD;
      }
    });

    if (!initialData?.photoURL && formData.photoURL) {
      gain += XP_BONUS_PHOTO;
    }

    return gain;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setFormData(prev => ({ ...prev, [name]: val }));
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
      const xpGain = calculateXPGain();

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
        updatedAt: serverTimestamp()
      }, { merge: true });

      // 3. Award XP progressively
      if (xpGain > 0) {
        const { awardXP } = await import('../services/gamification');
        await awardXP(user.uid, xpGain, 'Profile Progression');
        triggerCelebration(xpGain);
      }

      setInitialData(formData); // Update initial state to prevent double XP on resave
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError("Failed to save profile. Please try again.");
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
    <div className="max-w-4xl mx-auto relative px-4">
      {/* Cartoon Celebration Overlay */}
      <div className="fixed top-24 right-8 z-[200] pointer-events-none flex flex-col items-end gap-4">
        <AnimatePresence>
          {celebrations.map((c) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, scale: 0.5, y: 50, rotate: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, scale: 1.5, y: -100, rotate: 20 }}
              className="relative group"
            >
              <div className="bg-gradient-to-br from-yellow-300 to-orange-500 p-6 rounded-[2rem] shadow-[0_20px_50px_rgba(245,158,11,0.3)] border-4 border-white flex flex-col items-center justify-center gap-1 min-w-[140px]">
                <div className="absolute -top-4 -right-4 bg-white p-2 rounded-full shadow-lg scale-125">
                  <Star className="w-6 h-6 text-yellow-500 fill-current" />
                </div>
                <div className="absolute -bottom-4 -left-4 bg-white p-2 rounded-full shadow-lg scale-75">
                  <Sparkles className="w-6 h-6 text-orange-500" />
                </div>
                
                <h4 className="text-xs font-black text-orange-950 uppercase tracking-widest">Level Progression</h4>
                <div className="text-4xl font-black text-white flex items-center gap-1">
                  +{c.amount}
                  <span className="text-sm font-black opacity-80 mt-2">XP</span>
                </div>
                <p className="text-[10px] font-black text-white/80 uppercase tracking-tighter">Profile Sync Success</p>
                
                {/* Visual "Particles" */}
                <motion.div 
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1, repeat: Infinity }}
                  className="absolute inset-0 bg-white/20 rounded-[2rem] blur-xl -z-10"
                />
              </div>
              <div className="mt-3 flex items-center gap-2 bg-blue-600/90 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 self-end mr-4">
                <Trophy className="w-3.5 h-3.5 text-white" />
                <span className="text-[9px] font-black text-white uppercase tracking-widest italic animate-pulse">Power Up!</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="mb-10 text-center md:text-left">
        <h2 className="text-4xl md:text-5xl font-black text-white mb-3 font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
          Professional <span className="text-blue-500">Identity</span>
        </h2>
        <p className="text-slate-400 font-medium max-w-xl">Every field you fill powers your ranking. Complete your profile to reach <span className="text-blue-400 font-bold">Elite Status</span>.</p>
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
                  className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all group-hover:bg-white/10"
                  placeholder="+X XXX-XXX-XXXX"
                  required
                />
              </div>
            </div>
            <div className="space-y-4 md:col-span-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-1">Account Role Designation</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { id: 'student', label: 'Scholar', icon: GraduationCap, color: 'emerald' },
                  { id: 'professional', label: 'Maverick', icon: Briefcase, color: 'blue' },
                  { id: 'company', label: 'Organization', icon: Building2, color: 'purple' }
                ].map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, role: type.id as any }))}
                    className={`group/role flex items-center justify-between p-5 rounded-[24px] border transition-all duration-300 ${
                      formData.role === type.id 
                        ? 'bg-blue-600 border-blue-600 shadow-[0_10px_30px_rgba(37,99,235,0.2)]' 
                        : 'bg-white/5 border-white/10 text-slate-500 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <type.icon className={`w-5 h-5 transition-colors ${formData.role === type.id ? 'text-white' : 'text-slate-500'}`} />
                      <span className={`text-[10px] font-black uppercase tracking-widest ${formData.role === type.id ? 'text-white' : 'text-slate-500'}`}>{type.label}</span>
                    </div>
                    {formData.role === type.id && (
                      <motion.div layoutId="active-role" className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_10px_white]" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Academic Information */}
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
              <div className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-full uppercase tracking-widest">
                High Level Status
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
                    className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="Institute Name"
                    required={formData.role === 'student'}
                  />
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">College Email Encryption</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                    type="email" 
                    name="collegeEmail"
                    value={formData.collegeEmail}
                    onChange={handleInputChange}
                    className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="id@college.edu"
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
                    className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="Department or Field"
                    required={formData.role === 'student'}
                  />
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Phase Cycle (Semester)</label>
                <div className="relative group">
                  <Award className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-emerald-500 transition-colors" />
                  <input 
                    type="text" 
                    name="currentSem"
                    value={formData.currentSem}
                    onChange={handleInputChange}
                    className="w-full pl-12 pr-6 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="e.g. Phase 5 / Sem 6"
                    required={formData.role === 'student'}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/5">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Rank 1 (10th %)</label>
                <input 
                  type="text" 
                  name="tenthMarks"
                  value={formData.tenthMarks}
                  onChange={handleInputChange}
                  className="w-full px-5 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Score"
                  required={formData.role === 'student'}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Rank 2 (12th %)</label>
                <input 
                  type="text" 
                  name="twelfthMarks"
                  value={formData.twelfthMarks}
                  onChange={handleInputChange}
                  className="w-full px-5 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Score"
                  required={formData.role === 'student'}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Current Sync (CGPA)</label>
                <input 
                  type="text" 
                  name="cgpa"
                  value={formData.cgpa}
                  onChange={handleInputChange}
                  className="w-full px-5 py-4 rounded-[20px] bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Performance"
                  required={formData.role === 'student'}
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
    </div>
  );
}

// Add ShieldCheck icon since it was used in code but not imported
import { ShieldCheck } from 'lucide-react';

