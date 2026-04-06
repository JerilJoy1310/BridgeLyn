import React from 'react';
import { motion } from 'motion/react';
import { MessageCircle, Send, Users, ArrowRight } from 'lucide-react';

const CommunityLinks: React.FC = () => {
  return (
    <section id="community" className="py-24 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600/20 to-indigo-600/20 border border-blue-500/30 p-12 text-center">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)] opacity-20 pointer-events-none" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-blue-500/20 flex items-center justify-center mx-auto mb-8">
              <Users className="w-8 h-8 text-blue-400" />
            </div>
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-6">
              Join the Bridgelyn Community
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto mb-10 text-lg">
              Connect with thousands of students, mentors, and recruiters in our exclusive social channels.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <motion.a
                href="https://whatsapp.com"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-[#25D366] text-white font-bold text-lg hover:shadow-[0_0_20px_rgba(37,211,102,0.4)] transition-all"
              >
                <MessageCircle className="w-6 h-6" />
                WhatsApp Community
                <ArrowRight className="w-5 h-5 ml-2 opacity-50" />
              </motion.a>

              <motion.a
                href="https://telegram.org"
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-[#0088cc] text-white font-bold text-lg hover:shadow-[0_0_20px_rgba(0,136,204,0.4)] transition-all"
              >
                <Send className="w-6 h-6" />
                Telegram Community
                <ArrowRight className="w-5 h-5 ml-2 opacity-50" />
              </motion.a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CommunityLinks;
