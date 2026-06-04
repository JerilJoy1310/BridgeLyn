import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HelpCircle, ChevronDown, BookOpen, UserCheck, Shield, Sparkles, MessageCircle } from 'lucide-react';

interface FAQItem {
  id: string;
  category: 'platform' | 'eligibility' | 'etiquette';
  question: string;
  answer: string;
}

const FAQ_DATA: FAQItem[] = [
  // Bridgelyn Platform questions
  {
    id: 'faq-platform-1',
    category: 'platform',
    question: 'What is Bridgelyn?',
    answer: 'Bridgelyn is a curated talent ecosystem connecting high-caliber students with seasoned industry mentors and partner networks. Our core focus is bridging the gap between theoretical knowledge and professional development through hand-built, functional portfolios, real-time collaboration, and curated career pipelines.'
  },
  {
    id: 'faq-platform-2',
    category: 'platform',
    question: 'How does the Bridgelyn Platform work?',
    answer: 'Once signed in, standard student profiles allow entry to the Community Feed and Projects Hub. Eligible candidates gain access to persistent task streams, real-time peer mentorship chats, and integration-ready tools (such as Google Keep notes and secure shared calendars) to accelerate their engineering journey.'
  },
  {
    id: 'faq-platform-3',
    category: 'platform',
    question: 'How do I access Google Keep & Google Calendar integrations?',
    answer: 'Within your Dashboard, navigating to the integration tabs launches the secure OAuth confirmation. Since the Bridgelyn environment values real-world integration, these tabs sync live data directly with your personal Workspace containers without leaking credentials.'
  },
  // Platform Eligibility questions
  {
    id: 'faq-eligibility-1',
    category: 'eligibility',
    question: 'Who is eligible to join Bridgelyn as a Student?',
    answer: 'We accept applications from students, fresh graduates, and self-taught developers demonstrating high technical ambition and a drive to build. While standard features are unlocked upon general onboarding, advanced cohort slots and recruiter spotlights prioritize active students with completed portfolios.'
  },
  {
    id: 'faq-eligibility-2',
    category: 'eligibility',
    question: 'Is there a verification process for senior members?',
    answer: 'Yes. To safeguard our ecosystem community, we enforce a strict Professional Verification procedure for both Mentors and Recruiters. Authorized industry veterans must pass a LinkedIn credentials check or demonstrate specialized domain expertise before mentoring cohorts or accessing talent pipelines.'
  },
  {
    id: 'faq-eligibility-3',
    category: 'eligibility',
    question: 'Are there specific technical prerequisites to apply for projects?',
    answer: 'Projects listed on the Projects Hub call for different tiers of seniority (from Foundational to AI/Quantum expert stages). We evaluate matching suitability based on past mockups, github credentials, and your platform performance rather than traditional degree GPA metrics.'
  },
  // Networking Etiquette questions
  {
    id: 'faq-etiquette-1',
    category: 'etiquette',
    question: 'What is the standard etiquette when connecting with mentors?',
    answer: 'Draft highly concise, context-driven inquiries. When messaging verified mentors via Chat Space or booking calendar slots, introduce your project explicitly, state the exact guidance block you are facing, and specify what outcome you are aiming for. Always respect their scheduling commitments.'
  },
  {
    id: 'faq-etiquette-2',
    category: 'etiquette',
    question: 'What behavioral rules govern peer collaboration rooms?',
    answer: 'We maintain a toxic-free, growth-oriented tech playground. Peer code-reviews should remain constructive. Public harassment, spamming calendar requests, copyright-infringement on peer ideas, or unauthorized promotion of secondary services results in prompt account review by our admins.'
  },
  {
    id: 'faq-etiquette-3',
    category: 'etiquette',
    question: 'Can I share project contacts outside the platform?',
    answer: 'Yes, but please respect member privacy. We encourage maintaining project discussions inside Bridgelyn\'s encrypted peer rooms. You must ask for explicit consent before exporting a connection to external personal platforms, emails, or personal messaging channels.'
  }
];

