import { motion } from 'motion/react';
import { 
  Globe, 
  LogIn, 
  ShieldCheck, 
  Activity, 
  Users,
  ArrowLeft,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { signInWithGoogle, auth } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useEffect, useState } from 'react';

interface AuthPageProps {
  onBack: () => void;
  onSuccess: () => void;
}

export default function AuthPage({ onBack, onSuccess }: AuthPageProps) {
  const [user, loading] = useAuthState(auth);
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    if (user) {
      onSuccess();
    }
  }, [user, onSuccess]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error("Sign in error:", err);
      setError(err.message || "Failed to sign in with Google. Please try again.");
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-8 relative z-10"
      >
        <div className="text-center space-y-4">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors mx-auto font-bold text-sm uppercase tracking-widest mb-8"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </button>
          
          <div className="flex items-center justify-center gap-3 text-3xl font-bold text-white font-display mb-2">
            <Globe className="w-10 h-10 text-blue-500" /> Bridgelyn
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">Create your account</h1>
          <p className="text-slate-400">Join the curated network of high-potential talent and industry experts.</p>
        </div>

        <div className="bg-white/5 border border-white/10 p-8 rounded-[40px] backdrop-blur-xl space-y-8 shadow-2xl">
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h3 className="text-white font-bold">Verified Network</h3>
                <p className="text-slate-500 text-sm">Every profile is curated to maintain high standards.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-white font-bold">Direct Access</h3>
                <p className="text-slate-500 text-sm">Connect with mentors and talent without the noise.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-white font-bold">Collaborative Ecosystem</h3>
                <p className="text-slate-500 text-sm">Build projects together and grow your career.</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4">
            {error && (
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold flex items-center gap-3 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}
            <button 
              onClick={handleGoogleSignIn}
              disabled={loading || isSigningIn}
              className="w-full py-4 rounded-2xl bg-white text-slate-900 font-bold text-lg hover:bg-slate-100 transition-all flex items-center justify-center gap-3 shadow-xl shadow-white/5 disabled:opacity-50"
            >
              {loading || isSigningIn ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <>
                  <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                  Continue with Google
                </>
              )}
            </button>
            <p className="text-center text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              Secure authentication via Google
            </p>
          </div>
        </div>

        <p className="text-center text-slate-500 text-xs px-8 leading-relaxed">
          By continuing, you agree to Bridgelyn's <span className="text-slate-400 font-bold">Terms of Service</span> and <span className="text-slate-400 font-bold">Privacy Policy</span>.
        </p>
      </motion.div>
    </div>
  );
}
