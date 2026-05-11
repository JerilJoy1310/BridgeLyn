import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Trophy, 
  TrendingUp, 
  Award,
  Crown,
  ChevronRight,
  ArrowRight,
  Star,
  Zap,
  Shield,
  UserCheck
} from 'lucide-react';
import { collection, query, orderBy, limit, onSnapshot, where } from 'firebase/firestore';
import { db } from '../firebase';

interface LeaderboardUser {
  id: string;
  name: string;
  photoURL?: string;
  xp: number;
  level: number;
  role: string;
}

export default function HallOfFame({ onAction }: { onAction: () => void }) {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // We only want to show students in the Hall of Fame
    const q = query(
      collection(db, 'gamification'), 
      where('role', '==', 'student'),
      orderBy('xp', 'desc'), 
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const topUsers = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || 'Anonymous User',
          xp: data.xp || 0,
          level: data.level || 1,
          role: data.role || 'student',
          photoURL: data.photoURL || '',
        };
      }) as LeaderboardUser[];
      setUsers(topUsers);
      setLoading(false);
    }, (err) => {
      console.error("Hall of Fame fetch error:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading && users.length === 0) return null;

  return (
    <section className="py-24 px-6 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-blue-600/5 rounded-full blur-[120px] -z-10" />
      
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12 mb-16">
          <div className="text-center lg:text-left space-y-6 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black uppercase tracking-[0.2em] animate-pulse">
              <Crown className="w-4 h-4 text-yellow-400" /> Professional Hall of Fame
            </div>
            <h2 className="text-4xl md:text-6xl font-bold text-white tracking-tight leading-none font-display">
              Elite Performance <br />
              <span className="text-gradient-blue">Recognition Table</span>
            </h2>
            <p className="text-lg text-slate-400 font-medium leading-relaxed">
              Meet the high-potential talent leading the Bridgelyn network. Achievement is quantified through real-world contributions and verified expertise.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
              <button 
                onClick={onAction}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all flex items-center justify-center gap-2 group shadow-xl shadow-blue-500/20"
              >
                Join the Elite <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-all" />
              </button>
              <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <Shield className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Verified Metrics</span>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-[600px] space-y-4">
            {users.map((user, index) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="relative group cursor-default"
              >
                <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-[28px] opacity-0 group-hover:opacity-20 blur-sm transition-all duration-500" />
                <div className="relative bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-[28px] p-4 flex items-center justify-between gap-4 group-hover:bg-slate-900/80 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-0.5 shadow-lg border border-white/5 group-hover:scale-110 transition-transform duration-500">
                        <img 
                          src={user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.id}`} 
                          alt={user.name} 
                          className="w-full h-full object-cover rounded-[14px]"
                        />
                      </div>
                      <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-lg flex items-center justify-center font-black text-[10px] shadow-xl border-2 border-[#0f172a] ${
                        index === 0 ? 'bg-yellow-400 text-yellow-950' : 
                        index === 1 ? 'bg-slate-300 text-slate-900' : 
                        index === 2 ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white'
                      }`}>
                        {index + 1}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-white uppercase tracking-tight group-hover:text-blue-400 transition-colors">{user.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Level {user.level} Citizen</span>
                        <div className="w-1 h-1 rounded-full bg-slate-700" />
                        <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">{user.xp.toLocaleString()} XP</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {user.level >= 8 && (
                      <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        <Star className="w-3 h-3 fill-indigo-400" />
                        <span className="text-[8px] font-black uppercase tracking-widest">Mentor Grade</span>
                      </div>
                    )}
                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-blue-600 transition-all">
                      <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-white" />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Level Path teaser */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-12">
          {[1, 2, 4, 8, 10].map((lvl) => (
            <div key={lvl} className="p-6 rounded-[32px] bg-white/5 border border-white/5 text-center space-y-3 group hover:bg-blue-600/10 hover:border-blue-500/30 transition-all duration-500">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto text-slate-500 group-hover:bg-blue-600 group-hover:text-white group-hover:scale-110 transition-all">
                {lvl === 1 ? <TrendingUp className="w-6 h-6" /> : 
                 lvl === 8 ? <UserCheck className="w-6 h-6" /> :
                 lvl === 10 ? <Trophy className="w-6 h-6" /> : <Zap className="w-6 h-6" />}
              </div>
              <div>
                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-blue-400 transition-colors">Tier {lvl}</div>
                <div className="text-sm font-bold text-white mt-1">
                  {lvl === 1 ? 'Explorer' : 
                   lvl === 8 ? 'Mentor Access' :
                   lvl === 10 ? 'Elite Legend' : `Level ${lvl} Lead`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

