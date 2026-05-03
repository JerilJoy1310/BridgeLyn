import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Clock, 
  Plus, 
  Trash2, 
  Save, 
  CheckCircle2, 
  AlertCircle,
  Zap,
  Info
} from 'lucide-react';
import { db, auth } from '../firebase';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Notification, NotificationType } from './Notification';

export default function MentorScheduleManager() {
  const [slots, setSlots] = useState<string[]>([]);
  const [newSlot, setNewSlot] = useState({ day: 'Monday', time: '10:00 AM' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: NotificationType } | null>(null);

  useEffect(() => {
    const fetchSlots = async () => {
      if (!auth.currentUser) return;
      const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
      if (snap.exists() && snap.data().availabilitySlots) {
        setSlots(snap.data().availabilitySlots);
      }
      setLoading(false);
    };
    fetchSlots();
  }, []);

  const handleAddSlot = () => {
    const slotStr = `${newSlot.day} ${newSlot.time}`;
    if (slots.includes(slotStr)) {
      setNotification({ message: 'Slot already exists', type: 'error' });
      return;
    }
    setSlots([...slots, slotStr]);
  };

  const handleRemoveSlot = (index: number) => {
    setSlots(slots.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        availabilitySlots: slots,
        updatedAt: serverTimestamp()
      });
      setNotification({ message: 'Schedule synced successfully', type: 'success' });
    } catch (err) {
      console.error(err);
      setNotification({ message: 'Sync failed', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const times = ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM', '08:00 PM'];

  if (loading) return (
    <div className="p-20 text-center text-slate-500 flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      <p className="font-bold tracking-widest uppercase text-xs">Accessing Schedule Cloud...</p>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Calendar className="w-8 h-8 text-indigo-500" />
            Availability <span className="text-indigo-400">Slots</span>
          </h2>
          <p className="text-slate-500 text-sm mt-1 font-medium">Manage your professional bandwidth for student mentorship</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="px-10 py-5 rounded-[24px] bg-white text-indigo-950 font-black uppercase tracking-[0.2em] text-xs hover:scale-105 active:scale-95 transition-all shadow-xl flex items-center gap-3"
        >
          {saving ? <Plus className="w-5 h-5 animate-spin" /> : <Save className="w-6 h-6" />}
          Sync Schedule
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Slot Creator */}
        <div className="p-10 rounded-[40px] bg-white/5 border border-white/10 space-y-8 backdrop-blur-xl">
          <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] flex items-center gap-2">
            <Clock className="w-4 h-4" /> Add New Node
          </h3>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Select Day</label>
              <select 
                value={newSlot.day}
                onChange={(e) => setNewSlot(p => ({ ...p, day: e.target.value }))}
                className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl text-white outline-none appearance-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
              >
                {days.map(d => <option key={d} value={d} className="bg-slate-900">{d}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Select Time</label>
              <select 
                value={newSlot.time}
                onChange={(e) => setNewSlot(p => ({ ...p, time: e.target.value }))}
                className="w-full px-6 py-4 bg-black/40 border border-white/10 rounded-2xl text-white outline-none appearance-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
              >
                {times.map(t => <option key={t} value={t} className="bg-slate-900">{t}</option>)}
              </select>
            </div>

            <button 
              onClick={handleAddSlot}
              className="w-full py-5 rounded-[24px] bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 font-bold uppercase tracking-widest text-[10px] hover:bg-indigo-600 hover:text-white transition-all active:scale-95"
            >
              Append Slot
            </button>
          </div>
        </div>

        {/* Slot Grid */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold italic">
            <Info className="w-4 h-4 shrink-0" />
            "These slots will be visible to students in the real-time mentor directory."
          </div>

          {slots.length === 0 ? (
            <div className="p-20 text-center bg-white/[0.02] rounded-[40px] border border-dashed border-white/10 text-slate-600">
              <Zap className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="font-bold tracking-widest uppercase text-[10px]">No bandwidth nodes defined</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence>
                {slots.map((slot, index) => (
                  <motion.div 
                    key={slot}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="p-6 rounded-[32px] bg-white/5 border border-white/10 flex items-center justify-between group hover:border-indigo-500/50 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{slot.split(' ')[0]}</div>
                        <div className="text-sm font-bold text-white">{slot.split(' ').slice(1).join(' ')}</div>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleRemoveSlot(index)}
                      className="p-2 text-slate-600 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
