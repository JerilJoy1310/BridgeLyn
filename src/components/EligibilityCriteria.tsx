import React from 'react';
import { motion } from 'motion/react';
import { 
  Target, 
  GraduationCap, 
  Briefcase, 
  Building2, 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  Code2, 
  Cpu, 
  History, 
  Activity, 
  MessageSquare, 
  Lightbulb,
  AlertCircle,
  Award,
  Search,
  Handshake
} from 'lucide-react';

const EligibilityCriteria: React.FC = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen bg-[#020617] pt-24 pb-16 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold tracking-widest uppercase mb-6">
            <Target className="w-4 h-4" />
            Selection-Based
          </div>
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 font-display tracking-tight">
            Eligibility <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Criteria</span>
          </h1>
          <p className="text-xl text-slate-400 max-w-3xl mx-auto leading-relaxed">
            Bridgelyn follows a structured evaluation process. Applications are assessed based on 
            <span className="text-white font-semibold"> proof of work, consistency, and intent</span>.
          </p>
        </motion.div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 lg:grid-cols-2 gap-12"
        >
          {/* Student Eligibility */}
          <motion.div variants={itemVariants} className="space-y-8">
            <div className="bg-white/5 rounded-[40px] border border-white/10 p-10 backdrop-blur-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <GraduationCap className="w-32 h-32 text-blue-400" />
              </div>
              
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-blue-400" />
                </div>
                <h2 className="text-3xl font-bold text-white font-display">Student Eligibility</h2>
              </div>

              <p className="text-slate-400 mb-8 font-medium">Applicants are evaluated on a <span className="text-blue-400 font-bold">100-point scale</span>.</p>

              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white/5 border border-white/5 hover:border-blue-500/30 transition-colors">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Code2 className="w-5 h-5 text-blue-400" />
                      <h3 className="font-bold text-white">Projects & Work</h3>
                    </div>
                    <span className="text-blue-400 font-bold">40 Points</span>
                  </div>
                  <ul className="text-sm text-slate-400 space-y-2 list-disc list-inside">
                    <li>Minimum Requirement: At least 2 completed projects</li>
                    <li>0–10: Basic / tutorial-based projects</li>
                    <li>10–25: Intermediate projects with customization</li>
                    <li>25–40: Real-world, problem-solving projects</li>
                  </ul>
                  <div className="mt-4 flex items-center gap-2 text-rose-400 text-xs font-bold uppercase tracking-widest">
                    <AlertCircle className="w-4 h-4" />
                    Without projects → Application rejected
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { icon: Cpu, label: 'Skills & Depth', points: '20', desc: 'Practical understanding + tools usage' },
                    { icon: History, label: 'Experience', points: '15', desc: 'Internships / freelance / hackathons' },
                    { icon: Activity, label: 'Consistency', points: '10', desc: 'GitHub activity / community participation' },
                    { icon: MessageSquare, label: 'Communication', points: '10', desc: 'Ability to explain projects & thinking' },
                    { icon: Lightbulb, label: 'Intent', points: '5', desc: 'Why they applied & career clarity' },
                  ].map((item, i) => (
                    <div key={i} className="p-5 rounded-3xl bg-white/5 border border-white/5">
                      <div className="flex items-center justify-between mb-2">
                        <item.icon className="w-4 h-4 text-blue-400" />
                        <span className="text-xs font-bold text-blue-400">{item.points} Pts</span>
                      </div>
                      <div className="font-bold text-white text-sm mb-1">{item.label}</div>
                      <div className="text-[10px] text-slate-500 font-medium leading-tight">{item.desc}</div>
                    </div>
                  ))}
                </div>

                <div className="p-6 rounded-3xl bg-emerald-500/5 border border-emerald-500/20">
                  <div className="flex items-center gap-3 mb-4">
                    <Award className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-bold text-white">Selection Criteria</h3>
                  </div>
                  <div className="flex gap-6">
                    <div>
                      <div className="text-2xl font-bold text-emerald-400">60/100</div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Min Score</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-blue-400">80+</div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Top Talent Tag</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-rose-500/5 rounded-[40px] border border-rose-500/20 p-10 backdrop-blur-xl">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 flex items-center justify-center">
                  <XCircle className="w-6 h-6 text-rose-400" />
                </div>
                <h2 className="text-3xl font-bold text-white font-display">Automatic Rejection</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  'No projects',
                  'Fake or copied work',
                  'Incomplete application',
                  'No clear intent'
                ].map((reason, i) => (
                  <div key={i} className="flex items-center gap-3 text-slate-400 text-sm font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    {reason}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Mentor & Company Eligibility */}
          <motion.div variants={itemVariants} className="space-y-8">
            <div className="bg-white/5 rounded-[40px] border border-white/10 p-10 backdrop-blur-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <Briefcase className="w-32 h-32 text-indigo-400" />
              </div>
              
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center">
                  <Briefcase className="w-6 h-6 text-indigo-400" />
                </div>
                <h2 className="text-3xl font-bold text-white font-display">Mentor Eligibility</h2>
              </div>

              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white/5 border border-white/5">
                  <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-400" />
                    Minimum Requirements
                  </h3>
                  <ul className="space-y-3">
                    <li className="flex items-center gap-3 text-slate-400 text-sm font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      3+ years of industry experience
                    </li>
                    <li className="flex items-center gap-3 text-slate-400 text-sm font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Currently employed or recently active
                    </li>
                  </ul>
                </div>

                <div className="p-6 rounded-3xl bg-white/5 border border-white/5">
                  <h3 className="font-bold text-white mb-4">Mandatory Checks</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      'Verified LinkedIn',
                      'Real Company History',
                      'Domain Expertise'
                    ].map((check, i) => (
                      <div key={i} className="p-4 rounded-2xl bg-white/5 text-center">
                        <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">{check}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-white/5 border border-white/5">
                  <h3 className="font-bold text-white mb-4">Evaluation Factors</h3>
                  <div className="space-y-4">
                    {[
                      { label: 'Experience Depth', pct: '30%' },
                      { label: 'Domain Expertise', pct: '30%' },
                      { label: 'Communication Ability', pct: '20%' },
                      { label: 'Willingness to Mentor', pct: '20%' },
                    ].map((factor, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <span className="text-sm text-slate-400 font-medium">{factor.label}</span>
                        <span className="text-sm font-bold text-indigo-400">{factor.pct}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-indigo-500/5 border border-indigo-500/20">
                  <div className="flex items-center gap-3 mb-4">
                    <Award className="w-5 h-5 text-indigo-400" />
                    <h3 className="font-bold text-white">Mentor Selection</h3>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Only professionals with <span className="text-white font-semibold">proven experience</span> are onboarded. 
                    Senior mentors (5+ years) get priority.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white/5 rounded-[40px] border border-white/10 p-10 backdrop-blur-xl">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-emerald-400" />
                </div>
                <h2 className="text-3xl font-bold text-white font-display">Company Eligibility</h2>
              </div>
              <div className="space-y-4">
                {[
                  { icon: ShieldCheck, text: 'Verified organization or startup' },
                  { icon: Search, text: 'Hiring or talent scouting intent' },
                  { icon: Handshake, text: 'Willingness to engage with curated profiles' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                    <item.icon className="w-5 h-5 text-emerald-400" />
                    <span className="text-sm text-slate-400 font-medium">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-10 rounded-[40px] bg-gradient-to-br from-blue-600 to-indigo-600 shadow-2xl relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-2xl font-bold text-white mb-4 font-display">Final Note</h3>
                <p className="text-blue-100 mb-6 leading-relaxed">
                  Selection is competitive. Not all applicants will be accepted. 
                  Quality is prioritized over quantity.
                </p>
                <div className="text-white font-bold text-lg">
                  Bridgelyn is built for those who demonstrate capability — not just interest.
                </div>
              </div>
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default EligibilityCriteria;
