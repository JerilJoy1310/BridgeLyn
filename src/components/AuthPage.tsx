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
import { signInWithGoogle, signInWithEmail, signUpWithEmail, auth, db, logUserSessionEntry } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useEffect, useState } from 'react';
import { doc, getDoc, setDoc, serverTimestamp, getDocFromCache } from 'firebase/firestore';

interface AuthPageProps {
  onBack: () => void;
  onSuccess: (u?: any) => void;
  isAdminMode?: boolean;
  portalMode?: 'student' | 'mentor' | 'recruiter' | 'admin';
}

export default function AuthPage({ onBack, onSuccess, isAdminMode = false, portalMode }: AuthPageProps) {
  const [user, loading] = useAuthState(auth);
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'student' | 'mentor' | 'recruiter' | 'admin' | null>(
    portalMode || (isAdminMode ? 'admin' : 'student')
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  useEffect(() => {
    if (isAdminMode) {
      setSelectedRole('admin');
    } else if (portalMode) {
      setSelectedRole(portalMode);
    }
  }, [isAdminMode, portalMode]);

  useEffect(() => {
    const checkUserRoleAndProceed = async () => {
      if (user && !isSigningIn) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          let userDoc;
          try {
            userDoc = await getDoc(userDocRef);
          } catch (err: any) {
            const isOffline = err.message?.toLowerCase().includes('offline') || err.code === 'unavailable';
            if (isOffline) {
              console.warn("Auth check: Firestore is offline, attempting cached user lookup.");
              try {
                userDoc = await getDocFromCache(userDocRef);
              } catch (cacheErr) {
                console.warn("No cached user doc found:", cacheErr);
                const cachedUserStr = localStorage.getItem('last_user_data');
                const cachedUser = cachedUserStr ? JSON.parse(cachedUserStr) : null;
                userDoc = {
                  exists: () => !!cachedUser,
                  data: () => cachedUser || { role: portalMode || selectedRole || 'student' }
                };
              }
            } else {
              throw err;
            }
          }

          const pendingRole = localStorage.getItem('pending_role') || portalMode || selectedRole;
          const userEmail = user.email?.toLowerCase();
          
          // CRITICAL: Special Portal Whitelist Checks
          if (userEmail) {
            const isDemoBypass = userEmail.endsWith('-demo@bridgelyn.com');
            if (pendingRole === 'mentor') {
              let mentorDocExists = isDemoBypass;
              if (!mentorDocExists) {
                try {
                  const mentorDoc = await getDoc(doc(db, 'authorized_mentors', userEmail));
                  mentorDocExists = mentorDoc.exists();
                } catch (err: any) {
                  const isOffline = err.message?.toLowerCase().includes('offline') || err.code === 'unavailable';
                  if (isOffline) {
                    try {
                      const cacheDoc = await getDocFromCache(doc(db, 'authorized_mentors', userEmail));
                      mentorDocExists = cacheDoc.exists();
                    } catch {
                      mentorDocExists = localStorage.getItem('is_mentor_authorized') === 'true';
                    }
                  } else {
                    throw err;
                  }
                }
              }

              if (!mentorDocExists) {
                setError(`AUTHORIZATION DENIED: Your email (${userEmail}) has not been whitelisted by a SuperAdmin. Please contact support or the SuperAdmin to register your mentor account.`);
                await auth.signOut();
                localStorage.removeItem('pending_role');
                return;
              }
            } else if (pendingRole === 'recruiter') {
              let recruiterDocExists = isDemoBypass;
              if (!recruiterDocExists) {
                try {
                  const recruiterDoc = await getDoc(doc(db, 'authorized_recruiters', userEmail));
                  recruiterDocExists = recruiterDoc.exists();
                } catch (err: any) {
                  const isOffline = err.message?.toLowerCase().includes('offline') || err.code === 'unavailable';
                  if (isOffline) {
                    try {
                      const cacheDoc = await getDocFromCache(doc(db, 'authorized_recruiters', userEmail));
                      recruiterDocExists = cacheDoc.exists();
                    } catch {
                      recruiterDocExists = localStorage.getItem('is_recruiter_authorized') === 'true';
                    }
                  } else {
                    throw err;
                  }
                }
              }

              if (!recruiterDocExists) {
                setError(`AUTHORIZATION DENIED: Partner access restricted. The email ${userEmail} is not in our authorized recruiter database. Please coordinate with Bridgelyn partnership team.`);
                await auth.signOut();
                localStorage.removeItem('pending_role');
                return;
              }
            } else if (pendingRole === 'admin') {
              let adminDocExists = isDemoBypass;
              if (!adminDocExists) {
                try {
                  const adminDoc = await getDoc(doc(db, 'authorized_admins', userEmail));
                  adminDocExists = adminDoc.exists();
                } catch (err: any) {
                  const isOffline = err.message?.toLowerCase().includes('offline') || err.code === 'unavailable';
                  if (isOffline) {
                    try {
                      const cacheDoc = await getDocFromCache(doc(db, 'authorized_admins', userEmail));
                      adminDocExists = cacheDoc.exists();
                    } catch {
                      adminDocExists = localStorage.getItem('is_admin_whitelisted') === 'true';
                    }
                  } else {
                    throw err;
                  }
                }
              }

              if (!adminDocExists) {
                 // Check if it's j@g.com (SuperAdmin bootstrap)
                 if (userEmail !== 'jeriljoyjoseph2000@gmail.com') {
                    setError(`ACCESS DENIED: Administrative terminal requires pre-authorization. Contact the system owner.`);
                    await auth.signOut();
                    localStorage.removeItem('pending_role');
                    return;
                 }
              }
            }
          }

          const finalRole = userDoc.exists() ? userDoc.data().role : (pendingRole || 'student');

          if (userDoc.exists()) {
            const existingRole = userDoc.data().role;
            // Strict role lock with Super Admin exception
            if (pendingRole && existingRole && existingRole !== pendingRole) {
              const isSuperAdminSwitch = existingRole === 'super_admin' && pendingRole === 'admin';
              const isGeneralLogin = !portalMode && !isAdminMode;
              
              if (!isSuperAdminSwitch && !isGeneralLogin) {
                setError(`ACCESS BLOCKED: This account is already registered as a ${existingRole.toUpperCase()}. To prevent identity fragmentation, you cannot sign in as a ${pendingRole.toUpperCase()} with this email.`);
                await auth.signOut();
                localStorage.removeItem('pending_role');
                return;
              }
            }
          } else if (userEmail) {
            // New User: Create profile with determined role
            try {
              await setDoc(userDocRef, {
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                role: finalRole,
                createdAt: serverTimestamp(),
                lastActive: serverTimestamp()
              }, { merge: true });
            } catch (setErr: any) {
              const isOffline = setErr.message?.toLowerCase().includes('offline') || setErr.code === 'unavailable';
              if (isOffline) {
                console.warn("User profile created offline, will sync with server when network is available.");
              } else {
                throw setErr;
              }
            }
          }

          // Sync identity to Google Cloud SQL PostgreSQL backend
          try {
            const [firstName, ...lastNameParts] = (user.displayName || '').split(' ');
            const lastName = lastNameParts.join(' ');
            await fetch('/api/postgres/users/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                uid: user.uid,
                email: user.email,
                role: finalRole,
                firstName: firstName || null,
                lastName: lastName || null
              })
            });
          } catch (pgErr) {
            console.error("Non-blocking PG Sync error:", pgErr);
          }
          
          try {
            await logUserSessionEntry(user, finalRole);
          } catch (sessionErr) {
            console.error("Non-blocking session entry logging error:", sessionErr);
          }

          localStorage.removeItem('pending_role');
          onSuccess(user);
        } catch (err: any) {
          console.error("Auth verification error:", err);
          const isQuota = err.message?.toLowerCase().includes('quota exceeded') || err.message?.toLowerCase().includes('resource-exhausted');
          setError(isQuota ? "SIGN-IN SUSPENDED: Database quota exceeded for today. Access will be restored automatically. Please contact the administrator if this persists." : "Failed to verify account permissions.");
          await auth.signOut();
        }
      }
    };

    checkUserRoleAndProceed();
  }, [user, onSuccess, isSigningIn, portalMode]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSigningIn(true);
    try {
      if (selectedRole) {
        localStorage.setItem('pending_role', selectedRole);
      }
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

  const handleSandboxBypass = async (role: 'student' | 'mentor' | 'recruiter' | 'admin') => {
    setError(null);
    setIsSigningIn(true);
    const bypassEmail = `${role}-demo@bridgelyn.com`;
    const bypassPass = 'password123';
    try {
      localStorage.setItem('pending_role', role);
      let userResult;
      try {
        userResult = await signInWithEmail(bypassEmail, bypassPass);
      } catch (signInErr: any) {
        userResult = await signUpWithEmail(bypassEmail, bypassPass);
        if (auth.currentUser) {
          const { updateProfile } = await import('firebase/auth');
          const formattedRole = role.charAt(0).toUpperCase() + role.slice(1);
          await updateProfile(auth.currentUser, {
            displayName: `${formattedRole} Demo User`
          });
        }
      }
      setIsSigningIn(false);
    } catch (err: any) {
      console.error("Sandbox login failed:", err);
      setError(err.message || "Failed to start Sandbox bypass session.");
      localStorage.removeItem('pending_role');
      setIsSigningIn(false);
    }
  };

  const roles = [
    { id: 'student', title: 'Student', icon: GraduationCap, desc: 'Seeking mentorship & growth' }
  ];

  const portalConfigs = {
    mentor: { title: 'Mentor Network', icon: UserCheck, desc: 'Authorized Faculty Access', color: 'indigo' },
    recruiter: { title: 'Recruiter Portal', icon: Briefcase, desc: 'Partner Access Terminal', color: 'emerald' },
    admin: { title: 'Governance Terminal', icon: Lock, desc: 'Authorized Personnel Only', color: 'purple' },
    student: { title: 'Student Portal', icon: GraduationCap, desc: 'Identity Verification', color: 'blue' }
  };

  const config = portalMode ? portalConfigs[portalMode] : (isAdminMode ? portalConfigs.admin : null);

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Glows */}
      <div className={`absolute top-[-10%] left-[-10%] w-[40%] h-[40%] blur-[120px] rounded-full ${
        config?.color === 'emerald' ? 'bg-emerald-600/10' : 
        config?.color === 'indigo' ? 'bg-indigo-600/10' : 'bg-blue-600/10'
      }`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] blur-[120px] rounded-full ${
        config?.color === 'emerald' ? 'bg-emerald-800/10' : 
        config?.color === 'indigo' ? 'bg-indigo-800/10' : 'bg-blue-800/10'
      }`} />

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
          <h1 className="text-5xl md:text-7xl font-bold text-white tracking-tighter">
            {config ? config.title : 'Identity Verification'}
          </h1>
          <p className="text-zinc-500 text-lg md:text-xl font-medium max-w-2xl mx-auto">
            {config ? config.desc : 'Select your professional persona within the Bridgelyn ecosystem.'}
          </p>
        </div>

        {(!isAdminMode && !portalMode) && (
          <div className="flex justify-center mb-12">
            {roles.map((role) => (
                <button 
                  key={role.id}
                  onClick={() => setSelectedRole(role.id as any)}
                  className={`p-10 rounded-[48px] border-2 transition-all text-center space-y-6 relative overflow-hidden max-w-sm w-full group ${
                    selectedRole === role.id 
                      ? 'bg-blue-600/10 border-blue-500 shadow-2xl shadow-blue-500/40 scale-105' 
                      : 'bg-white/5 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className={`w-24 h-24 rounded-[32px] flex items-center justify-center mx-auto transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 ${
                    selectedRole === role.id ? 'bg-blue-500 text-white shadow-2xl shadow-blue-500/50' : 'bg-slate-800 text-slate-400'
                  }`}>
                    <role.icon className="w-12 h-12" />
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold text-white mb-2">{role.title}</h3>
                    <p className="text-zinc-400 font-medium">{role.desc}</p>
                  </div>
                  {selectedRole === role.id && (
                    <motion.div 
                      layoutId="activeRoleGlow"
                      className="absolute -inset-1 opacity-20 blur-3xl -z-10 bg-blue-500"
                    />
                  )}
                </button>
            ))}
          </div>
        )}

        {(isAdminMode || (portalMode && portalMode !== 'student')) && config && (
           <div className="flex items-center justify-center mb-8">
             <div className={`px-8 py-4 rounded-[32px] border flex items-center gap-6 backdrop-blur-xl ${
               config.color === 'emerald' ? 'bg-emerald-500/10 border-emerald-500/20' :
               config.color === 'indigo' ? 'bg-indigo-500/10 border-indigo-500/20' :
               'bg-purple-500/10 border-purple-500/20'
             }`}>
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-2xl ${
                  config.color === 'emerald' ? 'bg-emerald-500 shadow-emerald-500/30' :
                  config.color === 'indigo' ? 'bg-indigo-500 shadow-indigo-500/30' :
                  'bg-purple-500 shadow-purple-500/30'
                }`}>
                  <config.icon className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-xl">{config.title}</h3>
                  <p className={`${
                    config.color === 'emerald' ? 'text-emerald-400' :
                    config.color === 'indigo' ? 'text-indigo-400' :
                    'text-purple-400'
                  } text-[9px] font-black uppercase tracking-[0.2em]`}>Whitelisted Nodes Only</p>
                </div>
             </div>
           </div>
        )}

        <div className="max-w-2xl mx-auto w-full">
          <div className="bg-white/5 border border-white/10 p-10 rounded-[56px] backdrop-blur-2xl relative overflow-hidden shadow-2xl">
            <div className="relative z-10 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 border-b border-white/5 pb-8">
                <div className="flex flex-col items-center gap-2 text-center">
                  <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <span className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Verified Access</span>
                </div>
                <div className="flex flex-col items-center gap-2 text-center border-x border-white/5">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                    <Activity className="w-6 h-6" />
                  </div>
                  <span className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Direct Access</span>
                </div>
                <div className="flex flex-col items-center gap-2 text-center">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                    <Users className="w-6 h-6" />
                  </div>
                  <span className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Partner Ready</span>
                </div>
              </div>

              <div className="space-y-6">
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

                  <div className="pt-6 border-t border-white/5 space-y-3">
                    <div className="flex flex-col gap-1 text-center">
                      <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">⚡ Sandbox Bypass Backdoor</span>
                      <p className="text-[9px] text-zinc-500 max-w-sm mx-auto leading-relaxed">
                        Popups blocked in the inline frame? Click below to bypass auth instantly!
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSandboxBypass('student')}
                        disabled={loading || isSigningIn}
                        className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors"
                      >
                        Demo Student
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSandboxBypass('mentor')}
                        disabled={loading || isSigningIn}
                        className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors"
                      >
                        Demo Mentor
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSandboxBypass('recruiter')}
                        disabled={loading || isSigningIn}
                        className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors"
                      >
                        Demo Partner
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSandboxBypass('admin')}
                        disabled={loading || isSigningIn}
                        className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors"
                      >
                        Demo Admin
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <button 
                    onClick={handleGoogleSignIn}
                    disabled={loading || isSigningIn}
                    className={`w-full py-5 rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-3 shadow-xl disabled:opacity-50 ${
                      config?.color === 'emerald' ? 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-500/20' :
                      config?.color === 'indigo' ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-500/20' :
                      config?.color === 'purple' ? 'bg-purple-600 text-white hover:bg-purple-500 shadow-purple-500/20' :
                      'bg-white text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {loading || isSigningIn ? (
                      <Loader2 className={`w-6 h-6 animate-spin ${config?.color ? 'text-white' : 'text-blue-600'}`} />
                    ) : (
                      <>
                        <img src="https://www.google.com/favicon.ico" className="w-4 h-4 brightness-110" alt="Google" />
                        Continue as {config ? config.title.replace('Portal', '').replace('Network', '') : 'User'}
                      </>
                    )}
                  </button>

                  <div className="pt-6 border-t border-white/5 space-y-3">
                    <div className="flex flex-col gap-1 text-center">
                      <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">⚡ Sandbox Bypass Backdoor</span>
                      <p className="text-[9px] text-zinc-500 max-w-sm mx-auto leading-relaxed">
                        Popups blocked in the inline frame? Click below to bypass auth instantly!
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSandboxBypass('student')}
                        disabled={loading || isSigningIn}
                        className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors"
                      >
                        Demo Student
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSandboxBypass('mentor')}
                        disabled={loading || isSigningIn}
                        className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors"
                      >
                        Demo Mentor
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSandboxBypass('recruiter')}
                        disabled={loading || isSigningIn}
                        className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors"
                      >
                        Demo Partner
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSandboxBypass('admin')}
                        disabled={loading || isSigningIn}
                        className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors"
                      >
                        Demo Admin
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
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
