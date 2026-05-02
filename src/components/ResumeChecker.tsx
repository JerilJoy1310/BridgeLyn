import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Activity, 
  Loader2, 
  ArrowRight, 
  ShieldCheck, 
  Cpu,
  Info,
  ChevronRight,
  Download,
  Briefcase
} from 'lucide-react';
import { checkResume } from '../lib/gemini';

interface Correction {
  category: string;
  issue: string;
  suggestion: string;
  impact: 'High' | 'Medium' | 'Low';
}

interface ResumeResult {
  score: number;
  corrections: Correction[];
  summary: string;
}

interface ResumeCheckerProps {
  user: any;
  isProfileComplete: boolean;
  onShowAuth: () => void;
  onShowProfile: () => void;
}

export default function ResumeChecker({ user, isProfileComplete, onShowAuth, onShowProfile }: ResumeCheckerProps) {
  const [file, setFile] = useState<File | null>(null);
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResumeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'application/pdf' || selectedFile.type.includes('image')) {
        setFile(selectedFile);
        setError(null);
      } else {
        setError("Please upload a PDF or an image of your resume.");
      }
    }
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === 'application/pdf' || droppedFile.type.includes('image')) {
        setFile(droppedFile);
        setError(null);
      } else {
        setError("Please upload a PDF or an image of your resume.");
      }
    }
  }, []);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = error => reject(error);
    });
  };

  const handleCheck = async () => {
    if (!user) {
      onShowAuth();
      return;
    }
    if (!isProfileComplete) {
      onShowProfile();
      return;
    }
    if (!file) return;
    if (!jobTitle.trim()) {
      setError("Please enter the Job Title you are applying for.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const base64Data = await fileToBase64(file);
      const response = await fetch('/api/analyze-resume', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Data,
          mimeType: file.type,
          jobTitle,
          companyName,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `API error: ${response.status}`);
      }

      const data = await response.json();
      if (data) {
        setResult(data);
      } else {
        throw new Error("Failed to analyze resume.");
      }
    } catch (err: any) {
      const errorMessage = err?.message || "Something went wrong during analysis. Please try again.";
      if (errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED")) {
        setError("High demand on the professional tier. Please try again in a moment.");
      } else if (errorMessage.includes("API_KEY_INVALID")) {
        setError("API Authentication Error. Please verify your project configuration.");
      } else {
        setError(errorMessage);
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-blue-400';
    return 'text-red-400';
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'High': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'Medium': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Low': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] pt-40 pb-20 px-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-widest">
            <ShieldCheck className="w-3 h-3" /> AI-Powered ATS Checker
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight font-display">
            Optimize Your <span className="text-gradient-blue">Resume</span>
          </h1>
          <p className="text-slate-400 text-base max-w-2xl mx-auto">
            Get an instant ATS score and professional corrections to land your dream role.
          </p>
        </div>

        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Job Details Inputs */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Job Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Software Engineer"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="w-full px-5 py-3 rounded-2xl bg-white/5 border border-white/10 text-white placeholder:text-slate-600 focus:border-blue-500/50 focus:bg-white/10 transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Company Name (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Google"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-5 py-3 rounded-2xl bg-white/5 border border-white/10 text-white placeholder:text-slate-600 focus:border-blue-500/50 focus:bg-white/10 transition-all outline-none"
                  />
                </div>
              </div>

              {/* Upload Area */}
              <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`relative group p-12 rounded-[40px] border-2 border-dashed transition-all duration-500 text-center ${
                  isDragging 
                    ? 'border-blue-500 bg-blue-500/5' 
                    : 'border-white/10 bg-white/5 hover:border-blue-500/50 hover:bg-white/10'
                }`}
              >
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,image/*"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="space-y-6">
                  <div className="w-20 h-20 rounded-3xl bg-blue-500/20 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform duration-500">
                    {file ? (
                      <FileText className="w-10 h-10 text-blue-400" />
                    ) : (
                      <Upload className="w-10 h-10 text-blue-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">
                      {file ? file.name : 'Upload your Resume'}
                    </h3>
                    <p className="text-slate-400 text-sm">
                      Drag and drop your PDF or image here, or click to browse
                    </p>
                  </div>
                </div>
              </div>

              {file && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-center"
                >
                  <button
                    onClick={handleCheck}
                    disabled={loading}
                    className="px-8 py-4 rounded-2xl bg-blue-600 text-white font-bold text-base hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 flex items-center gap-3"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Cpu className="w-5 h-5" />
                        Check ATS Score
                      </>
                    )}
                  </button>
                </motion.div>
              )}

              {error && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="p-6 rounded-3xl bg-red-500/10 border border-red-500/20 text-red-400 space-y-4"
                >
                  <div className="flex items-center gap-3 font-medium">
                    <AlertCircle className="w-5 h-5" />
                    {error}
                  </div>
                  <button 
                    onClick={handleCheck}
                    className="text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-xl bg-red-500/20 border border-red-500/30 hover:bg-red-500/30 transition-all"
                  >
                    Try Again
                  </button>
                </motion.div>
              )}

              {/* Features Grid */}
              <div className="grid md:grid-cols-3 gap-6">
                {[
                  { icon: Activity, title: "Instant Feedback", desc: "Get your score in seconds using advanced AI analysis." },
                  { icon: CheckCircle2, title: "Actionable Steps", desc: "Clear corrections to improve your resume's impact." },
                  { icon: Info, title: "ATS Friendly", desc: "Optimized for modern Applicant Tracking Systems." }
                ].map((item, i) => (
                  <div key={i} className="p-6 rounded-3xl bg-white/5 border border-white/10">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center mb-4">
                      <item.icon className="w-5 h-5 text-blue-400" />
                    </div>
                    <h4 className="text-white font-bold mb-2">{item.title}</h4>
                    <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              {/* Target Info */}
              <div className="p-6 rounded-[32px] bg-blue-500/5 border border-blue-500/10 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center">
                    <Briefcase className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">{jobTitle}</h3>
                    <p className="text-slate-400 text-sm">{companyName || 'Target Role Analysis'}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setResult(null);
                    setFile(null);
                    setJobTitle('');
                    setCompanyName('');
                  }}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold hover:bg-white/10 transition-all"
                >
                  Check Another
                </button>
              </div>

              {/* Score Card */}
              <div className="p-8 md:p-12 rounded-[40px] bg-white/5 border border-white/10 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Cpu className="w-32 h-32 text-blue-400" />
                </div>
                
                <div className="flex flex-col md:flex-row items-center gap-12 relative z-10">
                  <div className="relative w-48 h-48 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90">
                      <circle
                        cx="96"
                        cy="96"
                        r="88"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="12"
                        className="text-white/5"
                      />
                      <motion.circle
                        cx="96"
                        cy="96"
                        r="88"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="12"
                        strokeDasharray={553}
                        initial={{ strokeDashoffset: 553 }}
                        animate={{ strokeDashoffset: 553 - (553 * result.score) / 100 }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        className={getScoreColor(result.score)}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className={`text-6xl font-black font-display ${getScoreColor(result.score)}`}>
                        {result.score}
                      </span>
                      <span className="text-slate-500 font-bold text-xs uppercase tracking-widest">ATS Score</span>
                    </div>
                  </div>

                  <div className="flex-grow space-y-6 text-center md:text-left">
                    <div>
                      <h2 className="text-3xl font-bold text-white mb-4">Analysis Summary</h2>
                      <p className="text-slate-400 leading-relaxed text-lg">
                        {result.summary}
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center md:justify-start gap-4">
                      <button
                        onClick={() => {
                          setResult(null);
                          setFile(null);
                        }}
                        className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all flex items-center gap-2"
                      >
                        Check Another
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Corrections List */}
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                  <AlertCircle className="w-6 h-6 text-blue-400" />
                  Recommended Improvements
                </h3>
                <div className="grid gap-4">
                  {result.corrections.map((item, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${getImpactColor(item.impact)}`}>
                              {item.impact} Impact
                            </span>
                            <span className="text-slate-500 text-xs font-bold uppercase tracking-widest">
                              {item.category}
                            </span>
                          </div>
                          <div>
                            <h4 className="text-white font-bold text-lg mb-1">{item.issue}</h4>
                            <p className="text-slate-400 text-sm leading-relaxed">
                              {item.suggestion}
                            </p>
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                            <ArrowRight className="w-5 h-5 text-blue-400" />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
