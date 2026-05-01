import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ASSESSMENT_MODELS } from '../constants';
import * as LucideIcons from 'lucide-react';
import { X, CheckCircle2, ArrowRight, ChevronRight, ChevronLeft, FileText, Send, Loader2 } from 'lucide-react';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';

const ASSESSMENT_QUESTIONS: Record<string, string[]> = {
  ocean: [
    "I am the life of the party.",
    "I feel little concern for others.",
    "I am always prepared.",
    "I get stressed out easily.",
    "I have a rich vocabulary.",
    "I don't talk a lot.",
    "I am interested in people.",
    "I leave my belongings around.",
    "I am relaxed most of the time.",
    "I have difficulty understanding abstract ideas."
  ],
  mbti: [
    "You enjoy vibrant social events with lots of people.",
    "You often spend time exploring unrealistic yet intriguing ideas.",
    "Your travel plans are usually well thought out.",
    "You often think about how your choices might influence others.",
    "You feel more energetic after spending time with a group of people.",
    "You prefer to have a detailed plan for your day.",
    "You often find yourself lost in thought.",
    "You value logic more than emotions when making decisions.",
    "You are more of a detail-oriented person than a big-picture person.",
    "You find it easy to stay relaxed and focused even under pressure."
  ],
  hexaco: [
    "I would never accept a bribe, even if it were very large.",
    "I plan ahead and outline my projects before I begin them.",
    "I sometimes can't help worrying about little things.",
    "I enjoy looking at maps and finding new places.",
    "I find it easy to forgive people who have sometimes done me wrong.",
    "I would like to be a very powerful person.",
    "I clean my office or home quite frequently.",
    "I feel like crying when I see other people crying.",
    "I think that most people are good and can be trusted.",
    "I would get a lot of pleasure from owning expensive luxury goods."
  ],
  hogan: [
    "I am usually the one to start a conversation.",
    "I am very careful about the way I spend my money.",
    "I like to have a lot of variety in my work.",
    "I am always looking for ways to improve my skills.",
    "I am very good at keeping my emotions under control.",
    "I am a very ambitious person.",
    "I am very good at working with others.",
    "I am very good at solving problems.",
    "I am very good at managing my time.",
    "I am very good at leading others."
  ]
};

interface AssessmentCenterProps {
  user: any;
  isProfileComplete: boolean;
  onShowAuth: () => void;
  onShowProfile: () => void;
}

