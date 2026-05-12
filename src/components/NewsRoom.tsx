import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SUCCESS_STORIES } from '../constants';
import { Newspaper, Quote, TrendingUp, X, ArrowRight, Loader2, Sparkles, Share2, Heart } from 'lucide-react';
import * as aiService from '../services/aiService';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';

const NewsRoom: React.FC = () => {
  const [selectedStory, setSelectedStory] = useState<any | null>(null);
  const [liveStories, setLiveStories] = useState<any[]>([]);
  const [manualStories, setManualStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Fetch Manual News from Firestore
    const q = query(collection(db, 'manual_achievements'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setManualStories(data);
    }, (err) => {
      if (err.message.toLowerCase().includes('quota exceeded') || err.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("Manual achievements snapshot failed due to quota. NewsRoom will use fallback data.");
        setManualStories([]);
      }
    });

    // 2. Fetch AI News
    const fetchLiveNews = async () => {
      try {
        const data = await aiService.fetchLiveAchievements();
        if (data && data.length > 0) {
          setLiveStories(data);
        }
      } catch (err) {
        console.error("Failed to fetch live achievements:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLiveNews();
    return () => unsub();
  }, []);

  const storiesToDisplay = [...manualStories, ...liveStories];
  const finalStories = storiesToDisplay.length > 0 ? storiesToDisplay : SUCCESS_STORIES;

  return (
    <section id="newsroom" className="py-24 bg-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-sm font-medium mb-4">
              <TrendingUp className="w-4 h-4" />
              Live Success Feed (AI Powered)
            </div>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 tracking-tight">
              Bridgelyn <span className="text-blue-500">Newsroom</span>
            </h2>
            <p className="text-zinc-400 font-medium">
              Real-time automatic updates of student achievements across India, fetched from global news sources and verified by Gemini AI.
            </p>
          </div>
          <div className="flex items-center gap-3">
             <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold text-slate-400 tracking-wider flex items-center gap-1.5">
                   <Sparkles className="w-3 h-3 text-blue-400" /> Automatic Sync Active
                </span>
             </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
             <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
             <p className="text-slate-500 font-black uppercase text-[10px] tracking-widest animate-pulse">Fetching global student headlines...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {finalStories.map((story, index) => (
              <motion.div
                key={story.id || index}
                initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="group relative overflow-hidden rounded-3xl bg-zinc-900/50 border border-zinc-800 hover:border-blue-500/50 transition-all cursor-pointer"
                onClick={() => setSelectedStory(story)}
              >
                <div className="flex flex-col lg:flex-row h-full">
                  <div className="lg:w-2/5 relative h-48 lg:h-auto overflow-hidden">
                    <img
                      src={story.image || "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400&h=400&fit=crop"}
                      alt={story.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent lg:hidden" />
                  </div>
                  <div className="p-8 lg:w-3/5 flex flex-col">
                    <div className="flex items-center gap-2 text-blue-400 text-xs font-bold uppercase tracking-wider mb-3">
                      <span>{story.field}</span>
                      <span className="w-1 h-1 rounded-full bg-zinc-700" />
                      <span>Live Update</span>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-4 group-hover:text-blue-400 transition-colors line-clamp-2">
                      {story.title}
                    </h3>
                    <div className="relative mb-6 flex-grow">
                      <Quote className="absolute -left-2 -top-2 w-8 h-8 text-zinc-800 -z-10" />
                      <p className="text-zinc-400 italic leading-relaxed line-clamp-3 text-sm">
                        "{story.content}"
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-auto">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-white font-bold text-xs">
                          {story.author?.[0] || 'S'}
                        </div>
                        <div>
                          <p className="text-white font-semibold text-xs">{story.author}</p>
                          <p className="text-zinc-500 text-[10px]">Student Achiever</p>
                        </div>
                      </div>
                      <div className="text-blue-400 group-hover:translate-x-1 transition-transform">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Story Modal */}
      <AnimatePresence>
        {selectedStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
            onClick={() => setSelectedStory(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-3xl bg-zinc-900 border border-zinc-800 rounded-[40px] overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative h-64 md:h-80">
                <img
                  src={selectedStory.image}
                  alt={selectedStory.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                <button 
                  onClick={() => setSelectedStory(null)}
                  className="absolute top-6 right-6 p-2 rounded-full bg-black/50 text-white hover:bg-black transition-colors backdrop-blur-md"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-8 md:p-12 -mt-12 relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold uppercase tracking-widest mb-6">
                  {selectedStory.field} Success Story
                </div>
                <h3 className="text-3xl md:text-4xl font-bold text-white mb-6 leading-tight">
                  {selectedStory.title}
                </h3>
                <div className="flex items-center gap-4 mb-8 p-4 rounded-2xl bg-white/5 border border-white/5">
                  <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xl">
                    {selectedStory.author[0]}
                  </div>
                  <div>
                    <p className="text-white font-bold">{selectedStory.author}</p>
                    <p className="text-zinc-500 text-sm">Featured Success Story</p>
                  </div>
                </div>
                <div className="prose prose-invert max-w-none">
                  <p className="text-zinc-300 text-lg leading-relaxed mb-6">
                    {selectedStory.fullStory || selectedStory.content}
                  </p>
                  <p className="text-zinc-400 leading-relaxed">
                    "The journey wasn't easy, but having a community like Bridgelyn made all the difference. The direct access to mentors who have already walked the path I wanted to take was invaluable. They didn't just give me advice; they gave me a roadmap."
                  </p>
                </div>
                <div className="mt-10 pt-8 border-t border-zinc-800 flex justify-between items-center">
                  <div className="flex gap-4">
                    <button className="p-2 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white transition-colors">
                      <Share2 className="w-5 h-5" />
                    </button>
                    <button className="p-2 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white transition-colors">
                      <Heart className="w-5 h-5" />
                    </button>
                  </div>
                  <button 
                    onClick={() => setSelectedStory(null)}
                    className="px-8 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
                  >
                    Close Story
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default NewsRoom;
