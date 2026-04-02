import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  ShieldCheck, 
  Zap, 
  Target, 
  GraduationCap, 
  Briefcase, 
  Building2,
  CheckCircle2,
  ArrowRight,
  Github,
  Linkedin,
  Globe,
  Lock,
  Menu,
  X,
  ChevronRight,
  ExternalLink,
  MessageSquare,
  LayoutDashboard,
  ArrowUpRight,
  LogIn,
  LogOut,
  User as UserIcon,
  Sparkles,
  CheckCircle,
  Loader2,
  Search,
  Mail
} from 'lucide-react';
import { NAV_ITEMS, FEATURES, AUDIENCE } from './constants';
import Dashboard from './components/Dashboard';
import Chatbot from './components/Chatbot';
import AIGenerator from './components/AIGenerator';
import MediaAnalysis from './components/MediaAnalysis';
import LiveVoice from './components/LiveVoice';
import StudentShowcase from './components/StudentShowcase';
import PlatformDisclaimer from './components/PlatformDisclaimer';
import EligibilityCriteria from './components/EligibilityCriteria';
import HowItWorks from './components/HowItWorks';
import { AboutCreator } from './components/AboutCreator';
import { auth, signInWithGoogle, logout, db, handleFirestoreError, OperationType } from './firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { doc, setDoc, getDoc, serverTimestamp, collection, addDoc } from 'firebase/firestore';
import { scoreApplication } from './lib/gemini';
import { syncToSheets } from './lib/sheets';

