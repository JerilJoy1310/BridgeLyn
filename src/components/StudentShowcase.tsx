import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { 
  Plus, 
  Trash2, 
  ExternalLink, 
  Save, 
  Edit3, 
  X, 
  Github, 
  Globe, 
  Code2, 
  Briefcase,
  User as UserIcon,
  Cpu,
  ShieldCheck,
  Target,
  Activity as ActivityIcon,
  Loader2,
  ArrowLeft,
  MessageSquareQuote,
  BrainCircuit,
  Image as ImageIcon,
  Users as CommunityIcon,
  CheckCircle2,
  CreditCard,
  AlertCircle
} from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType, storage } from '../firebase';
import { doc, getDoc, setDoc, serverTimestamp, collection, addDoc, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getProjectFeedback } from '../lib/gemini';
import EmbedPlayer from './EmbedPlayer';
import { Notification, NotificationType } from './Notification';

interface Metric {
  label: string;
  value: string;
}

interface Project {
  title: string;
  description: string;
  link: string;
  image: string;
  aiAnalysis?: string;
  codeSnippet?: string;
  demoUrl?: string;
  metrics?: Metric[];
}

interface ShowcaseData {
  userId: string;
  bio: string;
  skills: string[];
  projects: Project[];
  updatedAt: any;
}

interface StudentShowcaseProps {
  userId: string;
  onBack: () => void;
  userRole?: string | null;
}

