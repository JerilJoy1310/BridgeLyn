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
  Heart
} from 'lucide-react';
import { motion } from 'motion/react';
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

export default function ProfileForm({ user }: { user: any }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
          setFormData(docSnap.data() as ProfileData);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `profiles/${user.uid}`);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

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

      // 3. Award XP for profile completion
      const { awardXP, XP_VALUES } = await import('../services/gamification');
      await awardXP(user.uid, XP_VALUES.PROFILE_ADVANCED, 'Profile Completion');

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
    <div className="max-w-4xl mx-auto">
      <div className="mb-10">
        <h2 className="text-3xl font-bold text-white mb-2 font-display">Complete Your Profile</h2>
        <p className="text-slate-400">Tell us more about yourself to unlock personalized opportunities.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Profile Picture */}
        <div className="bg-white/5 p-8 rounded-[32px] border border-white/10 backdrop-blur-xl">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-blue-500/20 bg-slate-800">
                {formData.photoURL ? (
                  <img src={formData.photoURL} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User className="w-12 h-12 text-slate-600" />
                  </div>
                )}
              </div>
              <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer">
                <Camera className="w-8 h-8 text-white" />
                <input type="file" className="hidden" onChange={handlePhotoUpload} accept="image/*" />
              </label>
            </div>
            <div className="text-center md:text-left">
              <h3 className="text-xl font-bold text-white mb-1">Profile Picture</h3>
              <p className="text-sm text-slate-400 mb-4">Upload a professional photo of yourself.</p>
              <label className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold hover:bg-white/10 transition-all cursor-pointer inline-block">
                Choose Image
                <input type="file" className="hidden" onChange={handlePhotoUpload} accept="image/*" />
              </label>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div className="bg-white/5 p-8 rounded-[32px] border border-white/10 backdrop-blur-xl space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <User className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-white">Basic Information</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Full Name</label>
              <input 
                type="text" 
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Enter your full name"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Current Designation</label>
              <input 
                type="text" 
                name="designation"
                value={formData.designation}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="e.g. Software Engineer, Student"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Personal Email ID</label>
              <input 
                type="email" 
                name="personalEmail"
                value={formData.personalEmail}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="yourname@gmail.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Phone Number</label>
              <input 
                type="tel" 
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="+91 98765 43210"
                required
              />
            </div>
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Account Type</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'student', label: 'Student', icon: GraduationCap },
                  { id: 'professional', label: 'Professional', icon: Briefcase },
                  { id: 'company', label: 'Company', icon: Building2 }
                ].map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, role: type.id as any }))}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${
                      formData.role === type.id 
                        ? 'bg-blue-600/10 border-blue-500 text-blue-400' 
                        : 'bg-white/5 border-white/10 text-slate-500 hover:bg-white/10'
                    }`}
                  >
                    <type.icon className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">{type.label}</span>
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
            className="bg-white/5 p-8 rounded-[32px] border border-white/10 backdrop-blur-xl space-y-6"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Academic Details</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">College Name</label>
                <input 
                  type="text" 
                  name="collegeName"
                  value={formData.collegeName}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Enter your college name"
                  required={formData.role === 'student'}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">College Email ID</label>
                <input 
                  type="email" 
                  name="collegeEmail"
                  value={formData.collegeEmail}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="yourname@college.edu"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Stream / Department</label>
                <input 
                  type="text" 
                  name="stream"
                  value={formData.stream}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. Computer Science, Mechanical"
                  required={formData.role === 'student'}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Current Semester</label>
                <input 
                  type="text" 
                  name="currentSem"
                  value={formData.currentSem}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. 6th Sem"
                  required={formData.role === 'student'}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">10th Marks (%)</label>
                <input 
                  type="text" 
                  name="tenthMarks"
                  value={formData.tenthMarks}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. 92%"
                  required={formData.role === 'student'}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">12th Marks (%)</label>
                <input 
                  type="text" 
                  name="twelfthMarks"
                  value={formData.twelfthMarks}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. 88%"
                  required={formData.role === 'student'}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Current CGPA / %</label>
                <input 
                  type="text" 
                  name="cgpa"
                  value={formData.cgpa}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="e.g. 8.5 CGPA"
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

        {/* Submit Button */}
        <div className="flex flex-col sm:flex-row items-center gap-6 pt-4">
          <button 
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-10 py-4 rounded-2xl bg-blue-600 text-white font-bold text-lg hover:bg-blue-500 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-blue-500/20 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Save Profile
              </>
            )}
          </button>

          {success && (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 text-emerald-400 font-bold"
            >
              <CheckCircle2 className="w-5 h-5" />
              Profile updated successfully!
            </motion.div>
          )}

          {error && (
            <div className="flex items-center gap-2 text-red-400 font-bold">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
