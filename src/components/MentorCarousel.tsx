import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { collection, onSnapshot, query, limit, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Linkedin, ExternalLink } from 'lucide-react';

interface Mentor {
  id: string;
  name: string;
  title: string;
  description: string;
  image: string;
  linkedin?: string;
  company?: string;
}

export default function MentorCarousel() {
  const [mentors, setMentors] = useState<Mentor[]>([]);

  useEffect(() => {
    let fallbackUnsub: (() => void) | null = null;
    const q = query(
      collection(db, 'mentors'), 
      orderBy('rank', 'asc'),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const mentorList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mentor));
        setMentors(mentorList);
      },
      (err) => {
        const errorMsg = err.message.toLowerCase();
        if (errorMsg.includes('quota exceeded') || errorMsg.includes('resource-exhausted')) {
          console.warn("MentorCarousel: Quota exceeded, skipping real-time updates.");
          return;
        }
        console.warn("Ordered fetch failed for carousel, trying fallback:", err);
        // Fallback for indexing issues
        fallbackUnsub = onSnapshot(collection(db, 'mentors'), (snap) => {
          const mentorList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mentor));
          setMentors(mentorList.sort((a: any, b: any) => {
            const ra = a.rank === 0 || a.rank === undefined ? 999999 : a.rank;
            const rb = b.rank === 0 || b.rank === undefined ? 999999 : b.rank;
            return ra - rb;
          }).slice(0, 20));
        }, (err2) => {
          console.warn("Fallback onSnapshot failed in MentorCarousel:", err2);
        });
      }
    );
    return () => {
      unsub();
      if (fallbackUnsub) {
        fallbackUnsub();
      }
    };
  }, []);

  if (mentors.length === 0) return null;

  return (
    <section className="py-24 bg-[#020617] overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 mb-12 text-center md:text-left">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="inline-block px-4 py-1 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4 border border-blue-500/20">
              Industry Experts
            </span>
            <h2 className="text-4xl md:text-6xl font-black text-white tracking-tight font-display">
              Our <span className="text-gradient-blue">Global</span> Mentors
            </h2>
          </div>
          <p className="text-slate-500 max-w-md text-sm font-medium leading-relaxed">
            The world's leading engineers, designers, and entrepreneurs providing direct access to the next generation of talent.
          </p>
        </div>
      </div>

      <div className="relative group">
        {/* Gradients to fade edges */}
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-[#020617] via-[#020617]/50 to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[#020617] via-[#020617]/50 to-transparent z-10 pointer-events-none" />

        <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory px-6 md:px-[calc((100vw-1100px)/2)] lg:px-[calc((100vw-1280px)/2)] gap-6 py-10">
          {mentors.map((mentor, idx) => (
            <motion.div 
              key={mentor.id}
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-[320px] md:w-[450px] flex-shrink-0 group/card relative snap-start"
            >
                <div className="p-8 rounded-[40px] bg-white/5 border border-white/10 h-full backdrop-blur-xl hover:bg-white/10 hover:border-blue-500/30 transition-all duration-500 group-hover/card:-translate-y-2">
                  <div className="flex items-center gap-6 mb-6">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-3xl overflow-hidden bg-slate-900 border border-white/10 group-hover/card:scale-105 transition-transform duration-500">
                        <img 
                          src={mentor.image || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop'} 
                          alt={mentor.name} 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      {mentor.linkedin && (
                        <a 
                          href={mentor.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform"
                        >
                          <Linkedin className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-white group-hover/card:text-blue-400 transition-colors uppercase tracking-tight">{mentor.name}</h4>
                      <p className="text-[10px] font-black text-blue-500/80 uppercase tracking-widest">{mentor.title}</p>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest font-mono mt-1">{mentor.company}</p>
                    </div>
                  </div>
                  
                  <div className="relative">
                    <p className="text-sm text-slate-400 line-clamp-3 leading-relaxed font-medium italic">
                      "{mentor.description}"
                    </p>
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Mentor</span>
                    </div>
                    <button className="opacity-0 group-hover/card:opacity-100 transition-opacity text-blue-400 p-2 hover:bg-blue-500/10 rounded-full">
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>
                </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