export const FAQSection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'platform' | 'eligibility' | 'etiquette'>('all');
  const [openId, setOpenId] = useState<string | null>(null);

  const filteredFaqs = FAQ_DATA.filter(faq => 
    activeCategory === 'all' ? true : faq.category === activeCategory
  );

  const handleToggle = (id: string) => {
    setOpenId(prev => (prev === id ? null : id));
  };

  const categories = [
    { id: 'all', label: 'All Questions', icon: HelpCircle },
    { id: 'platform', label: 'Platform Core', icon: BookOpen },
    { id: 'eligibility', label: 'Eligibility', icon: UserCheck },
    { id: 'etiquette', label: 'Etiquette', icon: Shield }
  ] as const;

  return (
    <section id="faq" className="py-20 relative overflow-hidden bg-[#020617] border-t border-white/5">
      {/* Absolute Ambient Glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-10 w-[300px] h-[300px] bg-blue-600/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-4xl mx-auto px-6 relative z-10">
        <div className="text-center space-y-4 mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" /> Curated Intelligence
          </div>
          <h2 id="faq-title" className="text-3xl md:text-5xl font-bold tracking-tight text-white font-display">
            Frequently Answered FAQ
          </h2>
          <p className="text-zinc-400 max-w-xl mx-auto text-sm md:text-base leading-relaxed">
            Clarify your queries on Bridgelyn platform mechanics, eligibility benchmarks, and curation conduct standards here.
          </p>
        </div>

        {/* Tab Buttons */}
        <div id="faq-category-tabs" className="flex flex-wrap justify-center gap-2 md:gap-3 mb-10">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                id={`faq-tab-${cat.id}`}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setOpenId(null);
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs md:text-sm font-bold uppercase tracking-wider transition-all border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-600/20'
                    : 'bg-white/5 text-zinc-400 border-white/5 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Accordion Questions List */}
        <div id="faq-accordion-group" className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredFaqs.map((faq, index) => {
              const isOpen = openId === faq.id;
              return (
                <motion.div
                  key={faq.id}
                  id={`faq-card-${faq.id}`}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25, delay: index * 0.05 }}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isOpen 
                      ? 'bg-white/[0.04] border-white/20 shadow-xl shadow-indigo-950/10' 
                      : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.03] hover:border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    id={`faq-toggle-btn-${faq.id}`}
                    onClick={() => handleToggle(faq.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left p-5 md:p-6 flex items-center justify-between gap-4 select-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500/20"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className={`p-2 rounded-xl transition-colors ${isOpen ? 'bg-blue-500/20 text-blue-400' : 'bg-white/5 text-zinc-400'}`}>
                        {faq.category === 'platform' && <BookOpen className="w-4 h-4" />}
                        {faq.category === 'eligibility' && <UserCheck className="w-4 h-4" />}
                        {faq.category === 'etiquette' && <Shield className="w-4 h-4" />}
                      </div>
                      <span className="text-white font-semibold text-sm md:text-base leading-snug">
                        {faq.question}
                      </span>
                    </div>
                    <motion.div
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex-shrink-0 p-1 rounded-full ${isOpen ? 'text-blue-400' : 'text-zinc-500'}`}
                    >
                      <ChevronDown className="w-5 h-5 pointer-events-none" />
                    </motion.div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-answer-container-${faq.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                      >
                        <div className="px-5 pb-6 md:px-6 md:pb-7 pt-1 text-zinc-400 text-xs md:text-sm leading-relaxed border-t border-white/5 bg-black/10">
                          <p>{faq.answer}</p>
                          <div className="flex items-center gap-1.5 mt-4 text-[10px] font-black text-blue-500 uppercase tracking-wider">
                            <MessageCircle className="w-3.5 h-3.5" /> Related Topic Inside Portal
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
