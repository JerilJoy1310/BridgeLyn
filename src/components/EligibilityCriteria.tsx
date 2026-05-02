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
    <div className="min-h-screen bg-[#020617] pt-40 pb-16 px-6">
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
          {/* Core Eligibility */}
          <motion.div variants={itemVariants} className="space-y-8">
            <div className="bg-white/5 rounded-[40px] border border-white/10 p-10 backdrop-blur-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <Target className="w-32 h-32 text-blue-400" />
              </div>
              
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-blue-400" />
                </div>
                <h2 className="text-3xl font-bold text-white font-display">Selection Criteria</h2>
              </div>

              <p className="text-slate-400 mb-8 font-medium">Applicants are evaluated on a <span className="text-blue-400 font-bold">100-point scale</span> based on their professional profile.</p>

              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white/5 border border-white/5 hover:border-blue-500/30 transition-colors">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Code2 className="w-5 h-5 text-blue-400" />
                      <h3 className="font-bold text-white">Proof of Work</h3>
                    </div>
                    <span className="text-blue-400 font-bold">40 Points</span>
                  </div>
                  <ul className="text-sm text-slate-400 space-y-2 list-disc list-inside">
                    <li>Minimum Requirement: Verifiable projects or industry experience</li>
                    <li>0–10: Basic / introductory level work</li>
                    <li>10–25: Intermediate projects with clear impact</li>
                    <li>25–40: High-impact, real-world contributions</li>
                  </ul>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { icon: Cpu, label: 'Domain Depth', points: '20', desc: 'Technical or industry expertise' },
                    { icon: History, label: 'Track Record', points: '15', desc: 'Past achievements & roles' },
                    { icon: Activity, label: 'Consistency', points: '10', desc: 'Active building or mentoring' },
                    { icon: MessageSquare, label: 'Communication', points: '10', desc: 'Clarity of thought & expression' },
                    { icon: Lightbulb, label: 'Intent', points: '5', desc: 'Alignment with Bridgelyn mission' },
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
              </div>
            </div>
          </motion.div>

          {/* Rejection & Final Note */}
          <motion.div variants={itemVariants} className="space-y-8">
            <div className="bg-rose-500/5 rounded-[40px] border border-rose-500/20 p-10 backdrop-blur-xl">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 flex items-center justify-center">
                  <XCircle className="w-6 h-6 text-rose-400" />
                </div>
                <h2 className="text-3xl font-bold text-white font-display">Automatic Rejection</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  'No verifiable work',
                  'Fake or plagiarized content',
                  'Incomplete application',
                  'Vague or generic intent',
                  'Lack of professional presence',
                  'Low quality portfolio'
                ].map((reason, i) => (
                  <div key={i} className="flex items-center gap-3 text-slate-400 text-sm font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    {reason}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-10 rounded-[40px] bg-gradient-to-br from-blue-600 to-indigo-600 shadow-2xl relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-2xl font-bold text-white mb-4 font-display">Manual Curation</h3>
                <p className="text-blue-100 mb-6 leading-relaxed">
                  Every application is reviewed by our curation team. We prioritize quality and intent over everything else. 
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
