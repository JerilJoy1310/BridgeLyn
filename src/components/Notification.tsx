import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type NotificationType = 'success' | 'error' | 'info';

interface NotificationProps {
  message: string;
  type: NotificationType;
  onClose: () => void;
  duration?: number;
}

export const Notification: React.FC<NotificationProps> = ({ message, type, onClose, duration = 4000 }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const variants = {
    initial: { opacity: 0, y: 50, scale: 0.9 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, scale: 0.9, transition: { duration: 0.2 } }
  };

  const isSuccess = type === 'success';

  return (
    <motion.div
      variants={variants}
      initial="initial"
      animate="animate"
      exit="exit"
      className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[1000] flex items-center gap-4 px-6 py-4 rounded-[24px] shadow-2xl backdrop-blur-xl border ${
        isSuccess 
          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
          : 'bg-red-500/10 border-red-500/20 text-red-400'
      } min-w-[320px]`}
    >
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
        isSuccess ? 'bg-emerald-500/20' : 'bg-red-500/20'
      }`}>
        {isSuccess ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
      </div>
      
      <div className="flex-1 pr-4">
        <h4 className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-0.5">
          {type === 'success' ? 'System Success' : type === 'error' ? 'Registry Error' : 'System Information'}
        </h4>
        <p className="text-sm font-bold tracking-tight">
          {message || (type === 'success' ? 'Request completed successfully' : 'Request in queue')}
        </p>
      </div>

      <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors">
        <X className="w-4 h-4 opacity-50" />
      </button>
    </motion.div>
  );
};
