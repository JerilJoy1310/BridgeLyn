import React from 'react';
import { motion } from 'motion/react';
import { Palette, Type, Layout, Grid, Box, Layers, MousePointer2, Copy, Calendar, ArrowUpRight } from 'lucide-react';

export default function FigmaConfig() {
  const colors = [
    { name: 'Primary Blue', hex: '#2563EB', class: 'bg-blue-600', use: 'Primary Buttons, Links' },
    { name: 'Secondary Indigo', hex: '#6366F1', class: 'bg-indigo-500', use: 'Active States, Accents' },
    { name: 'Slate Dark', hex: '#0F172A', class: 'bg-slate-900', use: 'Body Background' },
    { name: 'Slate Border', hex: '#1E293B', class: 'bg-slate-800', use: 'Subtle Dividers' },
    { name: 'Emerald Success', hex: '#10B981', class: 'bg-emerald-500', use: 'Approvals, Positives' },
    { name: 'Red Alert', hex: '#EF4444', class: 'bg-red-500', use: 'Escalations, Rejections' },
  ];

  return (
    <div className="space-y-12">
      <header className="space-y-2">
        <h2 className="text-4xl font-black text-white tracking-tighter">FIGMA / CONFIG</h2>
        <p className="text-slate-500 uppercase text-[10px] font-black tracking-[0.3em]">The Source of Visual Truth for Bridgelyn</p>
      </header>

      {/* Figma Config 2024 Event Card */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-[40px] blur opacity-25"></div>
        <div className="relative rounded-[40px] bg-[#0d1117] border border-white/10 overflow-hidden shadow-2xl">
          <div className="p-10 space-y-12">
            <div className="flex items-start justify-between">
              <div className="space-y-6">
                <div className="flex gap-3">
                  <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                    <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Online</span>
                  </div>
                  <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-full">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Non-Technical</span>
                  </div>
                </div>
                <h1 className="text-6xl font-black text-white leading-none tracking-tight">
                  Figma Config<br />
                  <span className="text-blue-500">2024</span>
                </h1>
              </div>
              <div className="hidden md:block">
                <div className="w-24 h-24 bg-blue-600 rounded-3xl rotate-12 flex items-center justify-center shadow-2xl shadow-blue-500/20">
                  <MousePointer2 className="w-10 h-10 text-white -rotate-12" />
                </div>
              </div>
            </div>

            <div className="space-y-6 max-w-md">
              <div className="flex items-center gap-4 text-slate-400">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                  <Calendar className="w-5 h-5" />
                </div>
                <span className="text-sm font-bold uppercase tracking-widest">June 26-27, 2024</span>
              </div>
              <div className="flex items-center gap-4 text-slate-400">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                  <Grid className="w-5 h-5" />
                </div>
                <span className="text-sm font-bold uppercase tracking-widest">San Francisco, CA</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button className="w-full py-5 rounded-2xl bg-[#1d61ff] text-white font-black uppercase tracking-[0.2em] text-xs shadow-[0_0_40px_rgba(29,97,255,0.3)] hover:scale-[1.02] transition-all">
                Register Now
              </button>
              <button className="w-full py-5 rounded-2xl bg-white/5 border border-white/10 text-white font-black uppercase tracking-[0.2em] text-xs hover:bg-white/10 transition-all flex items-center justify-center gap-2">
                Official Portal
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {/* Abstract Grid Pattern */}
          <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.1),transparent)] pointer-events-none" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 text-white">
        {/* Color Palette */}
        <section className="space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-3">
            <Palette className="w-5 h-5 text-blue-500" /> Color Matrix
          </h3>
          <div className="grid grid-cols-2 gap-4">
            {colors.map(color => (
              <div key={color.name} className="p-4 rounded-3xl bg-white/5 border border-white/5 space-y-3">
                <div className={`w-full h-12 rounded-2xl ${color.class} shadow-lg`} />
                <div>
                  <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">{color.name}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-mono text-xs">{color.hex}</span>
                    <button onClick={() => navigator.clipboard.writeText(color.hex)} className="text-slate-600 hover:text-white"><Copy className="w-3 h-3" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Typography & Spacing */}
        <div className="space-y-12">
          <section className="space-y-6">
            <h3 className="text-xl font-bold flex items-center gap-3">
              <Type className="w-5 h-5 text-indigo-500" /> Typography Tokens
            </h3>
            <div className="space-y-6 p-6 rounded-[40px] bg-white/5 border border-white/5">
              <div className="space-y-1">
                <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Display / H1</p>
                <h1 className="text-5xl font-black tracking-tighter">Bridgelyn Node</h1>
              </div>
              <div className="space-y-1">
                <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Headline / H2</p>
                <h2 className="text-2xl font-bold">The Technical Standard</h2>
              </div>
              <div className="space-y-1">
                <p className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Body / Base</p>
                <p className="text-sm text-slate-400">Standardizing talent discovery through cryptographic verifyability and industry alignment.</p>
              </div>
            </div>
          </section>

          <section className="space-y-6">
            <h3 className="text-xl font-bold flex items-center gap-3">
              <Layout className="w-5 h-5 text-emerald-500" /> Structure Units
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Radius', val: '40px', icon: Layers },
                { label: 'Gap', val: '24px', icon: Grid },
                { label: 'Blur', val: '80px', icon: Box }
              ].map(unit => (
                <div key={unit.label} className="p-5 rounded-3xl bg-white/5 border border-white/5 text-center space-y-2">
                  <unit.icon className="w-5 h-5 mx-auto text-slate-600" />
                  <div>
                    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{unit.label}</p>
                    <p className="text-sm font-bold">{unit.val}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
