import BuildProgress from './components/BuildProgress';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import * as LucideIcons from 'lucide-react';
import { 
  Users, 
  ShieldCheck as Shield, 
  Activity, 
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
  Cpu,
  Search,
  Mail,
  Send,
  ChevronDown,
  Map,
  XCircle,
  Newspaper,
  UserCheck,
  Info,
  FileSearch,
  Zap,
  LifeBuoy
} from 'lucide-react';
import { NAV_STRUCTURE, FEATURES, AUDIENCE } from './constants';
import Dashboard from './components/Dashboard';
import Chatbot from './components/Chatbot';
import AIGenerator from './components/AIGenerator';
import MediaAnalysis from './components/MediaAnalysis';
import LiveVoice from './components/LiveVoice';
import AssessmentCenter from './components/AssessmentCenter';
import NewsRoom from './components/NewsRoom';
import FiresideChat from './components/FiresideChat';
import EmotionalSupport from './components/EmotionalSupport';
import MentorNetwork from './components/MentorNetwork';
import CommunityLinks from './components/CommunityLinks';
import NavigationMap from './components/NavigationMap';
import HallOfFame from './components/HallOfFame';
import StudentShowcase from './components/StudentShowcase';
import SessionMonitor from './components/SessionMonitor';
import PlatformDisclaimer from './components/PlatformDisclaimer';
import EligibilityCriteria from './components/EligibilityCriteria';
import BridgelynStreet from './components/BridgelynStreet';
import ApplicationForm from './components/ApplicationForm';
import AuthPage from './components/AuthPage';
import Jobs from './components/Jobs';
import ResumeChecker from './components/ResumeChecker';
import Conferences from './components/Conferences';
import SecurityLayer from './components/SecurityLayer';
import { AboutCreator } from './components/AboutCreator';
import SuperAdminPortal from './components/SuperAdminPortal';
import ContactModal from './components/ContactModal';
import OurMentors from './components/OurMentors';
import MentorCarousel from './components/MentorCarousel';
import LiveHighway from './components/LiveHighway';
import ProfessionalVerification from './components/ProfessionalVerification';
import { auth, signInWithGoogle, logout, db, handleFirestoreError, OperationType } from './firebase';
import { ADMIN_EMAIL } from './services/emailService';
import { useAuthState } from 'react-firebase-hooks/auth';
import { doc, setDoc, getDoc, serverTimestamp, collection, addDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { syncToSheets } from './lib/sheets';

type ViewType = 'landing' | 'dashboard' | 'showcase' | 'eligibility' | 'apply' | 'auth' | 'jobs' | 'resume-checker' | 'admin_portal' | 'mentors';

export default function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [view, setView] = useState<ViewType>(() => {
    const saved = localStorage.getItem('bridgelyn_view');
    const allowed: ViewType[] = ['landing', 'dashboard', 'showcase', 'eligibility', 'apply', 'auth', 'jobs', 'resume-checker', 'admin_portal', 'mentors'];
    return (saved && allowed.includes(saved as ViewType)) ? (saved as ViewType) : 'landing';
  });
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [user, loading, error] = useAuthState(auth);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [applicationStatus, setApplicationStatus] = useState<'pending' | 'reviewing' | 'approved' | 'rejected' | null>(null);
  const [isProfileComplete, setIsProfileComplete] = useState<boolean>(true);
  const [isAdminWhitelisted, setIsAdminWhitelisted] = useState<boolean>(false);
  const [isWhitelistLoading, setIsWhitelistLoading] = useState<boolean>(true);
  const [authBlockingError, setAuthBlockingError] = useState<string | null>(null);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [showVerificationPopup, setShowVerificationPopup] = useState(false);
  const [quotaExceededError, setQuotaExceededError] = useState<string | null>(null);
  const [isAdminAuthMode, setIsAdminAuthMode] = useState(false);
  const [authPortalMode, setAuthPortalMode] = useState<'student' | 'mentor' | 'recruiter' | 'admin' | undefined>(undefined);

  useEffect(() => {
    const handleQuotaExceeded = (e: any) => {
      setQuotaExceededError(e.detail?.error || "Firestore Quota Exceeded");
    };
    window.addEventListener('firestore-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('firestore-quota-exceeded', handleQuotaExceeded);
  }, []);
  const [pendingUserRole, setPendingUserRole] = useState<'mentor' | 'recruiter' | null>(null);

  useEffect(() => {
    localStorage.setItem('bridgelyn_view', view);
  }, [view]);

  useEffect(() => {
    // Secret Governance Route Detection
    const path = window.location.pathname;
    if (path === '/governance') {
      if (user) {
        // If already logged in and is a special admin, go straight to portal
        const isSpecial = 
          user.email === ADMIN_EMAIL || 
          user.email === 'jeriljoyjoseph2000@gmail.com' || 
          user.email === 'adminbridgelyn@gmail.com' ||
          user.email === 'vuegenixtech@gmail.com' ||
          isAdminWhitelisted;
          
        if (isSpecial) {
          setView('admin_portal');
        } else {
          setIsAdminAuthMode(true);
          setAuthPortalMode('admin');
          setView('auth');
        }
      } else {
        setIsAdminAuthMode(true);
        setAuthPortalMode('admin');
        setView('auth');
      }
      window.history.replaceState({}, document.title, '/');
    } else if (path === '/mentors') {
      setAuthPortalMode('mentor');
      setView('auth');
      window.history.replaceState({}, document.title, '/');
    } else if (path === '/recruiter') {
      setAuthPortalMode('recruiter');
      setView('auth');
      window.history.replaceState({}, document.title, '/');
    }

    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (user?.email) {
      setIsWhitelistLoading(true);
      const unsub = onSnapshot(doc(db, 'authorized_admins', user.email.toLowerCase()), (snap) => {
        const whitelisted = snap.exists();
        setIsAdminWhitelisted(whitelisted);
        setIsWhitelistLoading(false);
      }, (err) => {
        console.error("Whitelist check failed:", err);
        setIsWhitelistLoading(false);
      });
      return () => unsub();
    } else {
      setIsAdminWhitelisted(false);
      setIsWhitelistLoading(false);
    }
  }, [user]);

  // Reactive Access Enforcement
  useEffect(() => {
    if (!user || isWhitelistLoading) return;

    const isSpecialAdmin = 
      user.email === ADMIN_EMAIL || 
      user.email === 'jeriljoyjoseph2000@gmail.com' || 
      user.email === 'adminbridgelyn@gmail.com' ||
      user.email === 'vuegenixtech@gmail.com' ||
      isAdminWhitelisted;
      
    const pendingRole = localStorage.getItem('pending_role');

    if (pendingRole === 'admin' && !isSpecialAdmin) {
      setAuthBlockingError("ACCESS DENIED: Your email is not authorized for administrative access. Please contact the Super Admin to be whitelisted.");
      localStorage.removeItem('pending_role');
      auth.signOut();
    }
  }, [user, isAdminWhitelisted, isWhitelistLoading]);

  useEffect(() => {
    if (user) {
      // 1. User Logic
      const userRef = doc(db, 'users', user.uid);
      const unsubUser = onSnapshot(userRef, async (snap) => {
        const isSpecialAdmin = 
          (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) || 
          (user.email?.toLowerCase() === 'jeriljoyjoseph2000@gmail.com') || 
          (user.email?.toLowerCase() === 'adminbridgelyn@gmail.com') ||
          (user.email?.toLowerCase() === 'vuegenixtech@gmail.com') ||
          isAdminWhitelisted;
        
        const pendingRole = localStorage.getItem('pending_role');

        if (!snap.exists()) {
          const role = isSpecialAdmin ? 'admin' : (pendingRole || 'student');
          localStorage.removeItem('pending_role');

          const isMentorOrRecruiter = role === 'mentor' || role === 'recruiter';

          const newUser = {
            uid: user.uid,
            displayName: user.displayName || 'Super Admin',
            email: user.email,
            photoURL: user.photoURL || `https://ui-avatars.com/api/?name=Admin&background=random`,
            role, 
            status: 'online',
            lastActive: serverTimestamp(),
            createdAt: serverTimestamp(),
            isAuthorized: !isMentorOrRecruiter,
            applicationSubmitted: false,
            approvalStatus: isMentorOrRecruiter ? 'pending' : 'approved'
          };
          await setDoc(userRef, newUser);
          setUserRole(role);
        } else {
          const data = snap.data();
          if (data.status !== 'online') {
            updateDoc(userRef, { 
              status: 'online',
              lastActive: serverTimestamp()
            }).catch(() => {});
          }
          
          setUserRole(data.role);

          if (data.role === 'mentor' || data.role === 'recruiter') {
            if (!data.applicationSubmitted) {
              setPendingUserRole(data.role as any);
              setShowVerificationPopup(true);
            } else {
              setApplicationStatus(data.approvalStatus || 'pending');
            }
          } else {
            setApplicationStatus('approved');
          }

          const isCurrentAdmin = data.role === 'admin' || data.role === 'super_admin' || data.role === 'editor';
          if (isSpecialAdmin && (!isCurrentAdmin || !data.isAuthorized)) {
            const finalRole = data.role === 'super_admin' ? 'super_admin' : 'admin';
            updateDoc(userRef, { role: finalRole, isAuthorized: true }).catch(() => {});
          } else if (!isSpecialAdmin && isCurrentAdmin && data.role !== 'editor') {
            updateDoc(userRef, { role: 'student', isAuthorized: true }).catch(() => {});
          }
        }
      }, (err) => {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      });

      // 2. Profile Logic
      const profileRef = doc(db, 'profiles', user.uid);
      const unsubProfile = onSnapshot(profileRef, (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const isComplete = !!(data.name && data.personalEmail && data.phoneNumber && data.role);
          setIsProfileComplete(isComplete);
        } else {
          setIsProfileComplete(false);
        }
      }, (err) => {
        handleFirestoreError(err, OperationType.GET, `profiles/${user.uid}`);
      });

      return () => {
        unsubUser();
        unsubProfile();
      };
    } else {
      setUserRole(null);
      setIsProfileComplete(true);
      setApplicationStatus(null);
    }
  }, [user, isAdminWhitelisted]);

  const isAdminRole = userRole === 'admin' || userRole === 'super_admin' || userRole === 'editor';

  useEffect(() => {
    if (!user) return;

    const handleOffline = () => {
      const userRef = doc(db, 'users', user.uid);
      updateDoc(userRef, { status: 'offline' }).catch(() => {});
    };

    window.addEventListener('beforeunload', handleOffline);
    return () => {
      window.removeEventListener('beforeunload', handleOffline);
      handleOffline();
    };
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const showcaseId = params.get('showcase');
    if (showcaseId) {
      setSelectedStudentId(showcaseId);
      setView('showcase');
      
      // Clear params to avoid sticky state
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleFeatureAccess = (targetView: typeof view, href?: string, portalMode?: typeof authPortalMode) => {
    if (!user) {
      if (portalMode) setAuthPortalMode(portalMode);
      setView('auth');
      return;
    }
    if (!isProfileComplete && targetView !== 'dashboard') {
      setView('dashboard');
      return;
    }
    if (href && href.startsWith('#')) {
      setView('landing');
      window.location.hash = href;
    } else {
      setView(targetView);
    }
  };

  return (
    <div className="min-h-screen font-sans bg-[#020617] text-slate-100 overflow-x-hidden w-full relative">
      <SessionMonitor />
      <SecurityLayer />

      <AnimatePresence>
        {showVerificationPopup && pendingUserRole && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <ProfessionalVerification 
              role={pendingUserRole}
              onComplete={() => setShowVerificationPopup(false)}
              onCancel={() => {
                setShowVerificationPopup(false);
                logout();
                setView('landing');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {authBlockingError && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-[#020617] flex items-center justify-center p-6 text-center"
          >
            <div className="max-w-md w-full space-y-8">
              <div className="w-24 h-24 rounded-[32px] bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mx-auto animate-pulse">
                <XCircle className="w-12 h-12" />
              </div>
              <div className="space-y-4">
                <h2 className="text-3xl font-black text-white tracking-tight font-display">Access Denied</h2>
                <div className="p-6 rounded-3xl bg-red-500/5 border border-red-500/10 text-red-200/70 text-sm leading-relaxed font-medium">
                  {authBlockingError}
                </div>
              </div>
              <button 
                onClick={() => {
                  setAuthBlockingError(null);
                  setView('landing');
                }}
                className="w-full py-4 rounded-2xl bg-white text-slate-900 font-bold hover:bg-slate-100 transition-all shadow-xl"
              >
                Return to Home
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {view === 'dashboard' && user ? (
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
              user={user}
              applicationStatus={applicationStatus}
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
            <nav className={`fixed top-9 w-full z-50 bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 py-3`}>
              <div className="max-w-7xl mx-auto px-4 md:px-6 flex justify-between items-center">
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
        ) : view === 'jobs' ? (
          <motion.div
            key="jobs"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen bg-[#020617]"
          >
            <nav className={`fixed top-9 w-full z-50 bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 py-3`}>
              <div className="max-w-7xl mx-auto px-4 md:px-6 flex justify-between items-center">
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
            <Jobs user={user} isProfileComplete={isProfileComplete} setView={setView} />
          </motion.div>
        ) : view === 'resume-checker' ? (
          <motion.div
            key="resume-checker"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen bg-[#020617]"
          >
            <nav className={`fixed top-9 w-full z-50 bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 py-3`}>
              <div className="max-w-7xl mx-auto px-4 md:px-6 flex justify-between items-center">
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
            <ResumeChecker 
              user={user} 
              isProfileComplete={isProfileComplete} 
              onShowAuth={() => setView('auth')} 
              onShowProfile={() => setView('dashboard')} 
            />
          </motion.div>
        ) : view === 'mentors' ? (
          <motion.div
            key="mentors"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen bg-[#020617]"
          >
            <nav className={`fixed top-9 w-full z-50 bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 py-3`}>
              <div className="max-w-7xl mx-auto px-4 md:px-6 flex justify-between items-center">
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
            <OurMentors onShowAuth={() => setView('auth')} />
          </motion.div>
        ) : view === 'apply' ? (
          <motion.div
            key="apply"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <ApplicationForm 
              onBack={() => setView('landing')} 
              onShowAuth={() => setView('auth')}
            />
          </motion.div>
        ) : view === 'auth' ? (
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <AuthPage 
              onBack={() => {
                setView('landing');
                setIsAdminAuthMode(false);
                setAuthPortalMode(undefined);
              }} 
              onSuccess={() => {
                if (isAdminAuthMode || authPortalMode === 'admin') {
                  setView('admin_portal');
                } else {
                  setView('landing');
                }
                setIsAdminAuthMode(false);
                setAuthPortalMode(undefined);
              }} 
              isAdminMode={isAdminAuthMode}
              portalMode={authPortalMode}
            />
          </motion.div>
        ) : view === 'admin_portal' ? (
          <motion.div
            key="admin_portal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <SuperAdminPortal />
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

      {/* Profile Incomplete Notice */}
      {user && !isProfileComplete && view === 'landing' && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-6">
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="p-5 rounded-[24px] bg-blue-600 text-white shadow-2xl shadow-blue-600/30 flex items-center justify-between gap-4 border border-white/20"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold">Complete your profile</p>
                <p className="text-[10px] text-white/70 font-medium tracking-wide uppercase">Unlock full access to Bridgelyn</p>
              </div>
            </div>
            <button 
              onClick={() => setView('dashboard')}
              className="px-4 py-2 rounded-xl bg-white text-blue-600 text-xs font-bold hover:bg-slate-100 transition-all flex items-center gap-1.5"
            >
              Go to Dashboard <ArrowRight className="w-3 h-3" />
            </button>
          </motion.div>
        </div>
      )}

      {/* Navigation */}
      <nav className={`fixed top-9 w-full z-40 transition-all duration-500 ${scrolled ? 'bg-[#020617]/80 backdrop-blur-xl border-b border-white/5 py-3' : 'bg-transparent py-4'}`}>
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex justify-between items-center">
          <div className="flex items-center gap-2 text-lg md:text-xl font-bold tracking-tight text-white font-display">
            <Globe className="w-5 h-5 md:w-6 md:h-6 text-blue-500" /> Bridgelyn
          </div>
          
          <div className="hidden lg:flex items-center gap-8">
            <button 
              onClick={() => handleFeatureAccess('mentors')}
              className="text-[10px] font-black text-blue-400 hover:text-blue-300 transition-colors uppercase tracking-[0.2em] flex items-center gap-2"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              Partner Network
            </button>
            {Object.entries(NAV_STRUCTURE).map(([category, items]) => (
              <div 
                key={category} 
                className="relative"
                onMouseEnter={() => setActiveMegaMenu(category)}
                onMouseLeave={() => setActiveMegaMenu(null)}
              >
                <button className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 hover:text-white transition-colors py-4 uppercase tracking-widest">
                  {category}
                  <ChevronDown className={`w-3 h-3 transition-transform duration-300 ${activeMegaMenu === category ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {activeMegaMenu === category && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-[500px] z-50"
                    >
                      <div className="bg-slate-900/95 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden p-6 grid grid-cols-2 gap-4">
                        {items.map((item) => {
                          const Icon = (LucideIcons as any)[item.icon] || LucideIcons.Circle;
                          return (
                            <button
                              key={item.label}
                              onClick={() => {
                                const viewMap: Record<string, any> = {
                                  'Eligibility': 'eligibility',
                                  'Jobs': 'jobs',
                                  'Resume Checker': 'resume-checker',
                                  'Apply': 'apply',
                                  'Mentors': 'mentors'
                                };
                                
                                if (viewMap[item.label]) {
                                  handleFeatureAccess(viewMap[item.label]);
                                } else if (item.href.startsWith('#')) {
                                  handleFeatureAccess('landing', item.href);
                                }
                                setActiveMegaMenu(null);
                              }}
                              className="flex items-start gap-4 p-4 rounded-2xl hover:bg-white/5 transition-all group/item text-left"
                            >
                              <div className="mt-1 w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 group-hover/item:text-blue-400 group-hover/item:bg-blue-500/10 transition-all">
                                <Icon className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-white group-hover/item:text-blue-400 transition-colors">
                                  {item.label}
                                </p>
                                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                                  {item.desc}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
            
            {user ? (
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setView('dashboard')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                >
                  <LayoutDashboard className="w-3 h-3 text-blue-400" />
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Dashboard</span>
                </button>
                <button 
                  onClick={logout}
                  className="p-2 rounded-full hover:bg-white/10 text-slate-400 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setView('auth')}
                className="px-4 py-1.5 rounded-full bg-white text-slate-900 text-[10px] font-bold hover:bg-slate-100 transition-all shadow-lg shadow-white/5 flex items-center gap-1.5 uppercase tracking-widest"
              >
                <LogIn className="w-3 h-3" /> Sign In
              </button>
            )}
          </div>

          <button className="lg:hidden text-white" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -20, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -20, height: 0 }}
              className="absolute top-full left-0 right-0 w-full bg-[#020617] border-b border-white/5 lg:hidden shadow-2xl z-50 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex flex-col p-6 gap-6">
                {Object.entries(NAV_STRUCTURE).map(([category, items]) => (
                  <div key={category} className="space-y-3">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">{category}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {items.map((item) => {
                        const Icon = (LucideIcons as any)[item.icon] || LucideIcons.Circle;
                        return (
                          <button 
                            key={item.label} 
                            onClick={() => {
                              const viewMap: Record<string, any> = {
                                'Eligibility': 'eligibility',
                                'Jobs': 'jobs',
                                'Resume Checker': 'resume-checker',
                                'Apply': 'apply',
                                'Mentors': 'mentors'
                              };

                              if (viewMap[item.label]) {
                                handleFeatureAccess(viewMap[item.label]);
                              } else if (item.href.startsWith('#')) {
                                handleFeatureAccess('landing', item.href);
                              }
                              setIsMenuOpen(false);
                            }}
                            className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 hover:bg-white/10 text-left border border-white/5 transition-all active:scale-95"
                          >
                            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 flex-shrink-0">
                              <Icon className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-white">{item.label}</p>
                              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">{item.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {user ? (
                  <>
                    <button 
                      onClick={() => { setView('dashboard'); setIsMenuOpen(false); }}
                      className="w-full py-4 rounded-2xl bg-blue-600/10 border border-blue-500/30 text-blue-400 font-bold flex items-center justify-center gap-3"
                    >
                      <LayoutDashboard className="w-5 h-5" /> My Dashboard
                    </button>
                    <button 
                      onClick={() => { logout(); setIsMenuOpen(false); }}
                      className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-slate-400 font-bold flex items-center justify-center gap-3"
                    >
                      <LogOut className="w-5 h-5" /> Logout
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={() => { setView('auth'); setIsMenuOpen(false); }}
                    className="w-full py-4 rounded-2xl bg-white text-slate-900 font-bold flex items-center justify-center gap-3"
                  >
                    <LogIn className="w-5 h-5" /> Sign In with Google
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-16 px-6 overflow-hidden">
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
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold tracking-widest uppercase border border-emerald-500/20">
                <Briefcase className="w-3 h-3" /> Live Job Feeds Active
              </span>
            </div>
            <motion.h1 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="text-3xl sm:text-7xl md:text-9xl font-bold text-white tracking-tight mb-8 leading-[1.1] md:leading-[1.05] font-display"
            >
              Connecting <span className="text-gradient-blue">Ambition</span> <br className="hidden sm:block" />
              with <span className="text-gradient-silver">Experience</span>
            </motion.h1>
            <p className="text-base md:text-2xl text-slate-400 max-w-3xl mx-auto mb-12 leading-relaxed font-medium px-4 md:px-0">
              A curated network connecting high-potential students with industry professionals — through trust, not noise.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 md:gap-6 px-6 sm:px-0">
              <button 
                onClick={() => handleFeatureAccess('apply')}
                className="w-full sm:w-auto px-8 md:px-10 py-4 md:py-5 rounded-2xl bg-blue-600 text-white font-bold text-lg md:text-xl hover:bg-blue-500 transition-all flex items-center justify-center gap-2 group shadow-2xl shadow-blue-500/20"
              >
                <LucideIcons.Activity className="w-6 h-6" /> Apply for Access
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button 
                onClick={() => handleFeatureAccess('jobs')}
                className="w-full sm:w-auto px-8 md:px-10 py-4 md:py-5 rounded-2xl bg-white/5 border border-white/10 text-white font-bold text-lg md:text-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2"
              >
                <Briefcase className="w-6 h-6 text-blue-400" /> Live Job Feeds
              </button>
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
              className="w-full h-[300px] md:h-[500px] object-cover rounded-[32px] md:rounded-[40px] shadow-2xl border border-white/5"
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

      {/* Navigation Map Section */}
      <NavigationMap onNavigate={handleFeatureAccess} />

      {/* Build Progress Section */}
      <BuildProgress />

      {/* Our Mentors Section */}
      <OurMentors onShowAuth={() => setView('auth')} />

      {/* Mentor Scrolling Section */}
      <MentorCarousel />
      
      {/* AI Live Network Section */}
      <LiveHighway />

      {/* Talent Recognition Hall of Fame */}
      <HallOfFame onAction={() => handleFeatureAccess('apply')} />

      {/* Professional Ecosystem Entry */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8">
            <motion.div 
               whileHover={{ y: -10 }}
               className="p-10 rounded-[48px] bg-indigo-600/10 border border-indigo-500/20 backdrop-blur-xl group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2" />
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 flex items-center justify-center mb-8 text-indigo-400">
                <UserCheck className="w-8 h-8" />
              </div>
              <h3 className="text-3xl font-bold text-white mb-4">Mentor Network</h3>
              <p className="text-slate-400 mb-8 leading-relaxed">Join our elite faculty of industry veterans. Share your expertise and shape the leaders of tomorrow.</p>
              <button 
                onClick={() => {
                  setAuthPortalMode('mentor');
                  setView('auth');
                }}
                className="px-8 py-4 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-500 transition-all flex items-center gap-2 group/btn"
              >
                Sign In as Mentor <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
              </button>
            </motion.div>

            <motion.div 
               whileHover={{ y: -10 }}
               className="p-10 rounded-[48px] bg-emerald-600/10 border border-emerald-500/20 backdrop-blur-xl group relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2" />
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 flex items-center justify-center mb-8 text-emerald-400">
                <Briefcase className="w-8 h-8" />
              </div>
              <h3 className="text-3xl font-bold text-white mb-4">Recruiter Portal</h3>
              <p className="text-slate-400 mb-8 leading-relaxed">Access verified, top-tier talent. Bridgelyn provides the most reliable pre-vetted talent pipeline in the industry.</p>
              <button 
                onClick={() => {
                  setAuthPortalMode('recruiter');
                  setView('auth');
                }}
                className="px-8 py-4 rounded-2xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 transition-all flex items-center gap-2 group/btn"
              >
                Talent Access <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Conferences Section */}
      <Conferences />

      {/* AI Features Section */}
      <AIGenerator />
      <MediaAnalysis />
      <LiveVoice />

      {/* New Sections */}
      <AssessmentCenter 
        user={user} 
        isProfileComplete={isProfileComplete} 
        onShowAuth={() => setView('auth')} 
        onShowProfile={() => setView('dashboard')} 
      />
      <FiresideChat />
      <EmotionalSupport 
        user={user} 
        isProfileComplete={isProfileComplete} 
        onShowAuth={() => setView('auth')} 
        onShowProfile={() => setView('dashboard')} 
      />
      <MentorNetwork onViewMentors={() => setView('mentors')} />
      <CommunityLinks />

      {/* The Problem Section */}
      <section id="problem" className="py-20 md:py-32 px-6 bg-slate-900/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 md:gap-24 items-center">
            <div className="order-2 lg:order-1">
              <img 
                src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=2070" 
                alt="Professional environment" 
                className="w-full h-[300px] md:h-[600px] object-cover rounded-[32px] md:rounded-[40px] shadow-2xl border border-white/5"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="order-1 lg:order-2">
              <h2 className="text-4xl md:text-6xl font-bold text-white mb-6 md:mb-10 tracking-tight leading-[1.1] font-display">
                Today, access is <br className="hidden md:block" />
                <span className="text-red-400">broken.</span>
              </h2>
              <div className="space-y-6 md:space-y-8">
                {[
                  { title: "The Noise", desc: "Professionals are overwhelmed by thousands of cold, generic messages." },
                  { title: "The Struggle", desc: "High-potential students get lost in the sea of average applications." },
                  { title: "The Gap", desc: "Real talent goes unnoticed because the bridge is too crowded." }
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 md:gap-6">
                    <div className="mt-1.5 w-6 h-6 rounded-full bg-red-500/10 flex items-center justify-center flex-shrink-0">
                      <X className="w-3 h-3 text-red-500" />
                    </div>
                    <div>
                      <h4 className="text-lg md:text-xl font-bold text-white mb-1 md:mb-2">{item.title}</h4>
                      <p className="text-base md:text-lg text-slate-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-10 md:mt-16 p-6 md:p-8 rounded-[24px] md:rounded-[32px] bg-white/5 border border-white/10 backdrop-blur-sm">
                <p className="text-xl md:text-2xl font-medium text-slate-200 italic leading-relaxed">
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

      {/* Bridgelyn Street Journey (Moved) */}
      <section id="journey">
        <BridgelynStreet onStart={() => handleFeatureAccess('apply')} />
      </section>

      {/* Audience Section */}
      <section id="audience" className="py-16 px-6 bg-blue-600 rounded-[40px] md:rounded-[60px] mx-4 md:mx-6 my-12 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-[400px] md:w-[800px] h-[400px] md:h-[800px] bg-white/10 rounded-full blur-[100px] md:blur-[150px] -z-10 translate-x-1/2 -translate-y-1/2" />
        
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-4xl md:text-6xl font-bold text-white mb-8 tracking-tight font-display">Built for the Ecosystem</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
            {AUDIENCE.map((group, i) => (
              <div key={i} className="p-8 md:p-10 rounded-[32px] md:rounded-[40px] bg-white/10 border border-white/20 backdrop-blur-md flex flex-col hover:bg-white/20 transition-all duration-500">
                <div className={`w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-white/20 flex items-center justify-center mb-8 md:mb-10`}>
                  <group.icon className={`w-7 h-7 md:w-8 md:h-8 text-white`} />
                </div>
                <h3 className="text-2xl md:text-3xl font-bold text-white mb-6 md:mb-8">{group.title}</h3>
                <div className="space-y-4 md:space-y-6 flex-grow">
                  {group.items.map((item, j) => (
                    <div key={j} className="flex items-center gap-3 md:gap-4">
                      <div className={`w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-white`} />
                      <p className="text-base md:text-lg text-white/90 font-medium">{item}</p>
                    </div>
                  ))}
                </div>
                <button className="mt-10 md:mt-12 group flex items-center gap-2 text-white font-bold hover:text-white/80 transition-colors">
                  Learn more <ArrowUpRight className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Disclaimer */}
      <PlatformDisclaimer />

      {/* Quota Exceeded Notification Overlay */}
      <AnimatePresence>
        {quotaExceededError && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 50 }}
            className="fixed bottom-24 left-6 right-6 md:left-auto md:right-8 md:w-[400px] bg-rose-500 text-white p-6 rounded-[32px] shadow-2xl z-[200] border border-white/20"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <LucideIcons.AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="font-bold text-lg">Daily Limit Reached</h3>
                <p className="text-xs text-rose-100 leading-relaxed font-medium">
                  {quotaExceededError}
                </p>
                <div className="pt-2">
                  <button 
                    onClick={() => setQuotaExceededError(null)}
                    className="px-4 py-2 bg-white text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-50 transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* About the Creator */}
      <AboutCreator />

      {/* Write to Us Section */}
      <section id="contact" className="py-16 px-4 md:px-6 bg-slate-900/30">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold mb-8">
            <Mail className="w-4 h-4" /> Write to Us
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-8 tracking-tight font-display">Get in Touch</h2>
          <p className="text-lg md:text-xl text-slate-400 mb-12 font-medium px-4 md:px-0">
            Have questions or want to collaborate? We'd love to hear from you.
          </p>
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 px-4 md:px-0">
            <button 
              onClick={() => setView('apply')}
              className="px-6 md:px-8 py-4 rounded-2xl bg-blue-600 text-white font-bold text-base md:text-lg hover:bg-blue-500 transition-all shadow-2xl shadow-blue-500/20 flex items-center gap-3 w-full md:w-auto justify-center"
            >
              <Send className="w-5 h-5" /> Start Application
            </button>
            <button 
              onClick={() => setIsContactModalOpen(true)}
              className="px-6 md:px-8 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold text-base md:text-lg hover:bg-white/10 transition-all flex items-center gap-3 w-full md:w-auto justify-center"
            >
              <Mail className="w-5 h-5" /> Send a Message
            </button>
          </div>
        </div>
      </section>

      {/* Support & Mentorship Section */}
      <section id="support" className="py-16 px-4 md:px-6">
        <div className="max-w-4xl mx-auto">
          <div className="p-8 md:p-12 rounded-[40px] md:rounded-[60px] bg-gradient-to-br from-blue-600/10 to-indigo-600/10 border border-white/10 backdrop-blur-xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.1),transparent_70%)]" />
            <div className="relative z-10 text-center space-y-6 md:space-y-8">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl md:rounded-3xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-2xl shadow-blue-600/20 group-hover:scale-110 transition-transform">
                <Mail className="w-8 h-8 md:w-10 md:h-10" />
              </div>
              <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight font-display">Support & Mentorship</h2>
              <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto font-medium px-4 md:px-0">
                We're here to help you navigate your career journey. Reach out for project guidance or direct mentorship.
              </p>
              
              <div className="grid md:grid-cols-2 gap-4 md:gap-6 pt-6 md:pt-8">
                <div className="p-6 rounded-[24px] md:rounded-[32px] bg-white/5 border border-white/10 hover:bg-white/10 transition-all group/card text-left">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Project Works & Guidance</h3>
                  <button 
                    onClick={() => setView('apply')}
                    className="text-base md:text-lg font-bold text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-2"
                  >
                    Apply as Student <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-xs text-slate-500 mt-2">Get project guidance and support.</p>
                </div>
                <div className="p-6 rounded-[24px] md:rounded-[32px] bg-white/5 border border-white/10 hover:bg-white/10 transition-all group/card text-left">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Direct Mentorship</h3>
                  <button 
                    onClick={() => setView('apply')}
                    className="text-base md:text-lg font-bold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-2"
                  >
                    Join as Mentor <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-xs text-slate-500 mt-2">Guide the next generation of talent.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 md:px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-10 md:gap-12">
            <div className="flex flex-col items-center md:items-start gap-4 md:gap-6">
              <div className="flex items-center gap-2 text-2xl md:text-3xl font-bold text-white font-display">
                <Globe className="w-8 h-8 md:w-10 md:h-10 text-blue-500" /> Bridgelyn
              </div>
              <p className="text-slate-500 text-xs md:text-sm font-medium text-center md:text-left">© 2026 Bridgelyn. Access isn’t given. It’s curated.</p>
            </div>
            
            <div className="flex gap-10 md:gap-16">
              <div className="flex flex-col gap-3 md:gap-4">
                <h5 className="text-white font-bold text-xs uppercase tracking-widest">Platform</h5>
                <a href="#problem" onClick={() => setView('landing')} className="text-slate-500 hover:text-white text-xs md:text-sm font-semibold">Problem</a>
                <a href="#solution" onClick={() => setView('landing')} className="text-slate-500 hover:text-white text-xs md:text-sm font-semibold">Solution</a>
                <button onClick={() => setView('apply')} className="text-slate-500 hover:text-white text-xs md:text-sm font-semibold text-left">Apply</button>
                <button onClick={() => setView('mentors')} className="text-slate-500 hover:text-white text-xs md:text-sm font-semibold text-left">Our Mentors</button>
                <button onClick={() => setView('eligibility')} className="text-slate-500 hover:text-white text-xs md:text-sm font-semibold text-left">Eligibility</button>
                <a href="#support" onClick={() => setView('landing')} className="text-slate-500 hover:text-white text-xs md:text-sm font-semibold text-left">Support</a>
              </div>
              <div className="flex flex-col gap-3 md:gap-4">
                <h5 className="text-white font-bold text-xs uppercase tracking-widest">Connect</h5>
                <a href="https://www.linkedin.com/in/jeril-joy-joseph/" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-blue-400 text-xs md:text-sm font-semibold flex items-center gap-2">
                  <Linkedin className="w-3.5 h-3.5 md:w-4 md:h-4" /> LinkedIn
                </a>
                <a href="https://github.com/JerilJoy1310" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-white text-xs md:text-sm font-semibold flex items-center gap-2">
                  <Github className="w-3.5 h-3.5 md:w-4 md:h-4" /> GitHub
                </a>
                <a href="https://jeriljoyjoseph.com/" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-emerald-400 text-xs md:text-sm font-semibold flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 md:w-4 md:h-4" /> Portfolio
                </a>
                <a href="mailto:jeriljoyjoseph2000@gmail.com" className="text-slate-500 hover:text-rose-400 text-xs md:text-sm font-semibold flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 md:w-4 md:h-4" /> Contact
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
      
      <ContactModal isOpen={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} />
    </div>
  );
}