export default function StudentShowcase({ userId, onBack, userRole }: StudentShowcaseProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showcase, setShowcase] = useState<ShowcaseData | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'showcase' | 'community'>('showcase');
  
  const isOwner = auth.currentUser?.uid === userId;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch User Info
        const userSnap = await getDoc(doc(db, 'users', userId));
        if (userSnap.exists()) {
          setUserData(userSnap.data());
        }

        // Fetch Showcase Info
        const showcaseSnap = await getDoc(doc(db, 'showcases', userId));
        if (showcaseSnap.exists()) {
          setShowcase(showcaseSnap.data() as ShowcaseData);
        } else if (isOwner) {
          // Initialize empty showcase for owner
          const initialShowcase: ShowcaseData = {
            userId,
            bio: '',
            skills: [],
            projects: [],
            updatedAt: null
          };
          setShowcase(initialShowcase);
        }

        // Tracking Profile View (Who viewed your profile)
        if (auth.currentUser && auth.currentUser.uid !== userId) {
          const viewerSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
          const viewerData = viewerSnap.exists() ? viewerSnap.data() : null;
          
          await addDoc(collection(db, 'profile_views'), {
            viewedUid: userId,
            viewerUid: auth.currentUser.uid,
            viewerName: viewerData?.firstName ? `${viewerData.firstName} ${viewerData.lastName || ''}`.trim() : (auth.currentUser.displayName || 'Authorized Member'),
            viewerRole: viewerData?.role || 'student',
            viewerEmail: auth.currentUser.email || 'anonymous@bridgelyn.com',
            timestamp: serverTimestamp()
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `showcases/${userId}`);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userId, isOwner]);

  const handleSave = async (updatedData: ShowcaseData) => {
    setSaving(true);
    try {
      const { awardXP, XP_VALUES } = await import('../services/gamification');
      await awardXP(userId, XP_VALUES.ADD_PROJECT, `Showcase: ${updatedData.projects.length} Projects`);
      
      await setDoc(doc(db, 'showcases', userId), {
        ...updatedData,
        updatedAt: serverTimestamp()
      });
      setShowcase(updatedData);
      setIsEditing(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `showcases/${userId}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-blue-500 mb-4" />
        <p className="text-slate-400 font-bold">Loading Showcase...</p>
      </div>
    );
  }

  if (!showcase && !isOwner) {
    return (
      <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center mb-6">
          <UserIcon className="w-10 h-10 text-slate-700" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Showcase Not Found</h2>
        <p className="text-slate-500 mb-8">This student hasn't set up their showcase yet.</p>
        <button onClick={onBack} className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all">
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans pb-20">
      {/* Header */}
      <header className="sticky top-9 z-40 bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 px-4 md:px-8 py-4 md:py-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3 md:gap-6">
            <button onClick={onBack} className="p-2 md:p-3 hover:bg-white/5 rounded-xl md:rounded-2xl transition-all border border-white/5 group">
              <ArrowLeft className="w-5 h-5 md:w-6 md:h-6 text-slate-400 group-hover:text-white transition-colors" />
            </button>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white font-display">Student Showcase</h1>
          </div>
          {isOwner && !isEditing && (
            <button 
              onClick={() => setIsEditing(true)}
              className="px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl bg-blue-600 text-white font-bold text-sm md:text-base hover:bg-blue-500 transition-all flex items-center gap-2 shadow-lg shadow-blue-500/20"
            >
              <Edit3 className="w-4 h-4 md:w-5 md:h-5" /> <span className="hidden sm:inline">Edit Showcase</span><span className="sm:hidden">Edit</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8">
        {/* Tab Navigation */}
        <div className="flex items-center gap-4 mb-8 bg-white/5 p-1.5 rounded-2xl border border-white/5 w-fit">
          <button 
            onClick={() => setActiveTab('showcase')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'showcase' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-400 hover:text-white'}`}
          >
            <Briefcase className="w-4 h-4" /> Showcase
          </button>
          <button 
            onClick={() => setActiveTab('community')}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${activeTab === 'community' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white'}`}
          >
            <CommunityIcon className="w-4 h-4" /> Community
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'community' ? (
            <CommunityTab />
          ) : isEditing ? (
            <ShowcaseEditor 
              initialData={showcase!} 
              onSave={handleSave} 
              onCancel={() => setIsEditing(false)}
              saving={saving}
            />
          ) : (
            <ShowcaseDisplay 
              data={showcase!} 
              userData={userData} 
              isOwner={isOwner}
              userRole={userRole}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function CommunityTab() {
  const benefits = [
    {
      title: "Exclusive Mentorship",
      description: "Get direct access to industry experts and Bridgelyn mentors for career guidance.",
      icon: <BrainCircuit className="w-6 h-6 text-blue-400" />
    },
    {
      title: "Priority Hiring",
      description: "Be the first to see job openings from our partner companies and startups.",
      icon: <Briefcase className="w-6 h-6 text-emerald-400" />
    },
    {
      title: "Project Collaboration",
      description: "Find teammates for your next big build and collaborate on real-world problems.",
      icon: <CommunityIcon className="w-6 h-6 text-indigo-400" />
    },
    {
      title: "Skill Workshops",
      description: "Free access to advanced workshops on AI, Web3, and Full-Stack development.",
      icon: <ActivityIcon className="w-6 h-6 text-blue-400" />
    }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-12"
    >
      {/* Hero Section */}
      <section className="relative p-8 md:p-16 rounded-[48px] bg-gradient-to-br from-indigo-600/20 to-blue-600/20 border border-white/10 overflow-hidden text-center">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-widest mb-4">
            <Target className="w-4 h-4" /> Join the Elite
          </div>
          <h2 className="text-4xl md:text-6xl font-bold text-white font-display tracking-tight">
            Bridgelyn <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Elite Community</span>
          </h2>
          <p className="text-lg md:text-xl text-slate-400 leading-relaxed">
            Connect with the top 1% of student innovators, builders, and creators. 
            Bridge the gap between learning and industry with a community that pushes you further.
          </p>
          
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button className="w-full sm:w-auto px-10 py-4 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2">
              Join Community Now
            </button>
            <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> 500+ Active Members
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {benefits.map((benefit, i) => (
          <div key={i} className="p-8 rounded-[32px] bg-white/5 border border-white/5 hover:border-white/10 transition-all group">
            <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              {benefit.icon}
            </div>
            <h3 className="text-xl font-bold text-white mb-3">{benefit.title}</h3>
            <p className="text-slate-400 leading-relaxed">{benefit.description}</p>
          </div>
        ))}
      </section>

      {/* Membership Card */}
      <section className="max-w-2xl mx-auto">
        <div className="p-8 md:p-12 rounded-[40px] bg-slate-900 border-2 border-indigo-500/30 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 p-6">
            <div className="px-4 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase">Best Value</div>
          </div>
          
          <div className="space-y-8">
            <div>
              <h3 className="text-2xl font-bold text-white mb-2">Elite Membership</h3>
              <p className="text-slate-400 text-sm">Full access to all community features and perks.</p>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold text-white">₹499</span>
              <span className="text-slate-500 font-medium">/ lifetime</span>
            </div>

            <ul className="space-y-4">
              {[
                "Lifetime access to Community Discord",
                "Verified 'Elite' badge on profile",
                "Monthly 1-on-1 with Mentor",
                "Exclusive Job Board access",
                "Early access to new AI tools"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-slate-300 text-sm">
                  <CheckCircle2 className="w-5 h-5 text-indigo-500" /> {item}
                </li>
              ))}
            </ul>

            <button className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold hover:from-blue-500 hover:to-indigo-500 transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2">
              <CreditCard className="w-5 h-5" /> Pay & Join Elite
            </button>
            
            <p className="text-center text-[10px] text-slate-600 uppercase tracking-widest font-bold">Secure Payment via Razorpay</p>
          </div>
        </div>
      </section>
    </motion.div>
  );
}

function ShowcaseDisplay({ data, userData, isOwner, userRole }: { data: ShowcaseData, userData: any, isOwner: boolean, userRole?: string | null }) {
  const handleRequestFeedback = async (project: Project) => {
    const idx = data.projects.indexOf(project);
    if (idx === -1) return;
    
    // If persistent analysis exists, just toggle
    if (project.aiAnalysis) {
      setExpandedAnalysis(expandedAnalysis === idx ? null : idx);
      return;
    }

    // If session feedback exists, just toggle
    if (feedbackMap[idx]) {
      setExpandedAnalysis(expandedAnalysis === idx ? null : idx);
      return;
    }

    setIsAnalyzing(idx);
    try {
      const aiFeedback = await getProjectFeedback(project);
      
      // Persist to Firestore if owner/mentor/admin
      if (isOwner || userRole === 'mentor' || userRole === 'admin') {
        const updatedProjects = [...data.projects];
        updatedProjects[idx] = { ...updatedProjects[idx], aiAnalysis: aiFeedback };
        
        await setDoc(doc(db, 'showcases', data.userId), {
          ...data,
          projects: updatedProjects,
          updatedAt: serverTimestamp()
        });
      }

      setFeedbackMap(prev => ({ ...prev, [idx]: aiFeedback }));
      setExpandedAnalysis(idx);
    } catch (err) {
      console.error("Feedback error:", err);
      handleFirestoreError(err, OperationType.WRITE, `showcases/${data.userId}`);
      setFeedbackMap(prev => ({ ...prev, [idx]: "FAILED_TO_ANALYZE" }));
      setExpandedAnalysis(idx);
    } finally {
      setIsAnalyzing(null);
    }
  };

  const handleShare = async (project: Project) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?showcase=${data.userId}#project-${data.projects.indexOf(project)}`;
    const shareText = `Check out this project: ${project.title} by ${userData?.displayName} on Bridgelyn!`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: project.title,
          text: shareText,
          url: shareUrl,
        });
      } catch (err) {
        console.error("Share failed:", err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShareSuccess(data.projects.indexOf(project));
        setTimeout(() => setShareSuccess(null), 2000);
      } catch (err) {
        console.error("Clipboard failed:", err);
      }
    }
  };

  const [expandedAnalysis, setExpandedAnalysis] = useState<number | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<number, string>>({});
  const [isAnalyzing, setIsAnalyzing] = useState<number | null>(null);
  const [shareSuccess, setShareSuccess] = useState<number | null>(null);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-16"
    >
      {/* Hero Section */}
      <section className="relative p-6 md:p-12 rounded-[24px] md:rounded-[48px] bg-white/5 border border-white/5 overflow-hidden">
        <div className="absolute top-0 right-0 w-64 md:w-96 h-64 md:h-96 bg-blue-600/10 rounded-full blur-[80px] md:blur-[100px] -z-10" />
        <div className="flex flex-col md:flex-row gap-6 md:gap-12 items-center">
          <div className="relative">
            <div className="w-28 h-28 md:w-40 md:h-40 rounded-[24px] md:rounded-[40px] overflow-hidden border-4 border-white/10 shadow-2xl">
              <img 
                src={userData?.photoURL || `https://ui-avatars.com/api/?name=${userData?.displayName}&background=random`} 
                alt={userData?.displayName}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="absolute -bottom-1 -right-1 md:-bottom-2 md:-right-2 w-8 h-8 md:w-12 md:h-12 rounded-lg md:rounded-2xl bg-blue-600 flex items-center justify-center border-2 md:border-4 border-[#020617] shadow-xl">
              <Cpu className="w-4 h-4 md:w-6 md:h-6 text-white" />
            </div>
          </div>
          <div className="flex-1 text-center md:text-left">
            <h2 className="text-2xl md:text-5xl font-bold text-white mb-2 md:mb-4 font-display tracking-tight">{userData?.displayName}</h2>
            <p className="text-sm md:text-xl text-slate-400 mb-4 md:mb-6 font-medium max-w-2xl leading-relaxed">{data.bio || "No bio provided yet."}</p>
            <div className="flex flex-wrap justify-center md:justify-start gap-1.5 md:gap-3">
              {data.skills.map((skill, i) => (
                <span key={i} className="px-2.5 md:px-4 py-1 md:py-2 rounded-lg md:rounded-xl bg-blue-500/10 text-blue-400 text-[10px] md:text-sm font-bold border border-blue-500/20">
                  {skill}
                </span>
              ))}
              {data.skills.length === 0 && <span className="text-slate-600 italic text-xs md:text-sm">No skills listed.</span>}
            </div>
          </div>
        </div>
      </section>

      {/* Projects Section */}
      <section>
        <div className="flex items-center gap-3 md:gap-4 mb-6 md:mb-8">
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
            <Briefcase className="w-5 h-5 md:w-6 md:h-6 text-blue-400" />
          </div>
          <h3 className="text-2xl md:text-3xl font-bold text-white font-display">Featured Projects</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {data.projects.map((project, i) => (
            <motion.div 
              key={i}
              whileHover={{ y: -10 }}
              className="bg-white/5 rounded-[24px] md:rounded-[32px] border border-white/5 overflow-hidden group shadow-2xl backdrop-blur-xl"
            >
              <div className="h-48 md:h-56 overflow-hidden relative">
                <img 
                  src={project.image || `https://picsum.photos/seed/${project.title}/800/600`} 
                  alt={project.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent opacity-60" />
              </div>
              <div className="p-6 md:p-8">
                <h4 className="text-lg md:text-xl font-bold text-white mb-2 md:mb-3 group-hover:text-blue-400 transition-colors">{project.title}</h4>
                <p className="text-slate-400 text-xs md:text-sm leading-relaxed mb-4 md:mb-6 line-clamp-3">{project.description}</p>
                
                {project.codeSnippet && (
                  <div className="mb-6 rounded-xl bg-black/50 border border-white/10 p-4 overflow-hidden">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 border-b border-white/5 pb-2">
                      <Code2 className="w-3 h-3" /> Code Insight
                    </div>
                    <pre className="text-[10px] text-blue-400 font-mono overflow-x-auto whitespace-pre-wrap max-h-32 overflow-y-auto">
                      {project.codeSnippet}
                    </pre>
                  </div>
                )}

                {project.demoUrl && (
                  <div className="mb-6">
                    <EmbedPlayer url={project.demoUrl} title={project.title} />
                  </div>
                )}

                {project.metrics && project.metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    {project.metrics.map((metric, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/5">
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">{metric.label}</div>
                        <div className="text-sm font-bold text-blue-400 tracking-tight">{metric.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2 mb-6">
                  {project.link && (
                    <a 
                      href={project.link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-blue-600/10 border border-blue-600/20 text-blue-400 font-bold text-xs hover:bg-blue-600/20 transition-all flex items-center gap-2"
                    >
                      View Live <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button 
                    onClick={() => handleShare(project)}
                    className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all relative"
                    title="Share Project"
                  >
                    {shareSuccess === i ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <CommunityIcon className="w-4 h-4" />}
                    <AnimatePresence>
                      {shareSuccess === i && (
                        <motion.span 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="absolute -top-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-emerald-500 text-white text-[8px] font-bold rounded uppercase whitespace-nowrap"
                        >
                          Copied!
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
                
                {(isOwner || userRole === 'mentor' || userRole === 'admin') && (
                  <div className="space-y-4">
                    <button 
                      onClick={() => handleRequestFeedback(project)}
                      className="w-full py-3 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 font-bold text-xs hover:bg-indigo-500/20 transition-all flex items-center justify-center gap-2 group"
                    >
                      <BrainCircuit className={`w-4 h-4 ${isAnalyzing === i ? 'animate-spin' : 'group-hover:rotate-12 transition-transform'}`} />
                      {(expandedAnalysis === i || project.aiAnalysis) ? (expandedAnalysis === i ? 'Hide AI Insights' : 'Show AI Insights') : 'Analyze Description'}
                    </button>

                    <AnimatePresence>
                      {(expandedAnalysis === i || (project.aiAnalysis && expandedAnalysis === i)) && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden bg-white/5 rounded-2xl border border-white/5"
                        >
                          <div className="p-6 space-y-4">
                            <div className="flex items-center justify-between border-b border-white/5 pb-3">
                              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Bridgelyn Talent Analysis</span>
                              <ShieldCheck className="w-4 h-4 text-emerald-500" />
                            </div>
                            
                            {isAnalyzing === i ? (
                              <div className="flex items-center gap-3 py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                                <span className="text-sm text-slate-400 italic">Synthesizing project potential...</span>
                              </div>
                            ) : feedbackMap[i] === 'FAILED_TO_ANALYZE' ? (
                              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-3">
                                <AlertCircle className="w-4 h-4" /> Analysis failed. Please try again.
                              </div>
                            ) : (
                              <div className="prose prose-invert prose-xs max-w-none prose-p:text-slate-400 prose-headings:text-white prose-headings:font-display prose-headings:tracking-tight prose-li:text-slate-400">
                                <ReactMarkdown>{project.aiAnalysis || feedbackMap[i] || ""}</ReactMarkdown>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          {data.projects.length === 0 && (
            <div className="col-span-full py-12 md:py-20 text-center bg-white/5 rounded-[32px] border border-dashed border-white/10">
              <p className="text-slate-500 font-bold text-lg md:text-xl">No projects showcased yet.</p>
            </div>
          )}
        </div>
      </section>
    </motion.div>
  );
}

function ShowcaseEditor({ initialData, onSave, onCancel, saving }: { 
  initialData: ShowcaseData, 
  onSave: (data: ShowcaseData) => void, 
  onCancel: () => void,
  saving: boolean
}) {
  const [formData, setFormData] = useState<ShowcaseData>(initialData);
  const [skillInput, setSkillInput] = useState(initialData?.skills ? initialData.skills.join(', ') : '');
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  const addProject = () => {
    setFormData({
      ...formData,
      projects: [...formData.projects, { title: '', description: '', link: '', image: '' }]
    });
  };

  const removeProject = (index: number) => {
    const newProjects = [...formData.projects];
    newProjects.splice(index, 1);
    setFormData({ ...formData, projects: newProjects });
  };

  const updateProject = (index: number, field: keyof Project, value: any) => {
    const newProjects = [...formData.projects];
    newProjects[index] = { ...newProjects[index], [field]: value };
    setFormData({ ...formData, projects: newProjects });
  };

  const addMetric = (projectIndex: number) => {
    const newProjects = [...formData.projects];
    const metrics = [...(newProjects[projectIndex].metrics || []), { label: '', value: '' }];
    newProjects[projectIndex] = { ...newProjects[projectIndex], metrics };
    setFormData({ ...formData, projects: newProjects });
  };

  const updateMetric = (projectIndex: number, metricIndex: number, field: keyof Metric, value: string) => {
    const newProjects = [...formData.projects];
    const metrics = [...(newProjects[projectIndex].metrics || [])];
    metrics[metricIndex] = { ...metrics[metricIndex], [field]: value };
    newProjects[projectIndex] = { ...newProjects[projectIndex], metrics };
    setFormData({ ...formData, projects: newProjects });
  };

  const removeMetric = (projectIndex: number, metricIndex: number) => {
    const newProjects = [...formData.projects];
    const metrics = [...(newProjects[projectIndex].metrics || [])];
    metrics.splice(metricIndex, 1);
    newProjects[projectIndex] = { ...newProjects[projectIndex], metrics };
    setFormData({ ...formData, projects: newProjects });
  };

  const handleImageUpload = async (index: number, file: File) => {
    if (!file) return;

    // Hardened checks
    if (!file.type.startsWith('image/')) {
      setNotification({ message: 'Only image files are allowed.', type: 'error' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setNotification({ message: 'Image size must be less than 5MB.', type: 'error' });
      return;
    }

    setUploadingIndex(index);
    try {
      const storageRef = ref(storage, `projects/${auth.currentUser?.uid}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      updateProject(index, 'image', downloadURL);
      setNotification({ message: 'Image uploaded successfully!', type: 'success' });
    } catch (err: any) {
      console.error("Upload error:", err);
      if (err.code === 'storage/unauthorized') {
        setNotification({ message: 'Permission denied. Please log in again.', type: 'error' });
      } else if (err.code === 'storage/retry-limit-exceeded') {
        setNotification({ message: 'Upload taking too long. Please check your connection.', type: 'error' });
      } else {
        setNotification({ message: 'Upload failed. Please try again.', type: 'error' });
      }
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const skills = skillInput.split(',').map(s => s.trim()).filter(s => s !== '');
    onSave({ ...formData, skills });
  };

  return (
    <motion.form 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      onSubmit={handleSubmit}
      className="space-y-8 md:space-y-12 max-w-4xl mx-auto"
    >
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      <div className="bg-white/5 p-6 md:p-10 rounded-[32px] md:rounded-[40px] border border-white/10 space-y-6 md:space-y-8">
        <div className="space-y-2 md:space-y-3">
          <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-widest">Short Bio</label>
          <textarea 
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white resize-none text-sm md:text-base"
            rows={3}
            placeholder="Tell us about yourself..."
          />
        </div>

        <div className="space-y-2 md:space-y-3">
          <label className="text-xs md:text-sm font-bold text-slate-500 uppercase tracking-widest">Skills (Comma separated)</label>
          <input 
            type="text"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            className="w-full px-4 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white text-sm md:text-base"
            placeholder="React, TypeScript, UI Design, Python..."
          />
        </div>
      </div>

      <div className="space-y-6 md:space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h3 className="text-xl md:text-2xl font-bold text-white font-display">Manage Projects</h3>
          <button 
            type="button"
            onClick={addProject}
            className="w-full sm:w-auto px-6 py-3 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2 text-sm md:text-base"
          >
            <Plus className="w-4 h-4 md:w-5 md:h-5" /> Add Project
          </button>
        </div>

        <div className="space-y-4 md:space-y-6">
          {formData.projects.map((project, i) => (
            <div key={i} className="bg-white/5 p-6 md:p-8 rounded-[24px] md:rounded-[32px] border border-white/5 relative group">
              <button 
                type="button"
                onClick={() => removeProject(i)}
                className="absolute top-4 right-4 md:top-6 md:right-6 p-2 text-slate-500 hover:text-rose-500 transition-colors"
              >
                <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
              </button>
              
              <div className="grid md:grid-cols-2 gap-4 md:gap-6">
                <div className="space-y-2 md:space-y-3">
                  <label className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Project Title</label>
                  <input 
                    type="text"
                    value={project.title}
                    onChange={(e) => updateProject(i, 'title', e.target.value)}
                    className="w-full px-4 md:px-5 py-2 md:py-3 rounded-lg md:rounded-xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white text-sm"
                    placeholder="E-commerce App"
                    required
                  />
                </div>
                <div className="space-y-2 md:space-y-3">
                  <label className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Project Link (Optional)</label>
                  <input 
                    type="url"
                    value={project.link}
                    onChange={(e) => updateProject(i, 'link', e.target.value)}
                    className="w-full px-4 md:px-5 py-2 md:py-3 rounded-lg md:rounded-xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white text-sm"
                    placeholder="https://github.com/..."
                  />
                </div>
                <div className="md:col-span-2 space-y-2 md:space-y-3">
                  <label className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Description</label>
                  <textarea 
                    value={project.description}
                    onChange={(e) => updateProject(i, 'description', e.target.value)}
                    className="w-full px-4 md:px-5 py-2 md:py-3 rounded-lg md:rounded-xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white resize-none text-sm"
                    rows={2}
                    placeholder="What did you build?"
                    required
                  />
                </div>
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Interactive Demo / Embed URL</label>
                    <input 
                      type="url"
                      value={project.demoUrl || ''}
                      onChange={(e) => updateProject(i, 'demoUrl', e.target.value)}
                      className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs"
                      placeholder="YouTube, Figma, CodePen, or Replit link"
                    />
                    <p className="text-[8px] text-slate-500 italic">Paste the direct link (e.g. youtube.com/watch?v=...) and we'll handle the embed.</p>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Critical Logic Snippet (Optional)</label>
                    <textarea 
                      value={project.codeSnippet || ''}
                      onChange={(e) => updateProject(i, 'codeSnippet', e.target.value)}
                      className="w-full px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-xs font-mono"
                      rows={2}
                      placeholder="Paste a key piece of code that demonstrates your skill..."
                    />
                  </div>
                </div>
                <div className="md:col-span-2 space-y-2 md:space-y-3">
                  <label className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Project Image</label>
                  <div className="flex flex-col sm:flex-row gap-4 items-start">
                    <div className="flex-1 w-full">
                      <input 
                        type="url"
                        value={project.image}
                        onChange={(e) => updateProject(i, 'image', e.target.value)}
                        className="w-full px-4 md:px-5 py-2 md:py-3 rounded-lg md:rounded-xl bg-white/5 border border-white/10 focus:border-blue-500 outline-none transition-all text-white text-sm"
                        placeholder="Image URL (https://...)"
                      />
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <span className="text-slate-600 text-xs font-bold uppercase">OR</span>
                      <label className="flex-1 sm:flex-none cursor-pointer px-4 py-2.5 rounded-xl bg-blue-600/10 border border-blue-600/20 text-blue-400 text-xs font-bold hover:bg-blue-600/20 transition-all flex items-center justify-center gap-2">
                        {uploadingIndex === i ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <ImageIcon className="w-4 h-4" />
                        )}
                        {uploadingIndex === i ? 'Uploading...' : 'Upload Image'}
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={(e) => e.target.files?.[0] && handleImageUpload(i, e.target.files[0])}
                          disabled={uploadingIndex !== null}
                        />
                      </label>
                    </div>
                  </div>
                  {project.image && (
                    <div className="mt-2 w-32 h-20 rounded-lg overflow-hidden border border-white/10">
                      <img src={project.image} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
                <div className="md:col-span-2 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <label className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest">Quantifiable Metrics</label>
                    <button 
                      type="button" 
                      onClick={() => addMetric(i)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600/10 text-blue-400 text-[10px] font-bold uppercase tracking-widest hover:bg-blue-600/20 transition-all border border-blue-500/20"
                    >
                      <Plus className="w-3 h-3" /> Add Milestone
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {project.metrics?.map((metric, mIdx) => (
                      <div key={mIdx} className="flex flex-col sm:flex-row items-center gap-3 bg-white/5 p-4 rounded-2xl border border-white/10 group/metric animate-in fade-in slide-in-from-top-2">
                        <div className="grid grid-cols-2 gap-3 flex-1 w-full">
                          <div className="space-y-1">
                            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Metric Label</span>
                            <input 
                              type="text"
                              value={metric.label}
                              onChange={(e) => updateMetric(i, mIdx, 'label', e.target.value)}
                              className="w-full bg-white/5 px-3 py-2 rounded-lg border border-white/5 text-[10px] font-bold text-white uppercase outline-none focus:border-blue-500 focus:bg-white/10 transition-all"
                              placeholder="e.g. PERFORMANCE"
                            />
                          </div>
                          <div className="space-y-1">
                            <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Key Result</span>
                            <input 
                              type="text"
                              value={metric.value}
                              onChange={(e) => updateMetric(i, mIdx, 'value', e.target.value)}
                              className="w-full bg-white/5 px-3 py-2 rounded-lg border border-white/5 text-[10px] font-bold text-blue-400 outline-none focus:border-blue-500 focus:bg-white/10 transition-all"
                              placeholder="e.g. 98.5% SCORE"
                            />
                          </div>
                        </div>
                        <button 
                          type="button"
                          onClick={() => removeMetric(i, mIdx)}
                          className="p-2 text-slate-600 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all self-end sm:self-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {(!project.metrics || project.metrics.length === 0) && (
                      <div className="py-4 text-center border border-dashed border-white/5 rounded-2xl">
                        <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">No metrics added. Use milestones to show impact.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
          {formData.projects.length === 0 && (
            <div className="py-8 md:py-12 text-center bg-white/5 rounded-[24px] md:rounded-[32px] border border-dashed border-white/10">
              <p className="text-slate-600 text-sm md:text-base">No projects added yet. Click "Add Project" to start.</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-end gap-3 md:gap-4 pt-4 md:pt-8">
        <button 
          type="button"
          onClick={onCancel}
          className="w-full sm:w-auto px-8 py-3 md:py-4 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all text-sm md:text-base"
        >
          Cancel
        </button>
        <button 
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-8 md:px-10 py-3 md:py-4 rounded-xl md:rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all flex items-center justify-center gap-2 shadow-xl shadow-blue-500/20 text-sm md:text-base"
        >
          {saving ? <Loader2 className="w-4 h-4 md:w-5 md:h-5 animate-spin" /> : <Save className="w-4 h-4 md:w-5 md:h-5" />}
          Save Changes
        </button>
      </div>
    </motion.form>
  );
}
