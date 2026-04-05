import React from 'react';
import { motion } from 'motion/react';
import { User, Award, Lightbulb, Heart, Globe, ShieldCheck, Activity, Users, Linkedin, Github, ExternalLink, Mail } from 'lucide-react';

export const AboutCreator: React.FC = () => {
  return (
    <section id="about" className="py-16 relative overflow-hidden bg-[#020617]">
      {/* Background Accents */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          {/* Creator Profile */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-8"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold mb-4">
              <User className="w-4 h-4" /> About the Creator
            </div>
            
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white font-display leading-tight">
              Jeril Joy Joseph
              <span className="block text-2xl text-blue-400 mt-2 font-medium">Senior Manager, AI & Cloud Division</span>
            </h2>

            <div className="space-y-6 text-slate-400 leading-relaxed text-lg">
              <p>
                Jeril Joy Joseph is a technology-driven professional and innovator with a strong focus on building impactful solutions at the intersection of AI, education, and talent development. With a background in Electronics and Communication Engineering and hands-on experience in AI/ML, full-stack development, and product execution, he has consistently worked on creating systems that solve real-world problems.
              </p>
              <p>
                As the creator of BridgeLyn, Jeril envisions a future where students are recognized not just for their academic credentials, but for their practical skills, creativity, and ability to build. His work is driven by the belief that India has immense untapped talent that often goes unnoticed due to the limitations of traditional hiring and evaluation systems.
              </p>
              <p>
                Through BridgeLyn, he aims to redefine how talent is discovered by enabling students to showcase real projects, receive meaningful guidance, and connect with the right opportunities. By integrating Agentic AI with emotional intelligence (EQ), Jeril is building a platform that not only evaluates skills but also supports and nurtures individual growth journeys.
              </p>
              <p>
                His mission is to create a scalable, inclusive ecosystem that bridges the gap between education and employability, empowering the next generation of Indian talent to thrive in a competitive, skills-driven world.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <Award className="w-6 h-6 text-blue-400 mb-2" />
                <h4 className="text-white font-bold text-sm">Innovator</h4>
                <p className="text-slate-500 text-xs">AI & Cloud Specialist</p>
              </div>
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <Lightbulb className="w-6 h-6 text-indigo-400 mb-2" />
                <h4 className="text-white font-bold text-sm">Visionary</h4>
                <p className="text-slate-500 text-xs">Education Reformer</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-4">
              <a 
                href="https://www.linkedin.com/in/jeril-joy-joseph/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 transition-all"
                title="LinkedIn"
              >
                <Linkedin className="w-6 h-6" />
              </a>
              <a 
                href="https://github.com/JerilJoy1310" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all"
                title="GitHub"
              >
                <Github className="w-6 h-6" />
              </a>
              <a 
                href="https://jeriljoyjoseph.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-emerald-400 hover:bg-emerald-400/10 transition-all"
                title="Portfolio"
              >
                <ExternalLink className="w-6 h-6" />
              </a>
              <a 
                href="mailto:jeriljoyjoseph2000@gmail.com" 
                className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-rose-400 hover:bg-rose-400/10 transition-all"
                title="Email"
              >
                <Mail className="w-6 h-6" />
              </a>
            </div>
          </motion.div>

          {/* Platform Description */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-8 lg:mt-12"
          >
            <div className="p-8 rounded-[32px] bg-gradient-to-br from-blue-600/10 to-indigo-600/10 border border-white/10 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4">
                <Globe className="w-12 h-12 text-blue-500/20" />
              </div>
              
              <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <Activity className="w-6 h-6 text-blue-400" /> BridgeLyn – Professional Description
              </h3>
              
              <div className="space-y-6 text-slate-300 leading-relaxed">
                <p>
                  BridgeLyn is an AI-powered talent discovery and project showcase platform designed for <span className="text-blue-400 font-bold">Indian students</span> to demonstrate their real-world skills beyond traditional resumes.
                </p>
                <p>
                  It enables learners to present their projects, build credible proof of work, and gain visibility among mentors and industry professionals. By shifting the focus from qualifications to capabilities, BridgeLyn helps identify high-potential talent based on practical skills and problem-solving ability.
                </p>
                <p>
                  At its core, the platform integrates an <span className="text-indigo-400 font-bold">Agentic AI system with emotional intelligence (EQ)</span> to guide students through personalized learning and career pathways. The system provides contextual feedback, suggests skill development opportunities, and supports students in making informed career decisions.
                </p>
                <p>
                  BridgeLyn aims to bridge the gap between education, employability, and industry expectations by creating a structured ecosystem where students, mentors, and opportunities are seamlessly connected.
                </p>
              </div>

              <div className="mt-8 pt-8 border-t border-white/5 flex items-center gap-4">
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-[10px] font-bold text-white border-2 border-[#020617]">IN</div>
                  <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] font-bold text-white border-2 border-[#020617]">AI</div>
                  <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-bold text-white border-2 border-[#020617]">EQ</div>
                </div>
                <p className="text-xs text-slate-500 font-medium">Exclusively for Indian Students & Professionals</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <ShieldCheck className="w-5 h-5 text-green-400 shrink-0 mt-1" />
                <div>
                  <h5 className="text-white font-bold text-sm">Verified Proof of Work</h5>
                  <p className="text-slate-500 text-xs">Beyond traditional resumes</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <Users className="w-5 h-5 text-blue-400 shrink-0 mt-1" />
                <div>
                  <h5 className="text-white font-bold text-sm">Mentorship Ecosystem</h5>
                  <p className="text-slate-500 text-xs">Connecting talent with leaders</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
