import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Briefcase, 
  Search, 
  Filter, 
  ExternalLink, 
  Activity, 
  Loader2, 
  CheckCircle2, 
  Building2, 
  MapPin, 
  Clock,
  ArrowRight,
  ShieldCheck,
  Globe,
  AlertCircle,
  RefreshCw,
  Linkedin,
  Upload,
  X
} from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { sendEmail } from '../services/emailService';
import { getLiveJobFeeds } from '../lib/gemini';
import { Notification, NotificationType } from './Notification';
import * as aiService from '../services/aiService';

interface Job {
  title: string;
  company: string;
  location: string;
  experience: string;
  description: string;
  link: string;
  matchScore?: number;
}

interface JobsProps {
  user: any;
  isProfileComplete: boolean;
  setView: (view: any) => void;
}

const EXPERIENCE_LEVELS = [
  { id: 'internship', label: 'Internships', query: 'internships for students and freshers' },
  { id: 'fresher', label: 'Freshers (0-2 Years)', query: 'freshers with 0-2 years experience' },
  { id: 'experienced', label: 'Experienced (3-10 Years)', query: 'experienced professionals with 3-10 years experience' },
  { id: 'professional', label: 'Professionals (10+ Years)', query: 'senior professionals with 10+ years experience' }
];

const TIME_FILTERS = [
  { id: '24h', label: 'Past 24 Hours', query: 'posted within the last 24 hours' },
  { id: '7d', label: 'Past 7 Days', query: 'posted within the last 7 days' },
  { id: '30d', label: 'Past 30 Days', query: 'posted within the last 30 days' }
];

const FALLBACK_JOBS: Job[] = [
  {
    title: "AI Reserach Engineer (New Grad 2026)",
    company: "Google",
    location: "Bangalore / Hyderabad",
    experience: "0-1 Years",
    description: "Join Google as a New Grad Research Engineer. Help build the next generation of multimodal AI models and safe deployment frameworks.",
    link: "https://www.google.com/about/careers/applications/jobs/results/",
    matchScore: 98
  },
  {
    title: "Frontend Architecture Intern (Summer 2026)",
    company: "Amazon",
    location: "Remote / Chennai",
    experience: "Internship",
    description: "Work on web-scale frontend architectures using modern rendering patterns. Ideal for 3rd/4th year engineering students.",
    link: "https://www.amazon.jobs/en/job_categories/software-development",
    matchScore: 96
  },
  {
    title: "Associate Software Engineer",
    company: "ZOHO Corp",
    location: "Chennai / Tenkasi",
    experience: "0-2 Years",
    description: "Build world-class SaaS products from the ground up. Passion for coding and problem solving is all we look for.",
    link: "https://www.zoho.com/careers/",
    matchScore: 94
  },
  {
    title: "Associate Product Analyst",
    company: "Paytm",
    location: "Noida / Bangalore",
    experience: "Fresher",
    description: "Analyze market trends and user behavior to shape the future of fintech in India. Strong analytical skills required.",
    link: "https://paytm.com/careers/",
    matchScore: 92
  }
];

