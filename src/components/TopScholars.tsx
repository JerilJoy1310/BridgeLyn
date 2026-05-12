import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Star, 
  ArrowRight, 
  TrendingUp, 
  Gamepad2, 
  Target,
  Sparkles,
  Zap,
  Users
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';

interface Scholar {
  id: string;
  name: string;
  xp: number;
  level: number;
  photoURL: string;
  role: string;
  badges?: string[];
}

export default function TopScholars() {
  const [scholars, setScholars] = useState<Scholar[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'gamification'),
      orderBy('xp', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const topScholars = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Scholar[];
      setScholars(topScholars);
      setLoading(false);
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("Top Scholars snapshot failed due to quota limit.");
        // Fallback to empty list or static sample if needed, but for now we just stop loading
        setLoading(false);
      } else {
        handleFirestoreError(err, OperationType.LIST, 'gamification');
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) return null;
  if (scholars.length === 0) return null;

  return (
    <section id="leaderboard" className="py-24 px-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px] -z-10" />

      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16 space-y-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold"
          >
            <Trophy className="w-4 h-4" /> Global Hall of Fame
          </motion.div>
          <h2 className="text-4xl md:text-6xl font-bold text-white tracking-tight font-display">
            The Elite Scholars
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto font-medium text-lg">
            Recognizing the top performers bridge-building their way to excellence.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Main Leaderboard Table */}
          <div className="lg:col-span-8 order-2 lg:order-1">
            <div className="bg-white/5 border border-white/10 rounded-[40px] overflow-hidden backdrop-blur-xl shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 bg-white/5">
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-center w-20">Rank</th>
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest">Scholar</th>
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-center">Level</th>
                      <th className="px-8 py-6 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">XP Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scholars.map((scholar, index) => (
                      <motion.tr 
                        key={scholar.id}
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.1 }}
                        className="group border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="px-8 py-6 text-center">
                          <div className={`w-10 h-10 rounded-xl mx-auto flex items-center justify-center font-black text-lg ${
                            index === 0 ? 'bg-yellow-500/20 text-yellow-500 shadow-[0_0_20px_rgba(234,179,8,0.2)]' :
                            index === 1 ? 'bg-slate-300/20 text-slate-300' :
                            index === 2 ? 'bg-amber-700/20 text-amber-700' :
                            'bg-white/5 text-slate-400'
                          }`}>
                            {index + 1}
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                            <div className="relative">
                              <img 
                                src={scholar.photoURL || `https://ui-avatars.com/api/?name=${scholar.name}&background=random`} 
                                alt={scholar.name}
                                className="w-12 h-12 rounded-2xl object-cover ring-2 ring-white/10 group-hover:ring-blue-500/50 transition-all shadow-lg"
                                referrerPolicy="no-referrer"
                              />
                              {index === 0 && (
                                <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center border-4 border-[#020617]">
                                  <Star className="w-3 h-3 text-white fill-current" />
                                </div>
                              )}
                            </div>
                            <div>
                                <h4 className="font-bold text-white group-hover:text-blue-400 transition-colors">{scholar.name}</h4>
                                <p className="text-xs text-slate-500 font-medium capitalize">{scholar.role}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6 text-center">
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20">
                            <Zap className="w-3 h-3 text-blue-400" />
                            <span className="text-sm font-black text-blue-400">Lvl {scholar.level}</span>
                          </div>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <div className="flex flex-col items-end">
                            <span className="font-mono text-xl font-black text-white">{scholar.xp.toLocaleString()}</span>
                            <div className="w-24 h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                              <div 
                                className="h-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                                style={{ width: `${(scholar.xp % 1000) / 10}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-8 bg-blue-600/10 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
                    <TrendingUp className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h5 className="font-bold text-white">Join the Elite</h5>
                    <p className="text-sm text-slate-400">Build your profile, complete tasks, and climb the ranks.</p>
                  </div>
                </div>
                <button className="px-8 py-4 rounded-2xl bg-white text-slate-900 font-bold hover:bg-slate-100 transition-all flex items-center gap-3 group shadow-xl">
                  Get Started <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          </div>

          {/* Gamification Stats Sidebar */}
          <div className="lg:col-span-4 space-y-6 order-1 lg:order-2">
            <div className="p-8 rounded-[40px] bg-gradient-to-br from-indigo-600 to-blue-700 text-white shadow-2xl relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-125 transition-transform duration-700">
                 <Gamepad2 className="w-32 h-32" />
               </div>
               <div className="relative z-10 space-y-6">
                  <h3 className="text-2xl font-black tracking-tight leading-tight">Master the Journey</h3>
                  <p className="text-indigo-100 font-bold leading-relaxed">
                    Every interaction on Bridgelyn earns you XP. Unlock features and get noticed by industry leaders.
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4 pt-4">
                    <div className="p-4 rounded-3xl bg-white/10 backdrop-blur-sm border border-white/10">
                      <div className="text-2xl font-black mb-1">10k</div>
                      <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">Max XP</div>
                    </div>
                    <div className="p-4 rounded-3xl bg-white/10 backdrop-blur-sm border border-white/10">
                      <div className="text-2xl font-black mb-1">LVL 10</div>
                      <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">Max Level</div>
                    </div>
                  </div>
               </div>
            </div>

            <div className="p-8 rounded-[40px] bg-white/5 border border-white/10 backdrop-blur-xl space-y-6">
               <h4 className="flex items-center gap-2 font-bold text-white">
                 <Target className="w-5 h-5 text-blue-400" /> Milestone Rewards
               </h4>
               <div className="space-y-4">
                  {[
                    { level: 2, reward: "Profile Boost", xp: "1,000 XP" },
                    { level: 5, reward: "Expert Badge", xp: "4,000 XP" },
                    { level: 8, reward: "Mentor Status", xp: "7,000 XP" }
                  ].map((m, i) => (
                    <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 group hover:bg-white/10 transition-all">
                       <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-xs">
                             {m.level}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white">{m.reward}</div>
                            <div className="text-[10px] text-slate-500 font-bold uppercase">{m.xp}</div>
                          </div>
                       </div>
                       <Sparkles className="w-4 h-4 text-slate-600 group-hover:text-blue-400 transition-colors" />
                    </div>
                  ))}
               </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
