import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Newspaper, 
  Briefcase, 
  Globe, 
  Trophy, 
  ArrowUpRight, 
  RefreshCw, 
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Sparkles
} from 'lucide-react';

import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Notification, NotificationType } from './Notification';
import { SUCCESS_STORIES, MOCK_JOBS, MOCK_EVENTS } from '../constants';
import * as aiService from '../services/aiService';

type FeedType = 'achievements' | 'jobs' | 'events';

const LiveHighway: React.FC = () => {
  const [activeTab, setActiveTab] = useState<FeedType>('achievements');
  const [manualAchievements, setManualAchievements] = useState<aiService.Achievement[]>([]);
  const [feeds, setFeeds] = useState<Record<FeedType, any[]>>({
    achievements: [],
    jobs: [],
    events: []
  });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Record<FeedType, Date | null>>({
    achievements: null,
    jobs: null,
    events: null
  });
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  // Sync manual achievements
  useEffect(() => {
    const fetchManualAchievements = async () => {
      try {
        const q = query(collection(db, 'manual_achievements'), orderBy('createdAt', 'desc'), limit(20));
        const snap = await getDocs(q);
        setManualAchievements(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as aiService.Achievement)));
      } catch (err: any) {
        if (err.message?.toLowerCase().includes('quota exceeded') || err.message?.toLowerCase().includes('resource-exhausted')) {
          console.warn("Manual achievements fetch failed due to quota. Using empty list.");
          setManualAchievements([]);
        } else {
          handleFirestoreError(err, OperationType.GET, 'manual_achievements');
        }
      }
    };
    fetchManualAchievements();
  }, []);

  const fetchFeed = async (type: FeedType, force = false) => {
    // If not forced and we already have data, don't refetch
    if (!force && feeds[type].length > 0) return;

    if (force) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      let AIresult: any[] = [];
      
      if (type === 'achievements') {
        AIresult = await aiService.fetchLiveAchievements();
      } else if (type === 'events') {
        AIresult = await aiService.fetchLiveEvents();
      } else if (type === 'jobs') {
        AIresult = await aiService.fetchLiveJobs();
      }
      
      let finalData = Array.isArray(AIresult) && AIresult.length > 0 ? AIresult : null;

      if (!finalData) {
        if (type === 'achievements') finalData = SUCCESS_STORIES;
        else if (type === 'jobs') finalData = MOCK_JOBS;
        else if (type === 'events') finalData = MOCK_EVENTS;
      }
      
      if (type === 'achievements' && finalData) {
        finalData = [...manualAchievements, ...finalData];
      }
      
      setFeeds(prev => ({ ...prev, [type]: finalData || [] }));
      setLastUpdated(prev => ({ ...prev, [type]: new Date() }));
    } catch (err) {
      console.error('Failed to fetch feed:', err);
      
      // Final fallback if data is still empty
      if (feeds[type].length === 0) {
        let fallbackData: any[] = [];
        if (type === 'achievements') fallbackData = [...manualAchievements, ...SUCCESS_STORIES];
        else if (type === 'jobs') fallbackData = MOCK_JOBS;
        else if (type === 'events') fallbackData = MOCK_EVENTS;
        setFeeds(prev => ({ ...prev, [type]: fallbackData }));
      }
    } finally {
      if (force) {
        setIsRefreshing(false);
        setNotification({ message: `Feed synchronized with latest data`, type: 'success' });
      } else {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchFeed(activeTab);
  }, [activeTab, manualAchievements.length]);

  const handleRefresh = () => {
    fetchFeed(activeTab, true);
  };

  const data = feeds[activeTab];
  const tabLastUpdated = lastUpdated[activeTab];

  const tabs = [
    { id: 'achievements', label: 'News Room', icon: Trophy, color: 'text-amber-400', bg: 'bg-amber-400/10' },
    { id: 'jobs', label: 'Job Feeds', icon: Briefcase, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { id: 'events', label: 'Global Events', icon: Globe, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  ];

  return (
    <section id="live-highway" className="py-24 bg-[#020617] border-y border-white/5 relative">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black uppercase tracking-widest mb-4">
              <Sparkles className="w-3 h-3" />
              AI-Powered Live Network
            </div>
            <h2 className="text-4xl md:text-6xl font-black text-white tracking-tight leading-none mb-4">
              Live <span className="text-blue-500">Highway</span>
            </h2>
            <p className="text-slate-500 max-w-xl font-medium">
              Real-time updates fetched directly from the global tech landscape, optimized curiosity, and verified student achievements.
              {tabLastUpdated && (
                <span className="block mt-2 text-[10px] text-blue-500/50 uppercase tracking-widest">
                  Last Updated: {tabLastUpdated.toLocaleTimeString()}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-white/5 border border-white/5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as FeedType)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  activeTab === tab.id 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                    : 'text-slate-500 hover:text-white hover:bg-white/5'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
            <button 
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`p-2.5 rounded-xl bg-white/5 border border-white/5 text-slate-500 hover:text-white transition-all ${isRefreshing ? 'animate-spin' : ''}`}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative min-h-[500px]">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
                  <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Scanning Network...</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {data.map((item, idx) => (
                  <FeedCard key={idx} type={activeTab} item={item} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

const FeedCard = ({ type, item }: { type: FeedType, item: any }) => {
  if (type === 'achievements') {
    const achievement = item as aiService.Achievement;
    return (
      <div className="group p-8 rounded-[40px] bg-white/5 border border-white/10 hover:border-amber-500/30 transition-all flex flex-col">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">{achievement.field}</p>
            <h4 className="text-white font-bold leading-tight">{achievement.author}</h4>
          </div>
        </div>
        <h3 className="text-xl font-bold text-white mb-4 group-hover:text-amber-400 transition-colors line-clamp-2">
          {achievement.title}
        </h3>
        <p className="text-slate-400 text-sm leading-relaxed line-clamp-3 mb-8 italic">
          "{achievement.content}"
        </p>
        <div className="mt-auto pt-6 border-t border-white/5 flex items-center justify-between">
          <a 
            href={achievement.link} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="flex items-center gap-2 text-xs font-black text-slate-500 hover:text-white uppercase tracking-widest transition-colors"
          >
            Source <ExternalLink className="w-3 h-3" />
          </a>
          <div className="flex items-center gap-2 text-amber-500/40">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
      </div>
    );
  }

  if (type === 'jobs') {
    const job = item as aiService.Job;
    return (
      <div className="group p-8 rounded-[40px] bg-white/5 border border-white/10 hover:border-blue-500/30 transition-all flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <div className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest">
            {job.experience}
          </div>
          <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{job.location}</p>
        </div>
        <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-blue-400 transition-colors">
          {job.title}
        </h3>
        <p className="text-blue-500 font-bold text-sm mb-4 uppercase tracking-tight">{job.company}</p>
        <p className="text-slate-400 text-sm leading-relaxed line-clamp-3 mb-8">
          {job.description}
        </p>
        <div className="mt-auto pt-6 border-t border-white/5">
          <a 
            href={job.link}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl bg-blue-600 text-white font-black uppercase text-xs tracking-widest hover:bg-blue-500 shadow-xl transition-all"
          >
            Apply Now <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    );
  }

  const event = item as aiService.TechEvent;
  return (
    <div className="group p-8 rounded-[40px] bg-white/5 border border-white/10 hover:border-emerald-500/30 transition-all flex flex-col">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
          <Globe className="w-6 h-6" />
        </div>
        <div>
          <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">{event.date}</p>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-tight">{event.location}</p>
        </div>
      </div>
      <h3 className="text-xl font-bold text-white mb-4 group-hover:text-emerald-400 transition-colors">
        {event.name}
      </h3>
      <p className="text-slate-400 text-sm leading-relaxed line-clamp-3 mb-8">
        {event.description}
      </p>
      <div className="mt-auto pt-6 border-t border-white/5 flex items-center justify-between">
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">By {event.organizer}</span>
        <a 
          href={event.link} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="p-3 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-500 transition-all"
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};

export default LiveHighway;
