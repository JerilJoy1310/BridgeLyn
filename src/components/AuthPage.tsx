import { motion } from 'motion/react';
import { 
  Globe, 
  LogIn, 
  ShieldCheck, 
  Activity, 
  Users,
  ArrowLeft,
  Loader2,
  AlertCircle,
  GraduationCap,
  UserCheck,
  Briefcase
} from 'lucide-react';
import { signInWithGoogle, auth, db } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

interface AuthPageProps {
  onBack: () => void;
  onSuccess: () => void;
}

export default function AuthPage({ onBack, onSuccess }: AuthPageProps) {
  const [user, loading] = useAuthState(auth);
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'student' | 'mentor' | 'recruiter' | 'admin' | null>(null);

  useEffect(() => {
    const checkUserRoleAndProceed = async () => {
      if (user && !isSigningIn) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          const pendingRole = localStorage.getItem('pending_role');
          
          if (userDoc.exists()) {
            const data = userDoc.data();
            const existingRole = data.role;
            const userEmail = user.email?.toLowerCase();
            const isSpecialAdmin = userEmail === 'jeriljoyjoseph2000@gmail.com' || 
                                  userEmail === 'vuegenixtech@gmail.com' || 
                                  userEmail === 'adminbridgelyn@gmail.com';

            // Strict role lock - Allow admins to bypass
            if (!isSpecialAdmin && pendingRole && existingRole && existingRole !== pendingRole) {
              setError(`ACCESS BLOCKED: This account is already registered as a ${existingRole.toUpperCase()}. To prevent identity fragmentation, you cannot sign in as a ${pendingRole.toUpperCase()} with this email. Please use your existing dashboard.`);
              await auth.signOut();
              localStorage.removeItem('pending_role');
              return;
            }
          }
          
          localStorage.removeItem('pending_role');
          onSuccess();
        } catch (err: any) {
          console.error("Auth verification error:", err);
          setError("Failed to verify account permissions.");
          await auth.signOut();
        }
      }
    };

    checkUserRoleAndProceed();
  }, [user, onSuccess, isSigningIn]);

  const handleGoogleSignIn = async () => {
    if (!selectedRole) {
      setError("Please select your role first to personalize your experience.");
      return;
    }
    setError(null);
    setIsSigningIn(true);
    try {
      localStorage.setItem('pending_role', selectedRole);
      await signInWithGoogle();
    } catch (err: any) {
      console.error("Sign in error:", err);
      setError(err.message || "Failed to sign in with Google. Please try again.");
      localStorage.removeItem('pending_role');
    } finally {
      setIsSigningIn(false);
    }
  };

  const roles = [
    { id: 'student', title: 'Student', icon: GraduationCap, desc: 'Seeking mentorship & growth' },
    { id: 'mentor', title: 'Mentor', icon: UserCheck, desc: 'Industry expert & guide' },
    { id: 'recruiter', title: 'Recruiter', icon: Briefcase, desc: 'Finding high-potential talent' },
    { id: 'admin', title: 'Admin', icon: ShieldCheck, desc: 'Authorized Staff Only' }
  ];

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-800/10 blur-[120px] rounded-full" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl w-full space-y-8 relative z-10"
      >
        <div className="text-center space-y-4">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors mx-auto font-bold text-sm uppercase tracking-widest mb-8"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </button>
          
          <div className="flex items-center justify-center gap-3 text-3xl font-bold text-white font-display mb-2">
            <Globe className="w-10 h-10 text-blue-500" /> Bridgelyn
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">Identity Verification</h1>
          <p className="text-zinc-400">Select your persona within the Bridgelyn ecosystem.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {roles.map((role) => (
              <button 
                key={role.id}
                onClick={() => setSelectedRole(role.id as any)}
                className={`p-6 rounded-[32px] border-2 transition-all text-left space-y-4 relative overflow-hidden ${
                  selectedRole === role.id 
                    ? 'bg-blue-600/10 border-blue-500 shadow-2xl shadow-blue-500/20' 
                    : 'bg-white/5 border-white/10 hover:border-white/20'
                }`}
              >
                {role.id === 'admin' && (
                  <div className="absolute top-4 right-4 px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[8px] font-black uppercase tracking-widest">
                    Authorized Staff Only
                  </div>
                )}
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  selectedRole === role.id ? (role.id === 'admin' ? 'bg-purple-500 text-white' : 'bg-blue-500 text-white') : 'bg-slate-800 text-slate-400'
                }`}>
                  <role.icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-white font-bold">{role.title}</h3>
                  <p className="text-zinc-500 text-[10px] leading-relaxed">{role.desc}</p>
                </div>
              </button>
          ))}
        </div>

        <div className="bg-white/5 border border-white/10 p-8 rounded-[40px] backdrop-blur-xl relative overflow-hidden shadow-2xl">
          <div className="relative z-10 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 border-b border-white/5 pb-8">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-blue-400" />
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Verified</span>
              </div>
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 text-indigo-400" />
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Direct Access</span>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    localStorage.clear();
                    window.location.reload();
                  }}
                  className="flex items-center gap-3 hover:text-white transition-colors"
                  title="Force clear session and reload"
                >
                  <Loader2 className="w-5 h-5 text-emerald-400" />
                  <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Refresh Auth</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {error && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold space-y-3 animate-shake">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <p>{error}</p>
                  </div>
                  {error.includes('auth/unauthorized-domain') || error.includes('not authorized for Google Sign-in') ? (
                    <div className="mt-2 p-3 bg-red-500/5 rounded-xl text-[10px] font-medium text-red-300/70 border border-red-500/10 leading-relaxed">
                      <p className="font-bold mb-1 uppercase tracking-wider text-red-400">Action Required:</p>
                      <p>This domain needs to be whitelisted in your Firebase Console:</p>
                      <ul className="list-disc list-inside mt-1 space-y-1">
                        <li>Go to Firebase Console API & Services</li>
                        <li>Authentication {" > "} Settings {" > "} Authorized Domains</li>
                        <li>Add: <span className="text-white bg-white/10 px-1 rounded">{window.location.hostname}</span></li>
                      </ul>
                    </div>
                  ) : null}
                </div>
              )}
              
              <button 
                onClick={handleGoogleSignIn}
                disabled={loading || isSigningIn}
                className="w-full py-5 rounded-2xl bg-white text-slate-900 font-black text-sm uppercase tracking-widest hover:bg-slate-100 transition-all flex items-center justify-center gap-3 shadow-xl disabled:opacity-50"
              >
                {loading || isSigningIn ? (
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                ) : (
                  <>
                    <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                    Continue to {selectedRole || 'Dashboard'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-zinc-500 text-xs px-8 leading-relaxed max-w-md mx-auto">
          Secure identity federation powered by Google Cloud Platform. 
          Bridgelyn adheres to strict PII isolation standards.
        </p>
      </motion.div>
    </div>
  );
}
