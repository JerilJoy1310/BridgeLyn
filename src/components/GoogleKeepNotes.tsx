import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Plus, 
  Trash2, 
  RefreshCw, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight,
  Sparkles,
  Search,
  Lock,
  Globe,
  PlusCircle,
  ExternalLink,
  Edit3,
  BookOpen,
  Calendar,
  Layers,
  StickyNote
} from 'lucide-react';
import { auth, getCachedKeepToken, setCachedKeepToken, signInWithGoogleForKeep } from '../firebase';

interface KeepNote {
  name: string;
  title?: string;
  body?: {
    text?: {
      text?: string;
    };
  };
  createTime?: string;
  updateTime?: string;
}

export default function GoogleKeepNotes() {
  const [token, setToken] = useState<string | null>(getCachedKeepToken());
  const [notes, setNotes] = useState<KeepNote[]>([]);
  
  // UI Loading States
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [creatingNote, setCreatingNote] = useState(false);
  const [deletingNoteName, setDeletingNoteName] = useState<string | null>(null);
  
  // Input fields
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // API Errors
  const [apiError, setApiError] = useState<{ message: string; code?: number; status?: string } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Sync token state on mount
  useEffect(() => {
    const cached = getCachedKeepToken();
    if (cached) {
      setToken(cached);
    }
  }, []);

  // Fetch lists whenever token is available
  useEffect(() => {
    if (token) {
      fetchNotes();
    }
  }, [token]);

  const handleConnect = async () => {
    try {
      setApiError(null);
      const activeToken = await signInWithGoogleForKeep();
      setToken(activeToken);
    } catch (err: any) {
      console.error("Keep OAuth flow rejected:", err);
      setApiError({ message: err.message || "OAuth login cancelled by user." });
    }
  };

  const handleDisconnect = () => {
    setCachedKeepToken(null);
    setToken(null);
    setNotes([]);
  };

  const fetchNotes = async () => {
    if (!token) return;
    setLoadingNotes(true);
    setApiError(null);
    try {
      // Fetch notes from google keep REST api
      const res = await fetch('https://keep.googleapis.com/v1/notes?pageSize=100', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setNotes(data.notes || []);
      } else {
        setApiError({
          message: data.error?.message || "Unauthorized access to Google Keep. Ensure Keep API is enabled in your Google Cloud Console.",
          code: data.error?.code,
          status: data.error?.status
        });
      }
    } catch (err: any) {
      setApiError({ message: "Network connection failure to Google APIs." });
    } finally {
      setLoadingNotes(false);
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    
    setCreatingNote(true);
    setApiError(null);
    try {
      const res = await fetch('https://keep.googleapis.com/v1/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: noteTitle.trim(),
          body: {
            text: {
              text: noteBody.trim()
            }
          }
        })
      });
      
      const data = await res.json();
      if (res.ok) {
        // Success
        setNoteTitle('');
        setNoteBody('');
        setShowCreateModal(false);
        setNotes((prev) => [data, ...prev]);
      } else {
        alert(`Error: ${data.error?.message || 'Failed to dispatch note to Google Keep.'}`);
      }
    } catch (err) {
      console.error("Failed to create Keep note:", err);
    } finally {
      setCreatingNote(false);
    }
  };

  const handleDeleteNote = async (noteName: string) => {
    if (!token) return;
    if (!window.confirm("Are you sure you want to delete this note from Google Keep?")) return;

    setDeletingNoteName(noteName);
    try {
      const res = await fetch(`https://keep.googleapis.com/v1/${noteName}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (res.ok) {
        setNotes((prev) => prev.filter(n => n.name !== noteName));
      } else {
        const data = await res.json();
        alert(`Error: ${data.error?.message || 'Failed to delete note from Google Keep.'}`);
      }
    } catch (err) {
      console.error("Failed to delete Note from Keep:", err);
    } finally {
      setDeletingNoteName(null);
    }
  };

  // Filter notes on search
  const filteredNotes = notes.filter(n => {
    const titleMatch = (n.title || '').toLowerCase().includes(searchQuery.toLowerCase());
    const bodyMatch = (n.body?.text?.text || '').toLowerCase().includes(searchQuery.toLowerCase());
    return titleMatch || bodyMatch;
  });

  return (
    <div className="min-h-[500px] bg-[#020617] rounded-[32px] border border-white/5 p-6 md:p-8 relative overflow-hidden backdrop-blur-xl">
      {/* Background glow lines */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-amber-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-yellow-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 mb-6 gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-black uppercase tracking-widest font-mono mb-2">
            <Layers className="w-3.5 h-3.5" />
            Google Keep Integration Core
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight font-display">
            Workspace <span className="text-amber-500">Google Keep Notes</span>
          </h2>
        </div>

        {token && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-[9px] uppercase tracking-widest font-bold">
              <StickyNote className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              Keep Gateway Active
            </div>
            <button 
              onClick={handleDisconnect}
              className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 transition-all font-mono text-[8px] uppercase tracking-widest font-extrabold"
            >
              Disconnect
            </button>
          </div>
        )}
      </div>

      {/* Non-Authenticated / Connect Area */}
      {!token ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-6">
          <div className="w-20 h-20 rounded-[24px] bg-white/5 flex items-center justify-center border border-white/10 shadow-3xl text-amber-400">
            <FileText className="w-10 h-10 animate-pulse" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-lg font-black text-white uppercase tracking-wider font-mono">Connect Keep Workspace Notes</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              To create, read, and delete your authentic Google Keep notes inside the platform, authenticate your Google account securely.
            </p>
          </div>
          <div className="pt-2">
            <button 
              onClick={handleConnect}
              className="gsi-material-button text-xs font-bold transition-all transform hover:scale-[1.02]"
            >
              <div className="gsi-material-button-state"></div>
              <div className="gsi-material-button-content-wrapper bg-amber-500 hover:bg-amber-400 rounded-2xl p-[1px] shadow-xl shadow-amber-500/10">
                <div className="flex items-center gap-3 bg-[#020617] px-5 py-3 rounded-2xl text-white">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }} className="w-4 h-4">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest">Connect Google Keep Gateway</span>
                </div>
              </div>
            </button>
          </div>
          {apiError && (
            <div className="max-w-lg p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 font-mono text-[11px] flex gap-3 text-left">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold uppercase tracking-wider mb-1">Authorization Action Rejected</p>
                <p className="text-slate-400 font-sans leading-relaxed">{apiError.message}</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Authenticated Keep Workspace */
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            {/* Search Input */}
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="SEARCH GOOGLE KEEP NOTES..."
                className="w-full bg-[#070b1e]/50 text-white font-mono text-[10px] font-bold uppercase tracking-widest pl-10 pr-4 py-2.5 rounded-xl border border-white/5 outline-none focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 transition-all placeholder:text-zinc-650"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button 
                onClick={fetchNotes}
                className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all flex items-center justify-center"
                title="Sync Keep Notes"
              >
                <RefreshCw className={`w-4 h-4 ${loadingNotes ? 'animate-spin' : ''}`} />
              </button>
              
              <button 
                onClick={() => setShowCreateModal(true)}
                className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-amber-500 text-black text-[10px] font-black uppercase tracking-widest hover:bg-amber-400 transition-all flex items-center justify-center gap-2 font-mono shadow-lg shadow-amber-500/10"
              >
                <Plus className="w-4 h-4" />
                Deploy Note
              </button>
            </div>
          </div>

          {/* Warning Banner if API is not activated */}
          {apiError && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-[11px] space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-405 mt-0.5 animate-pulse" />
                <div>
                  <p className="font-bold uppercase tracking-wider">Workspace Error: Keep Google API Inactive</p>
                  <p className="font-sans text-slate-400 leading-relaxed mt-1">
                    {apiError.message.includes('not been used in project') ? (
                      <span>
                        The <strong>Google Keep API</strong> must be enabled in your Google Cloud Project <code>({auth.currentUser?.email})</code> to list or update notes.
                      </span>
                    ) : (
                      apiError.message
                    )}
                  </p>
                </div>
              </div>
              {apiError.message.includes('not been used in project') && (
                <div className="pt-2 border-t border-amber-500/10 flex flex-wrap gap-3 items-center justify-between text-[10px]">
                  <span className="text-slate-500 font-sans">Once enabled, click refresh to pull current workspace notes.</span>
                  <a 
                    href="https://console.cloud.google.com/apis/library/keep.googleapis.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 hover:text-black text-amber-400 font-mono font-bold uppercase transition-all flex items-center gap-1"
                  >
                    Activate in Cloud Console <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Notes Grid */}
          {loadingNotes ? (
            <div className="flex flex-col items-center justify-center py-24 space-y-3">
              <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
              <span className="text-[10px] font-black font-mono text-zinc-500 uppercase tracking-widest animate-pulse">Decrypting safe journal...</span>
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="text-center py-20 px-4 border border-dashed border-white/5 rounded-3xl bg-[#050817]/40">
              <FileText className="w-12 h-12 mx-auto text-zinc-700 mb-3" />
              <p className="text-xs font-black font-mono text-zinc-500 uppercase tracking-widest">No keep notes found</p>
              <p className="text-slate-400 text-xs mt-1.5 max-w-sm mx-auto">
                {searchQuery ? "No workspace notes match your filter query string." : "Your Google Keep is empty or needs configured notes. Launch a fresh note card upward!"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredNotes.map((note) => (
                <motion.div
                  key={note.name}
                  layoutId={note.name}
                  className="bg-[#0b1026]/80 border border-white/5 p-5 rounded-2xl relative overflow-hidden group flex flex-col justify-between hover:border-amber-500/20 transition-all duration-300"
                >
                  {/* Color strip accent */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500/30 group-hover:bg-amber-500 transition-colors" />

                  {/* Title & Actions */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono line-clamp-2">
                        {note.title || "Untitled Desk Note"}
                      </h4>
                      <button 
                        onClick={() => handleDeleteNote(note.name)}
                        disabled={deletingNoteName === note.name}
                        className="p-1 px-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:text-white hover:bg-red-500 transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 duration-200"
                        title="Delete note"
                      >
                        {deletingNoteName === note.name ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <p className="text-slate-300 text-[11px] leading-relaxed font-sans whitespace-pre-wrap line-clamp-6">
                      {note.body?.text?.text || <span className="italic text-zinc-650 font-mono text-[9px]">[No text content]</span>}
                    </p>
                  </div>

                  {/* Meta Details */}
                  <div className="pt-3 border-t border-white/5 flex items-center justify-between text-[8px] font-mono text-zinc-500">
                    <span className="uppercase font-bold">
                      {note.name.replace('notes/', 'ID: ')}
                    </span>
                    {note.updateTime && (
                      <span className="flex items-center gap-1 font-bold">
                        <Calendar className="w-3 h-3" />
                        {new Date(note.updateTime).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREATE NOTE DIALOG MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#070b1e] border border-white/10 p-6 rounded-[24px] max-w-lg w-full shadow-3xl text-left space-y-4"
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <PlusCircle className="w-4.5 h-4.5 text-amber-400 animate-pulse" />
                  <span className="text-xs font-black text-white uppercase tracking-widest font-mono">Deploy Keep Workspace Note</span>
                </div>
                <button 
                  onClick={() => setShowCreateModal(false)}
                  className="text-zinc-500 hover:text-white transition-colors text-xs font-bold font-mono"
                >
                  [CLOSE]
                </button>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
                Pushing a new note card securely archives it in your enterprise or workspace official Google Keep catalog.
              </p>

              <form onSubmit={handleCreateNote} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">Note Header Title</label>
                  <input 
                    type="text"
                    required
                    maxLength={150}
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="ENTER TITLE..."
                    className="w-full bg-[#030617] text-white font-mono text-[11px] font-bold uppercase tracking-widest px-3.5 py-3 rounded-xl border border-white/10 outline-none focus:border-amber-500/50 transition-all placeholder:text-zinc-700"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">Note Content Body</label>
                  <textarea 
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    rows={4}
                    placeholder="ENTER CONTENT STATEMENT SHAPE..."
                    className="w-full bg-[#030617] text-white font-sans text-xs leading-relaxed px-3.5 py-3 rounded-xl border border-white/10 outline-none focus:border-amber-500/50 transition-all placeholder:text-zinc-700"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button 
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 font-mono text-[9px] uppercase tracking-widest font-black hover:bg-white/10 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={creatingNote || !noteTitle.trim()}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 text-black font-mono text-[9px] uppercase tracking-widest font-black hover:bg-amber-400 transition-all flex items-center gap-2 shadow-lg shadow-amber-500/20"
                  >
                    {creatingNote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    Deploy Note
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
