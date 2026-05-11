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
  Briefcase,
  Lock
} from 'lucide-react';
import { signInWithGoogle, signInWithEmail, signUpWithEmail, auth, db } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

interface AuthPageProps {
  onBack: () => void;
  onSuccess: () => void;
  isAdminMode?: boolean;
}

export default function AuthPage({ onBack, onSuccess, isAdminMode = false }: AuthPageProps) {
  const [user, loading] = useAuthState(auth);
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'student' | 'mentor' | 'recruiter' | 'admin' | null>(isAdminMode ? 'admin' : null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  useEffect(() => {
    if (isAdminMode) {
      setSelectedRole('admin');
    }
  }, [isAdminMode]);

  useEffect(() => {
    const checkUserRoleAndProceed = async () => {
      if (user && !isSigningIn) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          const pendingRole = localStorage.getItem('pending_role');
          
          if (userDoc.exists()) {
            const existingRole = userDoc.data().role;
            // Strict role lock with Super Admin exception
            if (pendingRole && existingRole && existingRole !== pendingRole) {
              const isSuperAdminSwitch = existingRole === 'super_admin' && pendingRole === 'admin';
              
              if (!isSuperAdminSwitch) {
                setError(`ACCESS BLOCKED: This account is already registered as a ${existingRole.toUpperCase()}. To prevent identity fragmentation, you cannot sign in as a ${pendingRole.toUpperCase()} with this email. Please use your existing dashboard.`);
                await auth.signOut();
                localStorage.removeItem('pending_role');
                return;
              }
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
      const userResult = await signInWithGoogle();
      if (!userResult) {
        throw new Error("Sign-in completed but no user data was returned.");
      }
      setIsSigningIn(false); // Success, allow useEffect to proceed
    } catch (err: any) {
      console.error("Sign in error:", err);
      let msg = err.message || "Failed to sign in. Please try again.";
      if (msg.includes("popup-blocked")) {
        msg = "SIGN-IN BLOCKED: Your browser blocked the login popup. Please click 'Always allow popups' in your address bar and try again.";
      }
      setError(msg);
      localStorage.removeItem('pending_role');
      setIsSigningIn(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setError(null);
    setIsSigningIn(true);
    try {
      localStorage.setItem('pending_role', 'admin');
      const userResult = authMode === 'login' 
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password);
        
      if (!userResult) {
        throw new Error("Authentication failed.");
      }
      setIsSigningIn(false);
    } catch (err: any) {
      setError(err.message);
      setIsSigningIn(false);
    }
  };

  const roles = [
    { id: 'student', title: 'Student', icon: GraduationCap, desc: 'Seeking mentorship & growth' },
    { id: 'mentor', title: 'Mentor', icon: UserCheck, desc: 'Industry expert & guide' },
    { id: 'recruiter', title: 'Recruiter', icon: Briefcase, desc: 'Finding high-potential talent' }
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
            <ArrowLeft className="w-4 h-4" /> {isAdminMode ? 'Exit Terminal' : 'Back to Home'}
          </button>
          
          <div className="flex items-center justify-center gap-3 text-3xl font-bold text-white font-display mb-2">
            <Globe className="w-10 h-10 text-blue-500" /> Bridgelyn
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">
            {isAdminMode ? 'Governance Terminal' : 'Identity Verification'}
          </h1>
          <p className="text-zinc-400">
            {isAdminMode ? 'Authorized personnel access only. Every action is logged.' : 'Select your persona within the Bridgelyn ecosystem.'}
          </p>
        </div>

        {!isAdminMode && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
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
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    selectedRole === role.id ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-400'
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
        )}

        {isAdminMode && (
           <div className="flex items-center justify-center mb-8">
             <div className="px-6 py-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-purple-500 flex items-center justify-center text-white">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">SuperAdmin Interface</h3>
                  <p className="text-purple-400 text-[8px] font-black uppercase tracking-widest">Level 5 Security Clearance</p>
                </div>
             </div>
           </div>
        )}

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
                <Users className="w-5 h-5 text-emerald-400" />
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Collaborative</span>
              </div>
            </div>

            <div className="space-y-4">
              {error && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold flex items-center gap-3 animate-shake">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
              
              {selectedRole === 'admin' ? (
                <form onSubmit={handleEmailAuth} className="space-y-4">
                  <div className="flex p-1 bg-white/5 rounded-xl mb-4">
                    <button 
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${authMode === 'login' ? 'bg-purple-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Login
                    </button>
                    <button 
                      type="button"
                      onClick={() => setAuthMode('signup')}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${authMode === 'signup' ? 'bg-purple-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Initialize Account
                    </button>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2">Official Email</label>
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-purple-500/50"
                      placeholder="admin@bridgelyn.com"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2">Key Clearance</label>
                    <input 
                      type="password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-white outline-none focus:ring-2 focus:ring-purple-500/50"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                  <button 
                    type="submit"
                    disabled={loading || isSigningIn}
                    className="w-full py-5 rounded-2xl bg-purple-600 text-white font-black text-sm uppercase tracking-widest hover:bg-purple-500 transition-all flex items-center justify-center gap-3 shadow-xl disabled:opacity-50"
                  >
                    {loading || isSigningIn ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <>
                        <Lock className="w-5 h-5" />
                        {authMode === 'login' ? 'Authorize Session' : 'Create Admin Account'}
                      </>
                    )}
                  </button>
                  <p className="text-[10px] text-center text-zinc-500 uppercase tracking-[0.2em] font-bold py-2">— OR —</p>
                  <button 
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={loading || isSigningIn}
                    className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold text-xs uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-3"
                  >
                    <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="Google" />
                    Sign in with Google
                  </button>
                </form>
              ) : (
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
              )}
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
