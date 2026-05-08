import React, { useEffect, useState } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import { collection, getDocs, query, limit } from 'firebase/firestore';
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
  const controls = useAnimationControls();

  useEffect(() => {
    const fetchMentors = async () => {
      try {
        const cached = sessionStorage.getItem('carousel_mentors');
        if (cached) {
          setMentors(JSON.parse(cached));
          // Optionally still fetch in background but maybe skip if we just fetched
          return; 
        }

        const snap = await getDocs(query(collection(db, 'mentors'), limit(15)));
        const mentorList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mentor));
        setMentors(mentorList);
        sessionStorage.setItem('carousel_mentors', JSON.stringify(mentorList));
      } catch (err) {
        console.warn("MentorCarousel: Quota or fetch error", err);
      }
    };
    fetchMentors();
  }, []);

  if (mentors.length === 0) return null;

  // Double the list for infinite scroll effect
  const displayMentors = [...mentors, ...mentors];

  return (
    <section className="py-24 bg-[#020617] overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 mb-12">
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
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-[#020617] to-transparent z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[#020617] to-transparent z-10" />

        <div className="flex overflow-hidden">
          <motion.div 
            className="flex gap-6 py-10 px-6"
            animate={{
              x: [0, -100 * mentors.length + "%"],
            }}
            transition={{
              duration: mentors.length * 5,
              ease: "linear",
              repeat: Infinity,
            }}
          >
            {displayMentors.map((mentor, idx) => (
              <div 
                key={`${mentor.id}-${idx}`}
                className="w-[300px] md:w-[400px] flex-shrink-0 group/card relative"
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
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