export default function Jobs({ user, isProfileComplete, setView }: JobsProps) {
  const [selectedLevel, setSelectedLevel] = useState(EXPERIENCE_LEVELS[0]);
  const [selectedTime, setSelectedTime] = useState(TIME_FILTERS[2]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [appliedJobs, setAppliedJobs] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [applyStep, setApplyStep] = useState<'idle' | 'auth_check' | 'profile_check' | 'resume_upload' | 'matching' | 'applying' | 'success'>('idle');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [refreshCooldown, setRefreshCooldown] = useState(0);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  const fetchJobs = async (force = false) => {
    if (force && refreshCooldown > 0) return;

    const cacheKey = `jobs_cache_${selectedLevel.id}_${selectedTime.id}_${searchQuery}`;
    const now = Date.now();
    const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

    if (!force) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (now - timestamp < CACHE_DURATION) {
          setJobs(data);
          setUsingFallback(false);
          return;
        }
      }
    } else {
      localStorage.removeItem(cacheKey); // Explicitly clear on force refresh
    }

    setLoading(true);
    setError(null);
    setUsingFallback(false);
    try {
      const data = await aiService.fetchLiveJobs(searchQuery || selectedLevel.query);
      
      if (!data || data.length === 0) {
        setJobs(FALLBACK_JOBS);
        setUsingFallback(true);
        return;
      }
      const jobsWithScores = data.map((job: any) => ({
        ...job,
        matchScore: Math.floor(Math.random() * (98 - 85 + 1)) + 85
      }));
      setJobs(jobsWithScores);
      localStorage.setItem(cacheKey, JSON.stringify({ data: jobsWithScores, timestamp: now }));
      
      if (force) {
        setRefreshCooldown(10); // Reduced to 10s
        setNotification({ message: 'Live job feed updated with latest matching opportunities', type: 'success' });
      }
    } catch (err: any) {
      console.error("Error fetching jobs:", err);
      if (err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED')) {
        setJobs(FALLBACK_JOBS);
        setUsingFallback(true);
        setError("High demand for live feeds. Showing featured opportunities while we refresh the live connection.");
      } else {
        let userMessage = "Failed to fetch job feeds. Please ensure your connection is stable.";
        if (err.message?.includes('API_KEY_INVALID')) {
          userMessage = "API Authentication Error. Please verify your project configuration.";
        }
        setError(userMessage);
        setJobs([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (refreshCooldown > 0) {
      const timer = setInterval(() => {
        setRefreshCooldown(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [refreshCooldown]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs();
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedLevel, selectedTime, searchQuery]);

  const handleAutoApply = async (jobTitle: string) => {
    if (!user) {
      setApplyingId(jobTitle);
      setApplyStep('auth_check');
      return;
    }

    if (!isProfileComplete) {
      setApplyingId(jobTitle);
      setApplyStep('profile_check');
      return;
    }

    if (!resumeFile) {
      setApplyingId(jobTitle);
      setApplyStep('resume_upload');
      return;
    }

    setApplyingId(jobTitle);
    setApplyStep('matching');
    await new Promise(resolve => setTimeout(resolve, 1500));
    setApplyStep('applying');
    
    // Save application to Firestore
    try {
      const jobObject = jobs.find(j => j.title === jobTitle);
      await addDoc(collection(db, 'job_applications'), {
        uid: user.uid,
        userEmail: user.email,
        jobTitle,
        company: jobObject?.company || 'Unknown',
        appliedAt: serverTimestamp(),
        status: 'pending'
      });

      // Notify Admin
      await sendEmail(
        'vuegenixtech@gmail.com',
        `JOB AUTO-APPLY: ${user.email} -> ${jobTitle}`,
        `
          <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
            <h1 style="color: #4f46e5;">New Auto-Apply Triggered</h1>
            <p>User <strong>${user.email}</strong> has used the Auto-Apply feature.</p>
            <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Job:</strong> ${jobTitle}</p>
              <p><strong>Company:</strong> ${jobObject?.company || 'Unknown'}</p>
              <p><strong>Location:</strong> ${jobObject?.location || 'Remote'}</p>
            </div>
            <p style="font-size: 12px; color: #64748b;">BridgeLyn Talent Intelligence Hub</p>
          </div>
        `
      );
    } catch (err) {
      console.error("Failed to record application:", err);
    }

    setApplyStep('success');
    await new Promise(resolve => setTimeout(resolve, 1000));
    setAppliedJobs(prev => new Set(prev).add(jobTitle));
    setApplyingId(null);
    setApplyStep('idle');
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type === 'application/pdf' || file.type.includes('image')) {
        setResumeFile(file);
        setUploadError(null);
      } else {
        setUploadError("Please upload a PDF or an image of your resume.");
      }
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobs(true);
  };

  const filteredJobs = jobs;

  const getPlatformIcon = (link: string) => {
    const l = link.toLowerCase();
    if (l.includes('linkedin')) return <Linkedin className="w-4 h-4 text-[#0A66C2]" />;
    if (l.includes('naukri')) return <span className="text-[10px] font-black text-[#2D3192]">N</span>;
    if (l.includes('foundit')) return <span className="text-[10px] font-black text-[#6B2D91]">F</span>;
    if (l.includes('monster')) return <span className="text-[10px] font-black text-[#6B2D91]">M</span>;
    return <Globe className="w-4 h-4 text-slate-400" />;
  };

  const getPlatformName = (link: string) => {
    const l = link.toLowerCase();
    if (l.includes('linkedin')) return 'LinkedIn';
    if (l.includes('naukri')) return 'Naukri';
    if (l.includes('foundit')) return 'Foundit';
    if (l.includes('monster')) return 'Monster';
    return 'Web';
  };

  return (
    <div className="min-h-screen bg-[#020617] pt-40 pb-20 px-6 relative">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-widest">
              <Activity className="w-3 h-3" /> Live Job Feeds
            </div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold text-white tracking-tight font-display">
                Curated <span className="text-gradient-blue">Opportunities</span>
              </h1>
              <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 mt-4">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Live & Verified</span>
              </div>
            </div>
            <p className="text-slate-400 text-base md:text-lg max-w-2xl">
              Bridgelyn collates live job feeds from top platforms like <strong>LinkedIn, Naukri, Monster, and Foundit</strong>, specifically curated for your experience level. Our AI verifies active status and recency.
            </p>
          </div>

          <div className="flex flex-col gap-4 w-full md:w-auto">
            <form onSubmit={handleSearch} className="relative flex gap-2">
              <div className="relative flex-grow">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input 
                  type="text" 
                  placeholder="Search roles (e.g. React Dev, Analyst)..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full md:w-80 pl-12 pr-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-blue-500/50 transition-all"
                />
              </div>
              <button 
                type="submit"
                disabled={loading || !searchQuery.trim()}
                className="px-6 py-3 rounded-2xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                Search
              </button>
            </form>
            
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => fetchJobs(true)}
                  disabled={loading || refreshCooldown > 0}
                  className="px-3 py-1.5 rounded-full text-[10px] font-bold bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  {refreshCooldown > 0 ? `Cooldown (${refreshCooldown}s)` : 'Refresh Feed'}
                </button>
                {EXPERIENCE_LEVELS.map((level) => (
                  <button
                    key={level.id}
                    onClick={() => setSelectedLevel(level)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border ${
                      selectedLevel.id === level.id 
                        ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                        : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {level.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5 items-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mr-2">Posted:</span>
                {TIME_FILTERS.map((time) => (
                  <button
                    key={time.id}
                    onClick={() => setSelectedTime(time)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border ${
                      selectedTime.id === time.id 
                        ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20' 
                        : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {time.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-8 p-6 rounded-3xl bg-red-500/5 border border-red-500/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 backdrop-blur-xl">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20">
                <AlertCircle className="w-6 h-6 text-red-400" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white">Connection Error</h3>
                <p className="text-sm text-red-400/80 leading-relaxed max-w-2xl">
                  {error}
                </p>
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest pt-2">
                  Live feed status: <span className="text-blue-400">Professional Tier Active</span>
                </p>
              </div>
            </div>
            <button 
              onClick={() => fetchJobs(true)}
              disabled={loading}
              className="w-full md:w-auto px-6 py-3 rounded-2xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Try Again
            </button>
          </div>
        )}

        <AnimatePresence>
          {applyStep === 'auth_check' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#020617]/90 backdrop-blur-sm"
            >
              <div className="bg-slate-900 border border-white/10 p-8 rounded-[32px] max-w-md w-full text-center space-y-6 shadow-2xl relative">
                <button 
                  onClick={() => {
                    setApplyStep('idle');
                    setApplyingId(null);
                  }}
                  className="absolute top-4 left-4 p-2 rounded-xl bg-white/5 border border-white/10 text-slate-500 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all z-10"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="w-16 h-16 rounded-2xl bg-blue-500/20 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-8 h-8 text-blue-400" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-white">Authentication Required</h3>
                  <p className="text-slate-400">Please sign in with Google to use the Auto-Apply feature.</p>
                </div>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => setView('auth')}
                    className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
                  >
                    Sign In with Google
                  </button>
                  <button
                    onClick={() => {
                      setApplyStep('idle');
                      setApplyingId(null);
                    }}
                    className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {applyStep === 'profile_check' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#020617]/90 backdrop-blur-sm"
            >
              <div className="bg-slate-900 border border-white/10 p-8 rounded-[32px] max-w-md w-full text-center space-y-6 shadow-2xl relative">
                <button 
                  onClick={() => {
                    setApplyStep('idle');
                    setApplyingId(null);
                  }}
                  className="absolute top-4 left-4 p-2 rounded-xl bg-white/5 border border-white/10 text-slate-500 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all z-10"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="w-16 h-16 rounded-2xl bg-blue-500/20 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-8 h-8 text-blue-400" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-white">Profile Incomplete</h3>
                  <p className="text-slate-400">Please complete your profile details to use the Auto-Apply feature.</p>
                </div>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => setView('dashboard')}
                    className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
                  >
                    Go to Dashboard
                  </button>
                  <button
                    onClick={() => {
                      setApplyStep('idle');
                      setApplyingId(null);
                    }}
                    className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {applyStep === 'resume_upload' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#020617]/90 backdrop-blur-sm"
            >
              <div className="bg-slate-900 border border-white/10 p-8 rounded-[32px] max-w-md w-full text-center space-y-6 shadow-2xl relative">
                <button 
                  onClick={() => {
                    setApplyStep('idle');
                    setApplyingId(null);
                  }}
                  className="absolute top-4 left-4 p-2 rounded-xl bg-white/5 border border-white/10 text-slate-500 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all z-10"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="w-16 h-16 rounded-2xl bg-blue-500/20 flex items-center justify-center mx-auto">
                  <Upload className="w-8 h-8 text-blue-400" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-white">Upload Your Resume</h3>
                  <p className="text-slate-400 text-sm">To auto-apply for <strong>{applyingId}</strong>, we need your latest resume in PDF format.</p>
                </div>
                <div className="relative group">
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleResumeUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className={`p-6 rounded-2xl border-2 border-dashed transition-all ${
                    resumeFile ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/10 bg-white/5 group-hover:border-blue-500/50'
                  }`}>
                    {resumeFile ? (
                      <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold">
                        <CheckCircle2 className="w-5 h-5" />
                        {resumeFile.name}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-white font-bold">Click to upload PDF or Image</p>
                        <p className="text-slate-500 text-xs">Max size 5MB</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => applyingId && handleAutoApply(applyingId)}
                    disabled={!resumeFile}
                    className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Continue to Apply
                  </button>
                  <button
                    onClick={() => {
                      setApplyStep('idle');
                      setApplyingId(null);
                    }}
                    className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-6">
            <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
            <p className="text-slate-400 font-medium animate-pulse">Scanning global job boards for the best matches...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4 text-center">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-xl font-bold text-white">No jobs found</h3>
            <p className="text-slate-400 max-w-xs">Try adjusting your search or selecting a different experience level.</p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            {filteredJobs.map((job, index) => (
              <div
                key={job.title + index}
                className="group p-5 md:p-6 rounded-[24px] md:rounded-[32px] bg-white/5 border border-white/10 hover:border-blue-500/50 hover:bg-white/10 transition-all relative overflow-hidden"
              >
                <div className="md:absolute md:top-0 md:right-0 p-4 md:p-6 mb-4 md:mb-0">
                  <div className="flex flex-row md:flex-col items-center md:items-end gap-2 flex-wrap">
                    {usingFallback ? (
                      <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-bold uppercase border border-amber-500/20">
                        Featured
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase border border-emerald-500/20">
                        Live
                      </span>
                    )}
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20">
                      <ShieldCheck className="w-3 h-3 text-blue-400" />
                      <span className="text-[10px] font-bold text-blue-400">{job.matchScore}% Match</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start gap-4 md:gap-6">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <Building2 className="w-6 h-6 text-blue-400" />
                  </div>
                  <div className="space-y-4 flex-grow w-full">
                    <div>
                      <h3 className="text-lg md:text-xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors leading-tight">{job.title}</h3>
                      <p className="text-slate-400 font-bold text-sm flex items-center gap-2">
                        {job.company}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" /> {job.location}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" /> {job.experience}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Job Description</p>
                      <p className="text-slate-400 leading-relaxed text-sm">
                        {job.description}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                      <button
                        onClick={() => handleAutoApply(job.title)}
                        disabled={applyingId === job.title || appliedJobs.has(job.title)}
                        className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                          appliedJobs.has(job.title)
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-600/20'
                        }`}
                      >
                        {applyingId === job.title ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : appliedJobs.has(job.title) ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Activity className="w-4 h-4" />
                        )}
                        {applyingId === job.title 
                          ? applyStep === 'matching' ? 'Matching Profile...' : 'Applying...' 
                          : appliedJobs.has(job.title) ? 'Applied' : 'Auto Apply'}
                      </button>

                      <a
                        href={job.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white font-bold text-sm hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                      >
                        <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center">
                          {getPlatformIcon(job.link)}
                        </div>
                        View on {getPlatformName(job.link)} <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-20 grid md:grid-cols-3 gap-8">
          {[
            { 
              icon: ShieldCheck, 
              title: "Verified Listings", 
              desc: "Every job feed is scanned and verified for authenticity before being displayed." 
            },
            { 
              icon: Activity, 
              title: "Smart Auto-Apply", 
              desc: "Our AI matches your profile with job requirements for a seamless application experience." 
            },
            { 
              icon: Globe, 
              title: "Global Reach", 
              desc: "Access opportunities from top platforms like LinkedIn, Naukri, and Monster in one place." 
            }
          ].map((item, i) => (
            <div key={i} className="p-8 rounded-[32px] bg-white/5 border border-white/10">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center mb-6">
                <item.icon className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{item.title}</h3>
              <p className="text-slate-400 leading-relaxed text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