const AssessmentCenter: React.FC<AssessmentCenterProps> = ({ user, isProfileComplete, onShowAuth, onShowProfile }) => {
  const [activeAssessment, setActiveAssessment] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [questions, setQuestions] = useState<string[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [report, setReport] = useState<string>('');
  const [userProfile, setUserProfile] = useState<any>(null);

  const handleStartAssessment = (modelId: string) => {
    if (!user) {
      onShowAuth();
      return;
    }
    if (!isProfileComplete) {
      onShowProfile();
      return;
    }
    setActiveAssessment(modelId);
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (auth.currentUser) {
        try {
          const docRef = doc(db, 'profiles', auth.currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setUserProfile(docSnap.data());
          }
        } catch (err) {
          console.error("Error fetching profile:", err);
        }
      }
    };
    if (showResult) {
      fetchProfile();
    }
  }, [showResult]);

  useEffect(() => {
    if (activeAssessment) {
      const allQuestions = ASSESSMENT_QUESTIONS[activeAssessment] || [];
      // Shuffle questions
      const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
      setQuestions(shuffled);
      setAnswers(new Array(shuffled.length).fill(0));
      setCurrentQuestion(0);
      setShowResult(false);
      setSendSuccess(false);
      setReport('');
    }
  }, [activeAssessment]);

  const generateReport = () => {
    const average = answers.reduce((a, b) => a + b, 0) / answers.length;
    let analysis = "";
    const modelName = ASSESSMENT_MODELS.find(m => m.id === activeAssessment)?.name;

    if (average >= 4) {
      analysis = "Exceptional alignment. You demonstrate strong traits associated with leadership, high conscientiousness, and emotional intelligence. Your profile is highly compatible with high-growth environments and strategic roles.";
    } else if (average >= 3) {
      analysis = "Balanced profile. You show a healthy mix of adaptability and stability. You are well-suited for collaborative roles and demonstrate good potential for professional growth.";
    } else {
      analysis = "Developmental focus. Your responses suggest areas for growth in specific behavioral traits. This is an opportunity to focus on skill-building and behavioral adjustment to better align with corporate standards.";
    }

    const reportText = `
      Assessment Report: ${modelName}
      User: ${auth.currentUser?.displayName || 'Anonymous User'} (${auth.currentUser?.email || 'No Email'})
      Date: ${new Date().toLocaleDateString()}
      
      Summary:
      Overall Score: ${average.toFixed(2)} / 5
      
      Analysis:
      ${analysis}
      
      Detailed Breakdown:
      ${questions.map((q, i) => `Q: ${q}\nScore: ${answers[i]}/5`).join('\n\n')}
    `;
    setReport(reportText);
  };

  const handleAnswer = (value: number) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = value;
    setAnswers(newAnswers);
    
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      generateReport();
      setShowResult(true);
    }
  };

  const sendReportToMentors = async () => {
    if (!report) return;
    setIsSending(true);
    const userName = userProfile?.name || auth.currentUser?.displayName || 'Anonymous';
    const userEmail = userProfile?.personalEmail || auth.currentUser?.email || 'N/A';
    const userPhone = userProfile?.phoneNumber || 'Not Provided';

    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: ["vuegenixtech@gmail.com"],
          subject: `Assessment Report: ${ASSESSMENT_MODELS.find(m => m.id === activeAssessment)?.name} - ${userName}`,
          body: `
            Bridgelyn Assessment Report
            Candidate: ${userName}
            Email: ${userEmail}
            Phone: ${userPhone}
            
            ${report}
          `,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #333;">
              <h2 style="color: #2563eb;">Bridgelyn Assessment Report</h2>
              <p><strong>Model:</strong> ${ASSESSMENT_MODELS.find(m => m.id === activeAssessment)?.name}</p>
              <p><strong>Candidate:</strong> ${userName}</p>
              <p><strong>Email:</strong> ${userEmail}</p>
              <p><strong>Phone:</strong> ${userPhone}</p>
              <hr style="border: 1px solid #eee;" />
              <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="font-size: 18px; font-weight: bold;">Analysis Summary</p>
                <p>${report.split('Analysis:')[1].split('Detailed Breakdown:')[0].trim()}</p>
              </div>
              <p style="font-size: 14px; color: #64748b;">Full report details are attached in the plain text version of this email.</p>
            </div>
          `
        })
      });

      if (response.ok) {
        setSendSuccess(true);
      }
    } catch (error) {
      console.error("Error sending report:", error);
    } finally {
      setIsSending(false);
    }
  };

  const reset = () => {
    setActiveAssessment(null);
    setCurrentQuestion(0);
    setAnswers([]);
    setShowResult(false);
    setSendSuccess(false);
    setReport('');
  };

  return (
    <section id="assessments" className="py-24 bg-slate-950/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            Psychometric & Behavioral Assessments
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            Go beyond technical skills. Understand your personality, leadership potential, and corporate fit using industry-standard models.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {ASSESSMENT_MODELS.map((model, index) => {
            const Icon = (LucideIcons as any)[model.icon] || LucideIcons.Activity;
            return (
              <motion.div
                key={model.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-blue-500/50 transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Icon className="w-6 h-6 text-blue-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">{model.name}</h3>
                <p className="text-slate-400 text-sm leading-relaxed mb-6">
                  {model.desc}
                </p>
                <button 
                  onClick={() => handleStartAssessment(model.id)}
                  className="w-full py-2 px-4 rounded-lg bg-slate-800 text-white text-sm font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
                >
                  Take Assessment
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Assessment Modal */}
      <AnimatePresence>
        {activeAssessment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl relative"
            >
              {/* Top Left Close Button */}
              <button 
                onClick={reset} 
                className="absolute top-4 left-4 p-2.5 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all z-[110] group"
                title="Close Assessment"
              >
                <X className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
              </button>

              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-2xl font-bold text-white">
                      {ASSESSMENT_MODELS.find(m => m.id === activeAssessment)?.name}
                    </h3>
                    <p className="text-slate-500 text-sm">Question {currentQuestion + 1} of {questions.length}</p>
                  </div>
                  <button onClick={reset} className="p-2 rounded-full hover:bg-white/5 text-slate-400">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {!showResult ? (
                  <div className="space-y-8">
                    {/* Legal Disclaimer Before Start */}
                    {currentQuestion === 0 && (
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200/80 text-[10px] leading-relaxed mb-6">
                        <div className="flex items-center gap-2 mb-1 font-bold text-amber-400 uppercase tracking-widest">
                          <LucideIcons.ShieldAlert className="w-3 h-3" /> Content Originality Disclaimer
                        </div>
                        Questions may be inspired or adapted from publicly available or industry-standard psychometric resources. This content is curated for educational and self-assessment purposes only and does not constitute a clinical diagnosis.
                      </div>
                    )}
                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
                        className="h-full bg-blue-500"
                      />
                    </div>

                    <div className="min-h-[120px] flex items-center justify-center text-center">
                      <motion.p 
                        key={currentQuestion}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-xl md:text-2xl font-medium text-white leading-relaxed"
                      >
                        {questions[currentQuestion]}
                      </motion.p>
                    </div>

                    <div className="grid grid-cols-5 gap-2 md:gap-4">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          onClick={() => handleAnswer(val)}
                          className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${
                            answers[currentQuestion] === val 
                            ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20' 
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
                          }`}
                        >
                          <span className="text-lg font-bold">{val}</span>
                          <span className="text-[10px] uppercase tracking-widest font-bold opacity-60">
                            {val === 1 ? 'Disagree' : val === 5 ? 'Agree' : ''}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="flex justify-between pt-4">
                      <button 
                        disabled={currentQuestion === 0}
                        onClick={() => setCurrentQuestion(currentQuestion - 1)}
                        className="flex items-center gap-2 text-slate-500 hover:text-white disabled:opacity-0 transition-colors"
                      >
                        <ChevronLeft className="w-5 h-5" /> Previous
                      </button>
                      <div className="flex gap-2">
                        {questions.map((_, i) => (
                          <div 
                            key={i} 
                            className={`w-1.5 h-1.5 rounded-full transition-colors ${i === currentQuestion ? 'bg-blue-500' : 'bg-slate-800'}`} 
                          />
                        ))}
                      </div>
                      <button 
                        disabled={currentQuestion === questions.length - 1}
                        onClick={() => setCurrentQuestion(currentQuestion + 1)}
                        className="flex items-center gap-2 text-slate-500 hover:text-white disabled:opacity-0 transition-colors"
                      >
                        Next <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
                      <CheckCircle2 className="w-10 h-10 text-green-400" />
                    </div>
                    <h4 className="text-3xl font-bold text-white mb-4">Assessment Complete!</h4>
                    <p className="text-slate-400 mb-8 max-w-md mx-auto">
                      Your results have been analyzed. We've generated a detailed report on your behavioral traits and corporate compatibility.
                    </p>
                    
                    <div className="bg-slate-800/50 rounded-2xl p-6 mb-8 text-left border border-slate-700">
                      <div className="flex items-center gap-2 mb-4 text-blue-400">
                        <FileText className="w-5 h-5" />
                        <span className="font-bold uppercase tracking-wider text-xs">Report Summary</span>
                      </div>
                      <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-line">
                        {report.split('Analysis:')[1]?.split('Detailed Breakdown:')[0]?.trim()}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <button 
                        onClick={sendReportToMentors}
                        disabled={isSending || sendSuccess}
                        className={`px-8 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${
                          sendSuccess 
                          ? 'bg-green-600 text-white' 
                          : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-600/20'
                        }`}
                      >
                        {isSending ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : sendSuccess ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <Send className="w-5 h-5" />
                        )}
                        {sendSuccess ? 'Report Shared' : isSending ? 'Sending...' : 'Share with Mentors'}
                      </button>
                      <button onClick={reset} className="px-8 py-3 rounded-xl bg-slate-800 text-white font-bold hover:bg-slate-700 transition-all">
                        Close
                      </button>
                    </div>
                    {sendSuccess && (
                      <p className="text-green-400 text-xs mt-4 font-medium">
                        A copy of your report has been shared with vuegenixtech@gmail.com
                      </p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section Footer Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 mt-16 pt-8 border-t border-white/5 text-center">
        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em] max-w-2xl mx-auto leading-relaxed">
          Legal Notice: All assessment models (OCEAN, MBTI, HEXACO, Hogan) are used for educational guidance. Content is adapted from public domain research. Bridgelyn does not claim ownership of proprietary psychometric frameworks.
        </p>
      </div>
    </section>
  );
};

export default AssessmentCenter;
