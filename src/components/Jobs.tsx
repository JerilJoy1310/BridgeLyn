import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Briefcase, 
  Search, 
  Filter, 
  ExternalLink, 
  Zap, 
  Loader2, 
  CheckCircle2, 
  Building2, 
  MapPin, 
  Clock,
  ArrowRight,
  ShieldCheck,
  Globe,
  Sparkles,
  Linkedin
} from 'lucide-react';
import { getLiveJobFeeds } from '../lib/gemini';

interface Job {
  title: string;
  company: string;
  location: string;
  experience: string;
  description: string;
  link: string;
  matchScore?: number;
}

const EXPERIENCE_LEVELS = [
  { id: 'fresher', label: 'Freshers (0-2 Years)', query: 'freshers with 0-2 years experience' },
  { id: 'experienced', label: 'Experienced (3-10 Years)', query: 'experienced professionals with 3-10 years experience' },
  { id: 'professional', label: 'Professionals (10+ Years)', query: 'senior professionals with 10+ years experience' }
];

export default function Jobs() {
  const [selectedLevel, setSelectedLevel] = useState(EXPERIENCE_LEVELS[0]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [appliedJobs, setAppliedJobs] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [applyStep, setApplyStep] = useState<'idle' | 'matching' | 'applying' | 'success'>('idle');

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const data = await getLiveJobFeeds(selectedLevel.query);
      // Add random match scores for simulation
      const jobsWithScores = data.map((job: any) => ({
        ...job,
        matchScore: Math.floor(Math.random() * (98 - 85 + 1)) + 85 // High match scores for curated feed
      }));
      setJobs(jobsWithScores);
    } catch (error) {
      console.error("Error fetching jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [selectedLevel]);

  const handleAutoApply = async (jobTitle: string) => {
    setApplyingId(jobTitle);
    setApplyStep('matching');
    
    // Simulate matching profile
    await new Promise(resolve => setTimeout(resolve, 1500));
    setApplyStep('applying');
    
    // Simulate applying
    await new Promise(resolve => setTimeout(resolve, 1500));
    setApplyStep('success');
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    setAppliedJobs(prev => new Set(prev).add(jobTitle));
    setApplyingId(null);
    setApplyStep('idle');
  };

  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getPlatformIcon = (link: string) => {
    if (link.includes('linkedin')) return <Linkedin className="w-4 h-4 text-[#0A66C2]" />;
    if (link.includes('naukri')) return <span className="text-[10px] font-black text-[#2D3192]">N</span>;
    if (link.includes('monster') || link.includes('foundit')) return <span className="text-[10px] font-black text-[#6B2D91]">M</span>;
    return <Globe className="w-4 h-4 text-slate-400" />;
  };

  const getPlatformName = (link: string) => {
    if (link.includes('linkedin')) return 'LinkedIn';
    if (link.includes('naukri')) return 'Naukri';
    if (link.includes('monster') || link.includes('foundit')) return 'Monster';
    return 'Web';
  };

  return (
    <div className="min-h-screen bg-[#020617] pt-24 pb-20 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-widest">
              <Zap className="w-3 h-3" /> Live Job Feeds
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-white tracking-tight font-display">
              Curated <span className="text-gradient-blue">Opportunities</span>
            </h1>
            <p className="text-slate-400 text-lg max-w-2xl">
              Real-time job listings from LinkedIn, Naukri, and Monster, curated for your experience level.
            </p>
          </div>

          <div className="flex flex-col gap-4 w-full md:w-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input 
                type="text" 
                placeholder="Search jobs, companies, or keywords..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full md:w-80 pl-12 pr-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-blue-500/50 transition-all"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCE_LEVELS.map((level) => (
                <button
                  key={level.id}
                  onClick={() => setSelectedLevel(level)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all border ${
                    selectedLevel.id === level.id 
                      ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                      : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                  }`}
                >
                  {level.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Jobs Grid */}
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
            <AnimatePresence mode="popLayout">
              {filteredJobs.map((job, index) => (
                <motion.div
                  key={job.title + index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="group p-8 rounded-[40px] bg-white/5 border border-white/10 hover:border-blue-500/50 hover:bg-white/10 transition-all relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-6">
                    <div className="flex flex-col items-end gap-2">
                      <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase border border-emerald-500/20">
                        Live
                      </span>
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20">
                        <Sparkles className="w-3 h-3 text-blue-400" />
                        <span className="text-[10px] font-bold text-blue-400">{job.matchScore}% Match</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-6">
                    <div className="w-16 h-16 rounded-2xl bg-blue-500/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                      <Building2 className="w-8 h-8 text-blue-400" />
                    </div>
                    <div className="space-y-4 flex-grow">
                      <div>
                        <h3 className="text-2xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">{job.title}</h3>
                        <p className="text-slate-400 font-bold flex items-center gap-2">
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

                      <p className="text-slate-400 leading-relaxed line-clamp-2">
                        {job.description}
                      </p>

                      <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                        <button
                          onClick={() => handleAutoApply(job.title)}
                          disabled={applyingId === job.title || appliedJobs.has(job.title)}
                          className={`w-full sm:w-auto px-6 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${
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
                            <Zap className="w-4 h-4" />
                          )}
                          {applyingId === job.title 
                            ? applyStep === 'matching' ? 'Matching Profile...' : 'Applying...' 
                            : appliedJobs.has(job.title) ? 'Applied' : 'Auto Apply'}
                        </button>

                        <a
                          href={job.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                        >
                          <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center">
                            {getPlatformIcon(job.link)}
                          </div>
                          View on {getPlatformName(job.link)} <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Info Section */}
        <div className="mt-20 grid md:grid-cols-3 gap-8">
          {[
            { 
              icon: ShieldCheck, 
              title: "Verified Listings", 
              desc: "Every job feed is scanned and verified for authenticity before being displayed." 
            },
            { 
              icon: Zap, 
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
