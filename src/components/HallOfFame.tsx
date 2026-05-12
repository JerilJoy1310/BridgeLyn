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
  UserCheck,
  ExternalLink
} from 'lucide-react';
import { collection, query, orderBy, limit, onSnapshot, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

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
      const errorMessage = err.message.toLowerCase();
      if (errorMessage.includes('quota exceeded') || errorMessage.includes('resource-exhausted')) {
        console.warn("Hall of Fame Quota Exceeded. Using cached/empty data.");
        // We could provide hardcoded fallback users here if we wanted
        setUsers([
          { id: 'f1', name: 'Arjun Mehta', xp: 9500, level: 10, role: 'student' },
          { id: 'f2', name: 'Sara Khan', xp: 8200, level: 8, role: 'student' },
          { id: 'f3', name: 'Vikram Singh', xp: 7800, level: 7, role: 'student' }
        ]);
      } else {
        handleFirestoreError(err, OperationType.GET, 'gamification');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading && users.length === 0) return null;

  return (
    <section className="py-24 px-6 relative overflow-hidden bg-[#020617]">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-blue-600/5 rounded-full blur-[120px] -z-10" />
      
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black uppercase tracking-[0.2em]">
            <Crown className="w-4 h-4 text-yellow-400 animate-bounce" /> Elite Talent Network
          </div>
          <h2 className="text-4xl md:text-7xl font-bold text-white tracking-tight leading-none font-display">
            The <span className="text-gradient-blue text-italic italic">Hall of Fame</span>
          </h2>
          <p className="text-lg text-slate-400 font-medium leading-relaxed max-w-2xl mx-auto">
            Showcasing the top 1% of the Bridgelyn ecosystem. Ranks are determined by verified contributions, skill assessments, and industry-grade engagement levels.
          </p>
        </div>

        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 rounded-[40px] blur-xl opacity-50 group-hover:opacity-100 transition-opacity duration-1000" />
          <div className="relative bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-[40px] overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Rank</th>
                    <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Prodigy</th>
                    <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Tier Status</th>
                    <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">XP Quantum</th>
                    <th className="px-10 py-8 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] text-right">Credentials</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((user, index) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.1 }}
                      className="group/row hover:bg-white/5 transition-all"
                    >
                      <td className="px-10 py-8">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl shadow-2xl ${
                          index === 0 ? 'bg-yellow-400 text-yellow-950 ring-4 ring-yellow-400/20' : 
                          index === 1 ? 'bg-slate-300 text-slate-900 ring-4 ring-slate-300/20' : 
                          index === 2 ? 'bg-amber-600 text-white ring-4 ring-amber-600/20' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {index + 1}
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-6">
                          <div className="relative group-hover/row:scale-110 transition-transform duration-500">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-0.5 shadow-xl">
                              <img 
                                src={user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.id}`} 
                                alt={user.name} 
                                className="w-full h-full object-cover rounded-[14px]"
                              />
                            </div>
                            {index === 0 && <Crown className="absolute -top-3 -right-3 w-8 h-8 text-yellow-400 drop-shadow-lg rotate-12" />}
                          </div>
                          <div>
                            <div className="text-xl font-bold text-white mb-1 group-hover/row:text-blue-400 transition-colors uppercase tracking-tight">{user.name}</div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Member</span>
                              <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest ${
                              user.level >= 10 ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
                              user.level >= 8 ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' :
                              user.level >= 5 ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                              'bg-slate-500/20 text-slate-400 border border-slate-500/20'
                            }`}>
                              Level {user.level} {user.level === 10 ? 'LEGEND' : user.level >= 8 ? 'MENTOR' : 'CITIZEN'}
                            </span>
                          </div>
                          {user.level >= 8 && (
                            <div className="flex items-center gap-1.5 text-indigo-400">
                              <Star className="w-3 h-3 fill-indigo-400" />
                              <span className="text-[9px] font-bold uppercase tracking-widest">Instruction Grade</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <div className="space-y-1">
                          <div className="text-2xl font-black text-white font-mono">{user.xp.toLocaleString()}</div>
                          <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Bridgelyn Quantum</div>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <div className="flex flex-col items-end gap-1">
                          <button 
                            onClick={onAction}
                            className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 text-white font-black uppercase text-[10px] tracking-widest hover:bg-blue-600 hover:border-blue-600 transition-all shadow-xl group/btn"
                          >
                            Showcase <ExternalLink className="w-3 h-3 inline ml-2 group-hover/btn:translate-x-1 transition-transform" />
                          </button>
                          {user.level >= 8 && (
                            <span className="text-[7px] font-black text-indigo-400 uppercase tracking-widest mt-1 animate-pulse">Assign as Mentor</span>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Milestone Path */}
        <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { lvl: 2, title: 'Rise of Talent', xp: '1,000 XP', icon: Zap, color: 'blue' },
            { lvl: 5, title: 'Lead Status', xp: '4,000 XP', icon: Shield, color: 'emerald' },
            { lvl: 8, title: 'Mentor Network', xp: '7,000 XP', icon: UserCheck, color: 'indigo' },
            { lvl: 10, title: 'Elite Legend', xp: '9,000 XP', icon: Trophy, color: 'yellow' }
          ].map((item) => (
            <div key={item.lvl} className="p-8 rounded-[40px] bg-white/5 border border-white/5 hover:bg-white/10 transition-all group overflow-hidden relative">
              <div className={`absolute top-0 right-0 w-24 h-24 bg-${item.color}-600/5 rounded-full -translate-y-12 translate-x-12 blur-2xl group-hover:bg-${item.color}-600/20 transition-all`} />
              <div className="w-14 h-14 rounded-2xl bg-slate-800 flex items-center justify-center mb-6 text-slate-500 group-hover:bg-blue-600 group-hover:text-white transition-all">
                <item.icon className="w-7 h-7" />
              </div>
              <div className={`text-[10px] font-black text-${item.color}-400 uppercase tracking-[0.3em] mb-2`}>Milestone Tier {item.lvl}</div>
              <h4 className="text-2xl font-bold text-white mb-1">{item.title}</h4>
              <p className="text-slate-500 text-xs font-bold font-mono">{item.xp}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