export default function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [view, setView] = useState<'landing' | 'dashboard' | 'showcase' | 'eligibility'>('landing');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [user, loading, error] = useAuthState(auth);
  const [userRole, setUserRole] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    college: '',
    degree: '',
    year: '',
    portfolio: '',
    whyBridgelyn: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (user) {
      const syncUser = async () => {
        try {
          const userRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userRef);
          
          if (!userSnap.exists()) {
            const newUser = {
              uid: user.uid,
              displayName: user.displayName,
              email: user.email,
              photoURL: user.photoURL,
              role: 'student', // Default role
              createdAt: serverTimestamp()
            };
            await setDoc(userRef, newUser);
            setUserRole('student');
            
            // Sync new user login to Sheets
            await syncToSheets({
              type: 'New User Login',
              name: user.displayName,
              email: user.email,
              college: 'N/A',
              degree: 'N/A',
              year: 'N/A',
              portfolio: 'N/A',
              whyBridgelyn: 'First time login'
            });
          } else {
            setUserRole(userSnap.data().role);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        }
      };
      syncUser();
    } else {
      setUserRole(null);
    }
  }, [user]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      const newUser = await signInWithGoogle();
      if (!newUser) return; // User closed the popup
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Get AI Score
      const { score, reasoning } = await scoreApplication(formData);

      // 2. Save to Firestore
      await addDoc(collection(db, 'applications'), {
        ...formData,
        uid: user.uid,
        status: 'pending',
        score,
        aiReasoning: reasoning,
        createdAt: serverTimestamp()
      });

      // 3. Sync to Google Sheets & Send Email via Apps Script
      await syncToSheets({
        type: 'Application',
        ...formData,
        email: user.email,
        score,
        aiReasoning: reasoning
      });

      setSubmitSuccess(true);
      setFormData({ name: '', college: '', degree: '', year: '', portfolio: '', whyBridgelyn: '' });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'applications');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAdminRole = userRole === 'admin' || userRole === 'super_admin' || userRole === 'editor';

  return (
    <div className="min-h-screen font-sans bg-[#020617] text-slate-100 overflow-x-hidden">
      <AnimatePresence mode="wait">
        {view === 'dashboard' && isAdminRole ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <Dashboard 
              onBack={() => setView('landing')} 
              userRole={userRole} 
              onViewShowcase={(uid) => {
                setSelectedStudentId(uid);
                setView('showcase');
              }}
            />
          </motion.div>
        ) : view === 'showcase' && selectedStudentId ? (
          <motion.div
            key="showcase"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <StudentShowcase 
              userId={selectedStudentId} 
              onBack={() => {
                setView(isAdminRole ? 'dashboard' : 'landing');
                setSelectedStudentId(null);
              }} 
            />
          </motion.div>
        ) : view === 'eligibility' ? (
          <motion.div
            key="eligibility"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen bg-[#020617]"
          >
            <nav className={`fixed top-0 w-full z-50 bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 py-3`}>
              <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
                <button onClick={() => setView('landing')} className="flex items-center gap-2 text-xl font-bold tracking-tight text-white font-display">
                  <Globe className="w-6 h-6 text-blue-500" /> Bridgelyn
                </button>
                <button 
                  onClick={() => setView('landing')}
                  className="px-5 py-1.5 rounded-full bg-white/5 border border-white/10 text-white text-xs font-bold hover:bg-white/10 transition-all"
                >
                  Back to Home
                </button>
              </div>
            </nav>
            <EligibilityCriteria />
          </motion.div>
        ) : (
          <motion.div
            key="landing"
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
      {/* Auth Error Banner */}
      {error && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-6">
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold flex items-center gap-3 backdrop-blur-xl shadow-2xl">
            <X className="w-5 h-5 flex-shrink-0" />
            <p>Authentication Error: {error.message}. Please check if your domain is authorized in Firebase Console.</p>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-500 ${scrolled ? 'bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 py-3' : 'bg-transparent py-4'}`}>
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          <div className="flex items-center gap-2 text-xl font-bold tracking-tight text-white font-display">
            <Globe className="w-6 h-6 text-blue-500" /> Bridgelyn
          </div>
          
          <div className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <button 
                key={item.label} 
                onClick={() => {
                  if (item.label === 'Eligibility') {
                    setView('eligibility');
                  } else if (item.href.startsWith('#')) {
                    setView('landing');
                    window.location.hash = item.href;
                  }
                }}
                className="text-[13px] font-semibold text-slate-400 hover:text-white transition-colors"
              >
                {item.label}
              </button>
            ))}
            
            {isAdminRole && (
              <button 
                onClick={() => setView('dashboard')}
                className="text-sm font-semibold text-slate-400 hover:text-white transition-colors flex items-center gap-1"
              >
                <LayoutDashboard className="w-4 h-4" /> Admin
              </button>
            )}
            
            {user ? (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
                  <img src={user.photoURL || ''} className="w-6 h-6 rounded-full" alt="User" />
                  <span className="text-xs font-bold text-slate-300">{user.displayName?.split(' ')[0]}</span>
                </div>
                <button 
                  onClick={logout}
                  className="p-2 rounded-full hover:bg-white/10 text-slate-400 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button 
                onClick={signInWithGoogle}
                className="px-6 py-2 rounded-full bg-blue-600 text-white text-sm font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" /> Login
              </button>
            )}
          </div>

          <button className="md:hidden text-white" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-full left-0 w-full bg-[#020617] border-b border-white/5 p-6 md:hidden shadow-2xl"
            >
              <div className="flex flex-col gap-4">
                {NAV_ITEMS.map((item) => (
                  <button 
                    key={item.label} 
                    onClick={() => {
                      setIsMenuOpen(false);
                      if (item.label === 'Eligibility') {
                        setView('eligibility');
                      } else if (item.href.startsWith('#')) {
                        setView('landing');
                        window.location.hash = item.href;
                      }
                    }}
                    className="text-lg font-semibold text-slate-300 text-left"
                  >
                    {item.label}
                  </button>
                ))}
                {isAdminRole && (
                  <button 
                    onClick={() => { setView('dashboard'); setIsMenuOpen(false); }}
                    className="text-lg font-semibold text-slate-300 text-left"
                  >
                    Admin Dashboard
                  </button>
                )}
                {user ? (
                  <button 
                    onClick={() => { logout(); setIsMenuOpen(false); }}
                    className="w-full py-4 rounded-2xl bg-white/5 text-white text-center font-bold"
                  >
                    Logout
                  </button>
                ) : (
                  <button 
                    onClick={async () => { 
                      const newUser = await signInWithGoogle(); 
                      if (newUser) setIsMenuOpen(false); 
                    }}
                    className="w-full py-4 rounded-2xl bg-blue-600 text-white text-center font-bold"
                  >
                    Login with Google
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-16 px-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-blue-600/10 rounded-full blur-[120px] -z-10" />
        
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex flex-col items-center gap-4 mb-8">
              <span className="inline-block px-4 py-1.5 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold tracking-widest uppercase border border-blue-500/20">
                Not Networking. Real Access.
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 text-[10px] font-bold tracking-widest uppercase border border-indigo-500/20">
                <Globe className="w-3 h-3" /> Exclusively for Indian Students & Professionals
              </span>
            </div>
            <motion.h1 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="text-6xl md:text-8xl font-bold text-white tracking-tight mb-8 leading-[1.05] font-display"
            >
              Connecting <span className="text-gradient-blue">Ambition</span> <br />
              with <span className="text-gradient-silver">Experience</span>
            </motion.h1>
            <p className="text-xl md:text-2xl text-slate-400 max-w-3xl mx-auto mb-12 leading-relaxed font-medium">
              A curated network connecting high-potential students with industry professionals — through trust, not noise.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <a href="#apply" className="w-full sm:w-auto px-10 py-5 rounded-2xl bg-blue-600 text-white font-bold text-xl hover:bg-blue-500 transition-all flex items-center justify-center gap-2 group shadow-2xl shadow-blue-500/20">
                <Zap className="w-6 h-6" /> Apply for Access
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>
              <a href="#audience" className="w-full sm:w-auto px-10 py-5 rounded-2xl bg-white/5 border border-white/10 text-white font-bold text-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2">
                <Search className="w-6 h-6" /> Explore Talent
              </a>
            </div>
          </motion.div>

          {/* Hero Image */}
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="mt-24 relative max-w-5xl mx-auto"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent z-10" />
            <motion.img 
              animate={{ 
                y: [0, -15, 0],
              }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              src="https://images.unsplash.com/photo-1639322537228-f710d846310a?auto=format&fit=crop&q=80&w=2078" 
              alt="Innovation and Connection" 
              className="w-full h-[500px] object-cover rounded-[40px] shadow-2xl border border-white/5"
              referrerPolicy="no-referrer"
            />
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8, duration: 0.8 }}
              className="absolute -bottom-10 -right-10 w-64 p-6 glass-dark rounded-[32px] z-20 hidden lg:block text-left"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-blue-400" />
                </div>
                <div className="font-bold text-sm text-white">Curation Engine</div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every profile is manually reviewed to ensure the highest standards of talent.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* AI Features Section */}
      <AIGenerator />
      <MediaAnalysis />
      <LiveVoice />

      {/* The Problem Section */}
      <section id="problem" className="py-16 px-6 bg-slate-900/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="order-2 lg:order-1">
              <img 
                src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=2070" 
                alt="Professional environment" 
                className="w-full h-[600px] object-cover rounded-[40px] shadow-2xl border border-white/5"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="order-1 lg:order-2">
              <h2 className="text-5xl md:text-6xl font-bold text-white mb-10 tracking-tight leading-[1.1] font-display">
                Today, access is <br />
                <span className="text-red-400">broken.</span>
              </h2>
              <div className="space-y-8">
                {[
                  { title: "The Noise", desc: "Professionals are overwhelmed by thousands of cold, generic messages." },
                  { title: "The Struggle", desc: "High-potential students get lost in the sea of average applications." },
                  { title: "The Gap", desc: "Real talent goes unnoticed because the bridge is too crowded." }
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-6">
                    <div className="mt-1.5 w-6 h-6 rounded-full bg-red-500/10 flex items-center justify-center flex-shrink-0">
                      <X className="w-3 h-3 text-red-500" />
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-white mb-2">{item.title}</h4>
                      <p className="text-lg text-slate-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-16 p-8 rounded-[32px] bg-white/5 border border-white/10 backdrop-blur-sm">
                <p className="text-2xl font-medium text-slate-200 italic leading-relaxed">
                  "Everyone is connected. But no one is truly accessible."
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The Solution Section */}
      <section id="solution" className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight font-display">The Bridgelyn Solution</h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto font-medium">
              A curated bridge between ambition and experience.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {[
              { 
                title: "Selected, Not Lost", 
                desc: "We identify the 1% of talent that truly stands out, ensuring they get the attention they deserve.",
                img: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=2070"
              },
              { 
                title: "Engage Without Noise", 
                desc: "Professionals only see curated, high-impact requests that respect their time and expertise.",
                img: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=2070"
              },
              { 
                title: "Guided Connections", 
                desc: "Every interaction is structured and facilitated to ensure meaningful outcomes for both sides.",
                img: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&q=80&w=2070"
              }
            ].map((item, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -10 }}
                className="apple-card group"
              >
                <div className="h-64 rounded-[32px] overflow-hidden mb-8 shadow-lg">
                  <motion.img 
                    whileHover={{ scale: 1.1 }}
                    transition={{ duration: 0.6 }}
                    src={item.img} 
                    alt={item.title} 
                    className="w-full h-full object-cover" 
                    referrerPolicy="no-referrer" 
                  />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4 px-6">{item.title}</h3>
                <p className="text-slate-400 leading-relaxed px-6 pb-8">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <HowItWorks />

      {/* Audience Section */}
      <section id="audience" className="py-16 px-6 bg-blue-600 rounded-[60px] mx-6 my-12 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-white/10 rounded-full blur-[150px] -z-10 translate-x-1/2 -translate-y-1/2" />
        
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-5xl md:text-6xl font-bold text-white mb-8 tracking-tight font-display">Built for the Ecosystem</h2>
          </div>

          <div className="grid lg:grid-cols-3 gap-12">
            {AUDIENCE.map((group, i) => (
              <div key={i} className="p-10 rounded-[40px] bg-white/10 border border-white/20 backdrop-blur-md flex flex-col hover:bg-white/20 transition-all duration-500">
                <div className={`w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mb-10`}>
                  <group.icon className={`w-8 h-8 text-white`} />
                </div>
                <h3 className="text-3xl font-bold text-white mb-8">{group.title}</h3>
                <div className="space-y-6 flex-grow">
                  {group.items.map((item, j) => (
                    <div key={j} className="flex items-center gap-4">
                      <div className={`w-2 h-2 rounded-full bg-white`} />
                      <p className="text-lg text-white/90 font-medium">{item}</p>
                    </div>
                  ))}
                </div>
                <button className="mt-12 group flex items-center gap-2 text-white font-bold hover:text-white/80 transition-colors">
                  Learn more <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Application Form Section */}
      <section id="apply" className="py-16 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight font-display">Apply to Bridgelyn</h2>
            <p className="text-xl text-slate-400 font-medium">
              Invite-only network. Only selected candidates will be onboarded.
            </p>
          </div>

          <div className="bg-slate-900/50 p-12 md:p-16 rounded-[48px] border border-white/5 shadow-2xl">
            <AnimatePresence mode="wait">
              {submitSuccess ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-20"
                >
                  <div className="w-24 h-24 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-8 border border-emerald-500/20">
                    <CheckCircle className="w-12 h-12" />
                  </div>
                  <h3 className="text-4xl font-bold text-white mb-4">Application Received!</h3>
                  <p className="text-xl text-slate-400 mb-12">Our curation engine is reviewing your profile. We'll be in touch soon.</p>
                  <button 
                    onClick={() => setSubmitSuccess(false)}
                    className="px-10 py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all"
                  >
                    Submit Another
                  </button>
                </motion.div>
              ) : (
                <motion.form 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  onSubmit={handleApply} 
                  className="space-y-12"
                >
                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">Full Name</label>
                      <input 
                        type="text" 
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-lg text-white" 
                        placeholder="John Doe" 
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">College</label>
                      <input 
                        type="text" 
                        required
                        value={formData.college}
                        onChange={(e) => setFormData({...formData, college: e.target.value})}
                        className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-lg text-white" 
                        placeholder="University Name" 
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">Degree</label>
                      <input 
                        type="text" 
                        required
                        value={formData.degree}
                        onChange={(e) => setFormData({...formData, degree: e.target.value})}
                        className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-lg text-white" 
                        placeholder="B.Tech Computer Science" 
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">Year</label>
                      <input 
                        type="text" 
                        required
                        value={formData.year}
                        onChange={(e) => setFormData({...formData, year: e.target.value})}
                        className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-lg text-white" 
                        placeholder="3rd Year" 
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">Portfolio / GitHub</label>
                    <input 
                      type="url" 
                      required
                      value={formData.portfolio}
                      onChange={(e) => setFormData({...formData, portfolio: e.target.value})}
                      className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-lg text-white" 
                      placeholder="https://github.com/yourname" 
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-sm font-bold text-slate-500 uppercase tracking-widest">Why Bridgelyn?</label>
                    <textarea 
                      rows={4} 
                      required
                      value={formData.whyBridgelyn}
                      onChange={(e) => setFormData({...formData, whyBridgelyn: e.target.value})}
                      className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-lg resize-none text-white" 
                      placeholder="Tell us about your most impactful projects..." 
                    />
                  </div>

                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full py-6 rounded-2xl bg-blue-600 text-white font-bold text-2xl hover:bg-blue-500 transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-3"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-8 h-8 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Application</span>
                    )}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Platform Disclaimer */}
      <PlatformDisclaimer />

      {/* About the Creator */}
      <AboutCreator />

      {/* Write to Us Section */}
      <section id="contact" className="py-16 px-6 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold mb-8">
            <Mail className="w-4 h-4" /> Write to Us
          </div>
          <h2 className="text-5xl font-bold text-white mb-8 tracking-tight font-display">Get in Touch</h2>
          <p className="text-xl text-slate-400 mb-12 font-medium">
            Have questions or want to collaborate? We'd love to hear from you.
          </p>
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <a 
              href="mailto:jeriljoyjoseph2000@gmail.com" 
              className="px-10 py-5 rounded-3xl bg-blue-600 text-white font-bold text-xl hover:bg-blue-500 transition-all shadow-2xl shadow-blue-500/20 flex items-center gap-3"
            >
              <Mail className="w-6 h-6" /> jeriljoyjoseph2000@gmail.com
            </a>
            <a 
              href="mailto:vuegenixtech@gmail.com" 
              className="px-10 py-5 rounded-3xl bg-white/5 border border-white/10 text-white font-bold text-xl hover:bg-white/10 transition-all flex items-center gap-3"
            >
              <Mail className="w-6 h-6" /> vuegenixtech@gmail.com
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-12">
            <div className="flex flex-col items-center md:items-start gap-6">
              <div className="flex items-center gap-2 text-3xl font-bold text-white font-display">
                <Globe className="w-10 h-10 text-blue-500" /> Bridgelyn
              </div>
              <p className="text-slate-500 text-sm font-medium">© 2026 Bridgelyn. Access isn’t given. It’s curated.</p>
            </div>
            
            <div className="flex gap-16">
              <div className="flex flex-col gap-4">
                <h5 className="text-white font-bold text-sm uppercase tracking-widest">Platform</h5>
                <a href="#problem" onClick={() => setView('landing')} className="text-slate-500 hover:text-white text-sm font-semibold">Problem</a>
                <a href="#solution" onClick={() => setView('landing')} className="text-slate-500 hover:text-white text-sm font-semibold">Solution</a>
                <button onClick={() => setView('eligibility')} className="text-slate-500 hover:text-white text-sm font-semibold text-left">Eligibility</button>
                <button onClick={() => setView('dashboard')} className="text-slate-500 hover:text-white text-sm font-semibold text-left">Admin</button>
              </div>
              <div className="flex flex-col gap-4">
                <h5 className="text-white font-bold text-sm uppercase tracking-widest">Connect</h5>
                <a href="https://www.linkedin.com/in/jeril-joy-joseph/" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-blue-400 text-sm font-semibold flex items-center gap-2">
                  <Linkedin className="w-4 h-4" /> LinkedIn
                </a>
                <a href="https://github.com/JerilJoy1310" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-white text-sm font-semibold flex items-center gap-2">
                  <Github className="w-4 h-4" /> GitHub
                </a>
                <a href="https://jeriljoyjoseph.com/" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-emerald-400 text-sm font-semibold flex items-center gap-2">
                  <Globe className="w-4 h-4" /> Portfolio
                </a>
                <a href="mailto:jeriljoyjoseph2000@gmail.com" className="text-slate-500 hover:text-rose-400 text-sm font-semibold flex items-center gap-2">
                  <Mail className="w-4 h-4" /> Contact
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>

      </motion.div>
        )}
      </AnimatePresence>
      
      {/* Chatbot Overlay */}
      <Chatbot />
    </div>
  );
}
