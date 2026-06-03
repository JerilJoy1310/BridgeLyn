import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Send, 
  Users, 
  PlusCircle, 
  RefreshCw, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight,
  Sparkles,
  Hash,
  Lock,
  Globe,
  ExternalLink,
  MessageCircle,
  Clock,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { auth, db, getCachedChatToken, setCachedChatToken, signInWithGoogleForChat } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';

interface ChatSpace {
  name: string;
  displayName?: string;
  spaceType?: string;
  singleUserBotMention?: boolean;
}

interface ChatMessage {
  name: string;
  text: string;
  createTime: string;
  sender: {
    name: string;
    displayName: string;
    avatarUrl?: string;
    type: string;
  };
}

interface BridgelynUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  isAuthorized?: boolean;
}

export default function BridgelynChat() {
  const [token, setToken] = useState<string | null>(getCachedChatToken());
  const [spaces, setSpaces] = useState<ChatSpace[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<ChatSpace | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usersList, setUsersList] = useState<BridgelynUser[]>([]);
  
  // UI Loading States
  const [loadingSpaces, setLoadingSpaces] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [creatingSpace, setCreatingSpace] = useState(false);
  
  // Input fields
  const [messageInput, setMessageInput] = useState('');
  const [newSpaceName, setNewSpaceName] = useState('');
  const [searchSpaceQuery, setSearchSpaceQuery] = useState('');
  
  // API Errors
  const [apiError, setApiError] = useState<{ message: string; code?: number; status?: string } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // Confirmation state (for mutate/sending rule compliance)
  const [pendingConfirmMessage, setPendingConfirmMessage] = useState<string | null>(null);
  const [requireConfirm, setRequireConfirm] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load Bridgelyn directory users from Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snap) => {
      const u: BridgelynUser[] = [];
      snap.forEach((doc) => {
        const d = doc.data();
        u.push({
          id: doc.id,
          email: d.email || '',
          firstName: d.firstName || '',
          lastName: d.lastName || '',
          role: d.role || '',
          isAuthorized: d.isAuthorized || false
        });
      });
      setUsersList(u);
    }, (err) => {
      console.error("Failed to load platform users:", err);
    });
    return () => unsub();
  }, []);

  // Sync token state on mount
  useEffect(() => {
    const cached = getCachedChatToken();
    if (cached) {
      setToken(cached);
    }
  }, []);

  // Fetch lists whenever token is available
  useEffect(() => {
    if (token) {
      fetchSpaces();
    }
  }, [token]);

  // Fetch messages whenever selectedSpace changes
  useEffect(() => {
    if (token && selectedSpace) {
      fetchMessages(selectedSpace.name);
    } else {
      setMessages([]);
    }
  }, [selectedSpace, token]);

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleConnect = async () => {
    try {
      setApiError(null);
      const activeToken = await signInWithGoogleForChat();
      setToken(activeToken);
    } catch (err: any) {
      console.error("OAuth flow aborted or rejected:", err);
      setApiError({ message: err.message || "OAuth login cancelled by user." });
    }
  };

  const handleDisconnect = () => {
    setCachedChatToken(null);
    setToken(null);
    setSpaces([]);
    setSelectedSpace(null);
    setMessages([]);
  };

  const fetchSpaces = async () => {
    if (!token) return;
    setLoadingSpaces(true);
    setApiError(null);
    try {
      const res = await fetch('https://chat.googleapis.com/v1/spaces', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setSpaces(data.spaces || []);
      } else {
        setApiError({
          message: data.error?.message || "Unauthorized access.",
          code: data.error?.code,
          status: data.error?.status
        });
      }
    } catch (err: any) {
      setApiError({ message: "Network connection failure to Google APIs." });
    } finally {
      setLoadingSpaces(false);
    }
  };

  const fetchMessages = async (spaceName: string) => {
    if (!token) return;
    setLoadingMessages(true);
    try {
      const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=100`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        // Sort chronologically ascending
        const pageMessages: ChatMessage[] = data.messages || [];
        pageMessages.sort((a, b) => new Date(a.createTime).getTime() - new Date(b.createTime).getTime());
        setMessages(pageMessages);
      } else {
        console.error("Failed to load messages", data.error);
      }
    } catch (err) {
      console.error("Network error loading messages", err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const initiateSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedSpace) return;
    
    if (requireConfirm) {
      setPendingConfirmMessage(messageInput.trim());
    } else {
      executeSendMessage(messageInput.trim());
    }
  };

  const executeSendMessage = async (textToSend: string) => {
    if (!selectedSpace || !token) return;
    setSendingMessage(true);
    setPendingConfirmMessage(null);
    try {
      const res = await fetch(`https://chat.googleapis.com/v1/${selectedSpace.name}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          text: textToSend
        })
      });
      const data = await res.json();
      if (res.ok) {
        setMessageInput('');
        setMessages((prev) => [...prev, data]);
      } else {
        alert(`Error: ${data.error?.message || 'Failed to dispatch message.'}`);
      }
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpaceName.trim() || !token) return;
    setCreatingSpace(true);
    try {
      const res = await fetch('https://chat.googleapis.com/v1/spaces', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          spaceType: 'SPACE',
          displayName: newSpaceName.trim()
        })
      });
      const data = await res.json();
      if (res.ok) {
        setNewSpaceName('');
        setShowCreateModal(false);
        // Prepend new space and select it
        setSpaces((prev) => [data, ...prev]);
        setSelectedSpace(data);
        fetchSpaces();
      } else {
        alert(`Error configuring space: ${data.error?.message || 'Unauthorized or failed'}`);
      }
    } catch (err) {
      console.error("Failed to create room", err);
    } finally {
      setCreatingSpace(false);
    }
  };

  // Filter spaces on search
  const filteredSpaces = spaces.filter(s => 
    (s.displayName || s.name).toLowerCase().includes(searchSpaceQuery.toLowerCase())
  );

  return (
    <div className="min-h-[500px] bg-[#020617] rounded-[32px] border border-white/5 p-6 md:p-8 relative overflow-hidden backdrop-blur-xl">
      {/* Background glow lines */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 mb-6 gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest font-mono mb-2">
            <Globe className="w-3.5 h-3.5" />
            Google Chat Network Core
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight font-display">
            Secure <span className="text-blue-500">Bridgelyn Workspace Chat</span>
          </h2>
        </div>

        {token && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[9px] uppercase tracking-widest font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Connected Gateway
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
          <div className="w-20 h-20 rounded-[24px] bg-white/5 flex items-center justify-center border border-white/10 shadow-3xl text-blue-400">
            <MessageSquare className="w-10 h-10 animate-pulse" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-lg font-black text-white uppercase tracking-wider font-mono">Connect Workspace Account</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              To load, list, and participate in authentic Google Chat spaces with your mentors, colleague, and cohort members, authenticate your workspace account securely.
            </p>
          </div>
          <div className="pt-2">
            <button 
              onClick={handleConnect}
              className="gsi-material-button text-xs font-bold transition-all transform hover:scale-[1.02]"
            >
              <div className="gsi-material-button-state"></div>
              <div className="gsi-material-button-content-wrapper bg-blue-600 hover:bg-blue-500 rounded-2xl p-[1px] shadow-xl shadow-blue-500/10">
                <div className="flex items-center gap-3 bg-[#020617] px-5 py-3 rounded-2xl text-white">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }} className="w-4 h-4">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest">Connect Google Chat Gateway</span>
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
        /* Authenticated Main Area */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
          {/* LEFT SIDEBAR: Spaces List */}
          <div className="lg:col-span-4 flex flex-col space-y-4 lg:border-r border-white/5 lg:pr-6">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8] font-mono flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-400" />
                Active Spaces
              </div>
              <button 
                onClick={() => fetchSpaces()}
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all"
                title="Refresh rooms"
              >
                <RefreshCw className={`w-3 h-3 ${loadingSpaces ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Live Search */}
            <input 
              type="text"
              value={searchSpaceQuery}
              onChange={(e) => setSearchSpaceQuery(e.target.value)}
              placeholder="FILTER ROOMS..."
              className="w-full bg-[#070b1e]/50 text-white font-mono text-[10px] font-bold uppercase tracking-widest px-3 py-2.5 rounded-xl border border-white/5 outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all placeholder:text-zinc-600"
            />

            {/* Create Named Space Room button */}
            <button 
              onClick={() => setShowCreateModal(true)}
              className="w-full py-2.5 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[9px] font-black uppercase tracking-widest hover:bg-blue-600/20 hover:text-white transition-all flex items-center justify-center gap-2 font-mono shadow-md shadow-blue-600/5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Deploy New Space
            </button>

            {/* Space List Area */}
            <div className="flex-1 overflow-y-auto max-h-[350px] space-y-1.5 pr-2 custom-scrollbar">
              {loadingSpaces ? (
                <div className="flex flex-col items-center justify-center py-10 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                  <span className="text-[9px] font-black font-mono text-zinc-600 uppercase tracking-widest">Querying rooms...</span>
                </div>
              ) : filteredSpaces.length === 0 ? (
                <div className="text-center py-12 px-4 border border-dashed border-white/5 rounded-2xl">
                  <MessageCircle className="w-8 h-8 mx-auto text-zinc-600 mb-2" />
                  <p className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">No active spaces found</p>
                  <p className="text-[10px] text-zinc-600 mt-1">Deploy a new channel workspace to launch discussions.</p>
                </div>
              ) : (
                filteredSpaces.map((space) => {
                  const isSelected = selectedSpace?.name === space.name;
                  return (
                    <button
                      key={space.name}
                      onClick={() => {
                        setSelectedSpace(space);
                        setApiError(null);
                      }}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between group ${
                        isSelected 
                        ? 'bg-blue-600/10 border-blue-500/30 text-white' 
                        : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isSelected ? 'bg-blue-500/20 text-blue-400' : 'bg-[#070b1e] text-slate-400'}`}>
                          <Hash className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[11px] font-bold font-sans tracking-wide line-clamp-1">
                            {space.displayName || "Direct Chat Room"}
                          </span>
                          <span className="text-[8px] font-bold font-mono text-zinc-500 uppercase tracking-wider">
                            {space.name.replace('spaces/', 'ID: ')}
                          </span>
                        </div>
                      </div>
                      <ChevronRightIcon className={`w-3.5 h-3.5 text-slate-500 transition-transform ${isSelected ? 'translate-x-1 text-blue-400' : 'group-hover:translate-x-0.5'}`} />
                    </button>
                  );
                })
              )}
            </div>

            {/* Platform Directory widget */}
            <div className="bg-[#070b1e]/50 border border-white/5 rounded-2xl p-3 space-y-2 mt-auto">
              <span className="text-[8px] font-black font-mono text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                <UserCheck className="w-3 h-3 text-emerald-400" />
                Active Platform Members ({usersList.length})
              </span>
              <div className="flex flex-wrap gap-1 max-h-[85px] overflow-y-auto">
                {usersList.map((usr) => (
                  <div 
                    key={usr.id} 
                    className="px-2 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/10 text-[8px] font-mono uppercase tracking-wider flex items-center gap-1"
                    title={`${usr.firstName} ${usr.lastName} (${usr.role})`}
                  >
                    <div className={`w-1 h-1 rounded-full ${usr.isAuthorized ? 'bg-emerald-500' : 'bg-slate-500'}`} />
                    {usr.firstName || usr.email.split('@')[0]}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT VIEW: Messaging Console */}
          <div className="lg:col-span-8 flex flex-col min-h-[500px]">
            {/* Show API Google Chat activation warning if applicable */}
            {apiError && (
              <div className="mb-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-[11px] space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-400 mt-1 animate-pulse" />
                  <div>
                    <p className="font-bold uppercase tracking-wider">GCP Resource Error: API Not Activated</p>
                    <p className="font-sans text-slate-400 leading-relaxed mt-1">
                      {apiError.message.includes('not been used in project') ? (
                        <span>
                          The <strong>Google Chat API</strong> must be enabled on your Google Cloud Project <code>({auth.currentUser?.email})</code> before making requests.
                        </span>
                      ) : (
                        apiError.message
                      )}
                    </p>
                  </div>
                </div>
                {apiError.message.includes('not been used in project') && (
                  <div className="pt-2 border-t border-amber-500/10 flex flex-wrap gap-3 items-center justify-between text-[10px]">
                    <span className="text-slate-500 font-sans">Once enabled, click refresh to loaded active workspaces.</span>
                    <a 
                      href="https://console.cloud.google.com/apis/library/chat.googleapis.com" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-black font-mono font-bold uppercase transition-all flex items-center gap-1"
                    >
                      Enable in Cloud Console <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {selectedSpace ? (
              <div className="flex-1 flex flex-col bg-white/5 border border-white/5 rounded-[24px] p-4 relative overflow-hidden">
                {/* Active Space Header */}
                <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
                      <MessageSquare className="w-4.5 h-4.5 animate-pulse" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono">
                        {selectedSpace.displayName || "Active Workspace Channel"}
                      </h4>
                      <p className="text-[7.5px] font-bold font-mono text-zinc-500 tracking-wider">
                        ROUTING DOMAIN: chat.googleapis.com • {selectedSpace.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
                    <span className="text-[8px] font-bold font-mono text-blue-400 uppercase tracking-widest">Active Sink</span>
                  </div>
                </div>

                {/* Messages Timeline */}
                <div className="flex-1 overflow-y-auto max-h-[350px] space-y-4 mb-4 pr-2 custom-scrollbar flex flex-col justify-end">
                  {loadingMessages ? (
                    <div className="flex flex-col items-center justify-center py-20 space-y-2 my-auto">
                      <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                      <span className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">Decrypting feed...</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-16 px-4 my-auto">
                      <MessageCircle className="w-10 h-10 mx-auto text-zinc-700 mb-2" />
                      <p className="text-[10px] font-black font-mono text-zinc-500 uppercase tracking-widest">Empty communication timeline</p>
                      <p className="text-xs text-zinc-600 mt-1 max-w-sm mx-auto">No prior messages broadcast in this workspace. Send the initial ping to ignite the conversation.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 overflow-y-auto">
                      {messages.map((msg, index) => {
                        const isMe = msg.sender?.displayName?.toLowerCase() === auth.currentUser?.displayName?.toLowerCase() || 
                                     msg.sender?.name?.includes('users/me') ||
                                     msg.sender?.displayName?.replace(/\s/g, '').toLowerCase() === auth.currentUser?.email?.split('@')[0].toLowerCase();
                        
                        return (
                          <div 
                            key={msg.name || index} 
                            className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                          >
                            <div className="flex items-center gap-1.5 mb-1 text-[8.5px] text-zinc-500 font-mono text-xs">
                              <span className="font-bold text-slate-400 truncate max-w-[120px]">
                                {msg.sender?.displayName || "Workspace Colleague"}
                              </span>
                              <span>•</span>
                              <Clock className="w-2.5 h-2.5 inline" />
                              <span>{new Date(msg.createTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>

                            <div 
                              className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-[11px] leading-relaxed font-sans border shadow-sm ${
                                isMe 
                                ? 'bg-blue-600 border-blue-500 text-white rounded-tr-none' 
                                : 'bg-[#070b1e] border-white/5 text-slate-300 rounded-tl-none'
                              }`}
                            >
                              {msg.text}
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </div>

                {/* Compliance Confirmation Area */}
                {pendingConfirmMessage && (
                  <div className="p-3 bg-blue-950/80 border border-blue-500/30 rounded-2xl mb-3 flex items-center justify-between text-[10px] font-mono">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="text-slate-300">Are you sure you want to broadcast this message to Google Chat?</span>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setPendingConfirmMessage(null)}
                        className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 uppercase font-black"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={() => executeSendMessage(pendingConfirmMessage)}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white uppercase font-black"
                      >
                        Confirm & Dispatch
                      </button>
                    </div>
                  </div>
                )}

                {/* Message Send Form */}
                <form onSubmit={initiateSendMessage} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={messageInput}
                    disabled={sendingMessage || !!pendingConfirmMessage}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="ENTER SECURE SIGNAL TRANSMISSION..."
                    className="flex-1 bg-[#050817] text-white font-mono text-[10.5px] font-bold uppercase tracking-widest px-4 py-3 rounded-xl border border-white/10 outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all placeholder:text-zinc-600"
                  />
                  <button
                    type="submit"
                    disabled={!messageInput.trim() || sendingMessage || !!pendingConfirmMessage}
                    className="p-3 rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-all disabled:bg-zinc-800 disabled:text-zinc-650 flex items-center justify-center shrink-0"
                    title="Send message"
                  >
                    {sendingMessage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </form>

                {/* Confirmation Toggle Switch (Workspace compliance safety rule) */}
                <div className="flex items-center gap-2 mt-3 justify-end">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input 
                      type="checkbox"
                      checked={requireConfirm}
                      onChange={() => setRequireConfirm(prev => !prev)}
                      className="w-3 h-3 appearance-none border border-white/20 bg-white/5 checked:bg-blue-600 checked:border-blue-500 rounded cursor-pointer relative"
                    />
                    <span className="text-[7.5px] font-bold font-mono text-zinc-500 uppercase tracking-widest hover:text-zinc-400 transition-colors">
                      Require outbound broadcast safety confirmation
                    </span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-white/5 rounded-[24px] p-8 text-center bg-white/5 relative overflow-hidden min-h-[420px]">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-[40px]" />
                <MessageSquare className="w-12 h-12 text-slate-700 mb-4 animate-bounce" />
                <h4 className="text-sm font-black text-white uppercase tracking-wider font-mono">No Workspace Room Selected</h4>
                <p className="text-xs text-slate-400 mt-2 max-w-sm leading-relaxed">
                  Select an active room or group conversation from the navigation pane on the left, or deploy a new channel room. All messages are securely routed via official Google Chat API.
                </p>
                <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
                  <button 
                    onClick={() => setShowCreateModal(true)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-mono text-[9px] uppercase tracking-widest font-bold transition-all shadow-lg shadow-blue-500/20"
                  >
                    Deploy New Channel
                  </button>
                  <button 
                    onClick={() => fetchSpaces()}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 text-slate-300 font-mono text-[9px] uppercase tracking-widest font-bold transition-all"
                  >
                    Refresh Spaces List
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE SPACE DIALOG MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#070b1e] border border-white/10 p-6 rounded-[24px] max-w-md w-full shadow-3xl text-left space-y-4"
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <PlusCircle className="w-4.5 h-4.5 text-blue-400 animate-pulse" />
                  <span className="text-xs font-black text-white uppercase tracking-widest font-mono">Setup Room Space</span>
                </div>
                <button 
                  onClick={() => setShowCreateModal(false)}
                  className="text-zinc-500 hover:text-white transition-colors text-xs font-bold font-mono"
                >
                  [CLOSE]
                </button>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
                Deploying a new space creates a fresh Google Chat room channel on your workspace account. Give it a distinct topic name such as <code>Bridgelyn General</code> or <code>Cohort Matchup Room</code>.
              </p>

              <form onSubmit={handleCreateSpace} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">Space Room Name</label>
                  <input 
                    type="text"
                    required
                    maxLength={100}
                    value={newSpaceName}
                    onChange={(e) => setNewSpaceName(e.target.value)}
                    placeholder="ENTER CHANNEL SLUG..."
                    className="w-full bg-[#030617] text-white font-mono text-[11px] font-bold uppercase tracking-widest px-3.5 py-3 rounded-xl border border-white/10 outline-none focus:border-blue-500/50 transition-all placeholder:text-zinc-700"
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
                    disabled={creatingSpace || !newSpaceName.trim()}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-mono text-[9px] uppercase tracking-widest font-black hover:bg-blue-500 transition-all flex items-center gap-2 shadow-lg shadow-blue-500/20"
                  >
                    {creatingSpace ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    Deploy Space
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

// Inline fallback helpers for missing Lucide icons or unique paths
function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
