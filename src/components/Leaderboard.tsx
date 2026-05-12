import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  TrendingUp, 
  Users, 
  MapPin, 
  Search, 
  Filter,
  ChevronUp,
  Award,
  Star,
  Zap,
  Crown
} from 'lucide-react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

interface LeaderboardUser {
  id: string;
  name: string;
  photoURL?: string;
  xp: number;
  level: number;
  rank: number;
  role: string;
  college?: string;
  domain?: string;
  badges?: string[];
}

export default function Leaderboard() {
  const [timeframe, setTimeframe] = useState<'weekly' | 'monthly' | 'all-time'>('all-time');
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In a real app, you'd have different sub-collections or filtered queries for timeframe
    // For now, we fetch the top 20 across all time
    const q = timeframe === 'all-time' 
      ? query(collection(db, 'gamification'), orderBy('xp', 'desc'), limit(20))
      : query(collection(db, 'gamification'), orderBy('xp', 'desc'), limit(15)); // Mocking different timeframes

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const topUsers = snapshot.docs.map((doc, index) => {
        const data = doc.data();
        return {
          id: doc.id,
          rank: index + 1,
          name: data.name || 'Anonymous User',
          xp: data.xp || 0,
          level: data.level || 1,
          role: data.role || 'student',
          photoURL: data.photoURL || '',
          badges: data.badges || []
        };
      }) as LeaderboardUser[];
      setUsers(topUsers);
      setLoading(false);
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("Leaderboard snapshot failed due to quota. Showing fallback top performers.");
        setUsers([
          { id: 'f1', rank: 1, name: 'Arjun Mehta', xp: 9500, level: 10, role: 'student', domain: 'Full Stack Architecture' },
          { id: 'f2', rank: 2, name: 'Sara Khan', xp: 8200, level: 8, role: 'student', domain: 'Data Science' },
          { id: 'f3', rank: 3, name: 'Vikram Singh', xp: 7800, level: 7, role: 'student', domain: 'UI/UX Engineering' }
        ]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [timeframe]);

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="relative p-6 md:p-12 rounded-[32px] md:rounded-[50px] bg-gradient-to-br from-blue-600 to-indigo-900 overflow-hidden shadow-2xl shadow-blue-500/20">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="absolute top-[-20%] right-[-10%] w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-blue-400 rounded-full blur-[120px] opacity-20" />
        
        <div className="relative z-10 flex flex-col lg:flex-row items-center lg:items-end justify-between gap-8 md:gap-12 text-center lg:text-left">
          <div className="space-y-4 md:space-y-6 flex-1">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-md mx-auto lg:mx-0">
              <Crown className="w-3.5 h-3.5 md:w-4 md:h-4 text-yellow-400" /> Professional Elite
            </div>
            <h2 className="text-3xl md:text-5xl lg:text-7xl font-bold text-white font-display tracking-tight leading-none">
              Talent <br /> <span className="text-blue-200">Leaderboard</span>
            </h2>
            <div className="flex flex-wrap justify-center lg:justify-start gap-4">
              <div className="px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md text-white">
                <div className="text-[8px] md:text-[10px] uppercase font-bold text-blue-200 mb-1">Global Active</div>
                <div className="text-xl md:text-2xl font-bold">128,402</div>
              </div>
              <div className="px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md text-white">
                <div className="text-[8px] md:text-[10px] uppercase font-bold text-blue-200 mb-1">XP Distributed</div>
                <div className="text-xl md:text-2xl font-bold">2.4M</div>
              </div>
            </div>
          </div>

          {/* Top 3 Podium Cards */}
          <div className="flex items-end justify-center gap-3 md:gap-6 pt-8 md:pt-0">
            {users.slice(0, 3).map((user, i) => (
              <motion.div 
                key={user.id}
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`flex flex-col items-center space-y-2 md:space-y-4 ${i === 0 ? 'pb-6 md:pb-8' : ''}`}
              >
                <div className="relative">
                  <div className={`w-14 h-14 md:w-20 md:h-20 lg:w-24 lg:h-24 rounded-2xl md:rounded-[32px] border-2 md:border-4 p-1 overflow-hidden transition-all ${
                    i === 0 ? 'border-yellow-400 scale-110 shadow-lg shadow-yellow-400/50' : 
                    i === 1 ? 'border-slate-300' : 'border-amber-600'
                  }`}>
                    <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} alt={user.name} className="w-full h-full object-cover rounded-xl md:rounded-[25px]" />
                  </div>
                  <div className={`absolute -bottom-2 md:-bottom-3 left-1/2 -translate-x-1/2 w-6 h-6 md:w-8 md:h-8 rounded md:rounded-lg flex items-center justify-center font-bold text-white shadow-xl text-[10px] md:text-sm ${
                    i === 0 ? 'bg-yellow-400 text-yellow-950' : i === 1 ? 'bg-slate-300 text-slate-900' : 'bg-amber-600 text-white'
                  }`}>
                    {i + 1}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] md:text-sm font-bold text-white max-w-[80px] truncate">{user.name.split(' ')[0]}</div>
                  <div className="text-[8px] md:text-[10px] font-bold text-blue-200">{user.xp} XP</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 gap-1 overflow-x-auto no-scrollbar max-w-full">
          {(['weekly', 'monthly', 'all-time'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTimeframe(t)}
              className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                timeframe === t ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input 
            type="text" 
            placeholder="Search by name, college or domain..."
            className="w-full pl-12 pr-6 py-3.5 rounded-2xl bg-white/5 border border-white/10 text-white text-sm outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white/5 rounded-[24px] md:rounded-[40px] border border-white/10 overflow-hidden backdrop-blur-xl">
        <div className="p-4 md:p-10 space-y-4">
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-white/5 pb-4">
            <div className="col-span-1">Rank</div>
            <div className="col-span-5">Candidate</div>
            <div className="col-span-2 text-center text-blue-400">Progression</div>
            <div className="col-span-2 text-center">Score</div>
            <div className="col-span-2 text-right">Badge</div>
          </div>

          <div className="space-y-4 pt-4">
            {users.map((user, index) => (
              <motion.div 
                key={user.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="grid grid-cols-12 gap-2 md:gap-4 items-center p-3 md:p-4 rounded-2xl md:rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all group"
              >
                <div className="col-span-2 md:col-span-1 flex items-center justify-center">
                  {index < 3 ? (
                    <Trophy className={`w-4 h-4 md:w-5 md:h-5 ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-slate-300' : 'text-amber-600'}`} />
                  ) : (
                    <span className="text-xs md:text-sm font-bold text-slate-500">{index + 1}</span>
                  )}
                </div>
                <div className="col-span-10 md:col-span-5 flex items-center gap-3 md:gap-4">
                  <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl overflow-hidden bg-white/10 flex-shrink-0">
                    <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} alt={user.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 pr-2">
                    <h4 className="text-xs md:text-sm font-bold text-white group-hover:text-blue-400 transition-colors uppercase tracking-tight truncate">{user.name}</h4>
                    <p className="text-[8px] md:text-[10px] text-slate-500 font-medium truncate">Level {user.level} {user.domain || 'Core Professional'}</p>
                  </div>
                </div>
                <div className="col-span-6 md:col-span-2 md:flex flex-col items-center gap-2 hidden lg:flex">
                  <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600" style={{ width: user.level >= 10 && user.xp >= 10000 ? '100%' : `${(user.xp % 1000) / 10}%` }} />
                  </div>
                  <span className="text-[8px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1">
                    <TrendingUp className="w-2.5 h-2.5" /> High Performance
                  </span>
                </div>
                <div className="col-span-4 md:col-span-2 text-center md:block hidden">
                  <div className="text-xs md:text-sm font-bold text-white">{user.xp.toLocaleString()}</div>
                  <div className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">XP points</div>
                </div>
                <div className="col-span-2 md:col-span-2 flex justify-end gap-1 md:gap-1.5 flex-wrap">
                  {user.badges && user.badges.slice(0, 2).map((badgeId) => (
                    <div key={badgeId} className="p-1 md:p-1.5 rounded-lg bg-blue-600/10 text-blue-400 border border-blue-500/20" title={badgeId}>
                      <Award className="w-3 md:w-3.5 h-3 md:h-3.5" />
                    </div>
                  ))}
                  {(!user.badges || user.badges.length === 0) && (
                    <div className="p-1 md:p-1.5 rounded-lg bg-white/5 text-slate-700 border border-white/5 opacity-50">
                      <Award className="w-3 md:w-3.5 h-3 md:h-3.5" />
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
