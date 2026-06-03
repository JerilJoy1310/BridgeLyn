import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Send, 
  Plus, 
  RefreshCw, 
  Loader2, 
  AlertTriangle, 
  Search, 
  Hash, 
  X, 
  Users, 
  ExternalLink, 
  Compass, 
  ArrowRight,
  Sparkles,
  Info
} from 'lucide-react';
import { auth, getCachedChatToken, setCachedChatToken, signInWithGoogleForChat } from '../firebase';

interface ChatSpace {
  name: string; // e.g. "spaces/AAAAMMMM"
  displayName?: string;
  type?: 'ROOM' | 'DM';
  spaceType?: 'SPACE' | 'DIRECT_MESSAGE';
  singleUserLookupEnabled?: boolean;
}

interface ChatMessage {
  name: string; // e.g. "spaces/AAAAMMMM/messages/XXXXXX"
  sender?: {
    name: string;
    displayName?: string;
    avatarUrl?: string;
    type?: 'HUMAN' | 'BOT';
  };
  text?: string;
  createTime?: string;
}

export default function GoogleChat() {
  const [token, setToken] = useState<string | null>(getCachedChatToken());
  const [spaces, setSpaces] = useState<ChatSpace[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<ChatSpace | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  
  // UI states
  const [loadingSpaces, setLoadingSpaces] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [creatingSpace, setCreatingSpace] = useState(false);
  
  // Inputs
  const [searchQuery, setSearchQuery] = useState('');
  const [newMessageText, setNewMessageText] = useState('');
  const [newSpaceName, setNewSpaceName] = useState('');
  
  // Modals / Dropdowns
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // API Errors
  const [apiError, setApiError] = useState<{ message: string; code?: number; status?: string } | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Sync token state on mount
  useEffect(() => {
    const cached = getCachedChatToken();
    if (cached) {
      setToken(cached);
    }
  }, []);

  // Fetch spaces whenever token is available
  useEffect(() => {
    if (token) {
      fetchSpaces();
    }
  }, [token]);

  // Fetch messages when a space is selected
  useEffect(() => {
    if (token && selectedSpace) {
      fetchMessages(selectedSpace.name);
      
      // Setup periodic polling for new messages (every 5 seconds) while space is active
      const interval = setInterval(() => {
        pollMessages(selectedSpace.name);
      }, 5000);
      
      return () => clearInterval(interval);
    } else {
      setMessages([]);
    }
  }, [token, selectedSpace]);

  // Scroll to bottom on messages load
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleConnect = async () => {
    try {
      setApiError(null);
      const activeToken = await signInWithGoogleForChat();
      setToken(activeToken);
    } catch (err: any) {
      console.error("Google Chat OAuth flow rejected:", err);
      setApiError({ message: err.message || "OAuth credentials rejected." });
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
      const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=100', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setSpaces(data.spaces || []);
        // Automatically select first space if none is selected
        if (data.spaces?.length > 0 && !selectedSpace) {
          setSelectedSpace(data.spaces[0]);
        }
      } else {
        setApiError({
          message: data.error?.message || "Unauthorized access to Google Chat. Please ensure Google Chat API is enabled in Google Cloud Console.",
          code: data.error?.code,
          status: data.error?.status
        });
      }
    } catch (err) {
      setApiError({ message: "Network connection failure to Google Chat Workspace." });
    } finally {
      setLoadingSpaces(false);
    }
  };

  const fetchMessages = async (spaceName: string) => {
    if (!token) return;
    setLoadingMessages(true);
    try {
      const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=50`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        // Reverse so chronological matches chat flow
        const sorted = (data.messages || []).slice().reverse();
        setMessages(sorted);
      } else {
        console.error("Failed to load messages:", data.error);
      }
    } catch (err) {
      console.error("Network error while loading messages:", err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const pollMessages = async (spaceName: string) => {
    if (!token) return;
    try {
      const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=20`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        const sorted = (data.messages || []).slice().reverse();
        // Compare values or simply update if lengths or items change
        setMessages(sorted);
      }
    } catch (err) {
      console.warn("Polling message check failed", err);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedSpace || !newMessageText.trim()) return;

    setSendingMsg(true);
    const textToSend = newMessageText.trim();
    setNewMessageText('');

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
        setMessages((prev) => [...prev, data]);
      } else {
        alert(`Google Chat Error: ${data.error?.message || 'Failed to dispatch message.'}`);
      }
    } catch (err) {
      console.error("Error dispatching chat message:", err);
    } finally {
      setSendingMsg(false);
    }
  };

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newSpaceName.trim()) return;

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
        setSpaces((prev) => [data, ...prev]);
        setSelectedSpace(data);
      } else {
        alert(`Google Chat Error: ${data.error?.message || 'Failed to create room.'}`);
      }
    } catch (err) {
      console.error("Error creating space room:", err);
    } finally {
      setCreatingSpace(false);
    }
  };

  const filteredSpaces = spaces.filter(s => 
    (s.displayName || 'Direct Message').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div id="google-chat-workspace" className="bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-xl min-h-[600px] flex flex-col">
      
      {/* Header Banner */}
      <div className="p-6 md:p-8 border-b border-zinc-800 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-zinc-950 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white font-display flex items-center gap-2">
              <MessageSquare className="w-6 h-6 text-emerald-400" /> Google Chat Workspace
            </h2>
          </div>
          <p className="text-sm text-zinc-400">
            Real-time collaboration across Google Space channels and active workplace team rooms.
          </p>
        </div>

        <div className="flex gap-3">
          {token && (
            <button
              onClick={handleDisconnect}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 transition"
            >
              Sign out Google Workspace
            </button>
          )}
          <a
            href="https://chat.google.com"
            target="_blank"
            referrerPolicy="no-referrer"
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-lg shadow-emerald-600/10 transition"
          >
            Launch Chat app <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Connection Gate */}
      {!token ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 md:p-16 text-center max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-6">
            <MessageSquare className="w-8 h-8 text-emerald-400 animate-pulse" />
          </div>
          <h3 className="text-lg md:text-xl font-bold text-white mb-2 font-display">Connect Google Chat Account</h3>
          <p className="text-sm text-zinc-400 mb-8 leading-relaxed">
            Bridge your corporate or educational Google Chat workspaces directly onto Bridgelyn. 
            Once authorized, you can coordinate across team channels, read transcripts, and send status updates in real-time.
          </p>

          <button 
            onClick={handleConnect}
            className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2 font-mono text-sm max-w-xs"
          >
            <Sparkles className="w-4 h-4 text-emerald-900" /> AUTHORIZE CHAT ACCESS
          </button>

          {apiError && (
            <div className="mt-8 p-4 bg-rose-500/15 border border-rose-500/20 rounded-2xl flex items-start gap-3 text-left">
              <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-rose-300 font-semibold mb-1">Authorization issue</p>
                <p className="text-xs text-zinc-400">{apiError.message}</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col md:flex-row min-h-[500px]">
          
          {/* Sidebar - Spaces List */}
          <div className="w-full md:w-80 border-r border-zinc-800 flex flex-col bg-zinc-950/40">
            <div className="p-4 border-b border-zinc-800 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">My Spaces</span>
                <div className="flex gap-1">
                  <button 
                    onClick={fetchSpaces}
                    disabled={loadingSpaces}
                    className="p-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 transition"
                    title="Refresh Spaces"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingSpaces ? 'animate-spin' : ''}`} />
                  </button>
                  <button 
                    onClick={() => setShowCreateModal(true)}
                    className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition"
                    title="New Space Chamber"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Spaces Search */}
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Filter chat spaces..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 pl-9 pr-4 text-xs text-zinc-300 placeholder-zinc-500 focus:outline-none focus:border-zinc-700 transition"
                />
              </div>
            </div>

            {/* Spaces list */}
            <div className="flex-1 overflow-y-auto max-h-[300px] md:max-h-[500px] p-2 space-y-1">
              {loadingSpaces && spaces.length === 0 ? (
                <div className="p-8 text-center text-zinc-500 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
                  <span className="text-xs">Loading active channels...</span>
                </div>
              ) : filteredSpaces.length === 0 ? (
                <div className="p-8 text-center text-zinc-500 text-xs">
                  No chat spaces registered. Click "+" to provision a new channel room.
                </div>
              ) : (
                filteredSpaces.map((space) => {
                  const isActive = selectedSpace?.name === space.name;
                  return (
                    <button
                      key={space.name}
                      onClick={() => {
                        setSelectedSpace(space);
                        setApiError(null);
                      }}
                      className={`w-full text-left p-3 rounded-xl transition flex items-center justify-between group ${
                        isActive 
                          ? 'bg-emerald-600/10 border border-emerald-500/20 text-emerald-400' 
                          : 'text-zinc-400 hover:bg-zinc-900 hover:text-white border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <Hash className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-emerald-400' : 'text-zinc-600'}`} />
                        <span className="text-xs font-semibold truncate">
                          {space.displayName || 'Unnamed space channel'}
                        </span>
                      </div>
                      <span className="text-[10px] uppercase font-bold text-zinc-600 tracking-wider group-hover:block hidden">
                        {space.spaceType === 'DIRECT_MESSAGE' ? 'DM' : 'Room'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Chat Pane */}
          <div className="flex-1 flex flex-col bg-zinc-950/20">
            {selectedSpace ? (
              <>
                {/* Active Space Banner */}
                <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/80">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                      <Hash className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white leading-tight">
                        {selectedSpace.displayName || 'Direct Communication Channel'}
                      </h4>
                      <p className="text-[10px] text-zinc-500 font-medium">
                        ID: {selectedSpace.name}
                      </p>
                    </div>
                  </div>

                  <button 
                    onClick={() => fetchMessages(selectedSpace.name)}
                    disabled={loadingMessages}
                    className="p-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 transition"
                    title="Sync messages transcript"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingMessages ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {/* Messages Feed */}
                <div className="flex-1 p-6 overflow-y-auto space-y-4 max-h-[400px] min-h-[350px]">
                  {loadingMessages && messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-3">
                      <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                      <p className="text-xs text-zinc-500">Retrieving channel transcripts...</p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center max-w-sm mx-auto">
                      <Compass className="w-8 h-8 text-zinc-700 mb-3" />
                      <p className="text-xs font-semibold text-zinc-400 mb-1">Welcome to the Room!</p>
                      <p className="text-[11px] text-zinc-500 leading-relaxed">
                        No historical message logs found. Send the very first ping status message down below.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg, index) => {
                      const isMe = msg.sender?.name === `users/${auth.currentUser?.uid}` || msg.sender?.displayName === auth.currentUser?.displayName;
                      const displayName = msg.sender?.displayName || 'Team Member';
                      const avatar = msg.sender?.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(displayName)}`;
                      
                      return (
                        <div 
                          key={msg.name || index} 
                          className={`flex gap-3 max-w-[85%] ${isMe ? 'ml-auto flex-row-reverse' : ''}`}
                        >
                          <img 
                            src={avatar} 
                            alt={displayName} 
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full border border-zinc-800 flex-shrink-0"
                          />
                          <div>
                            <div className={`flex items-center gap-1.5 mb-1 ${isMe ? 'justify-end' : ''}`}>
                              <span className="text-[10px] font-bold text-zinc-200">{displayName}</span>
                              <span className="text-[9px] text-zinc-600 font-mono">
                                {msg.createTime ? new Date(msg.createTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                              </span>
                            </div>
                            <div className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                              isMe 
                                ? 'bg-emerald-600 text-white rounded-tr-none shadow-md shadow-emerald-600/5' 
                                : 'bg-zinc-900 text-zinc-200 rounded-tl-none border border-zinc-800'
                            }`}>
                              {msg.text}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Send Input */}
                <form onSubmit={handleSendMessage} className="p-4 border-t border-zinc-800 bg-zinc-950/40 flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={`Write status check on ${selectedSpace.displayName || 'channel'}...`}
                    value={newMessageText}
                    onChange={(e) => setNewMessageText(e.target.value)}
                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl py-3 px-4 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-zinc-700 transition"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg || !newMessageText.trim()}
                    className="p-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-850 disabled:text-zinc-600 text-white flex items-center justify-center transition"
                  >
                    {sendingMsg ? (
                      <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-sm mx-auto">
                <Compass className="w-8 h-8 text-zinc-700 mb-4 animate-spin" style={{ animationDuration: '6s' }} />
                <h4 className="text-sm font-semibold text-zinc-300 mb-1">Select a google space room</h4>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Join any corporate Slack-like google workspace channels currently authorized on your corporate stack.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Info Notice about API deployment */}
      {token && (
        <div className="px-6 py-4.5 bg-zinc-950 border-t border-zinc-800 text-zinc-500 text-[11px] leading-relaxed flex items-center gap-2.5">
          <Info className="w-4.5 h-4.5 text-zinc-600 flex-shrink-0" />
          <span>
            This bridge allows reading and publishing status reports directly onto Google Spaces via client OAuth credentials. 
            Ensure your Google Cloud Project <strong className="text-zinc-400">"{auth.app.options.projectId}"</strong> has the <strong className="text-zinc-400">Google Chat API</strong> enabled.
          </span>
        </div>
      )}

      {/* Space Provisioning Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 max-w-md w-full shadow-2xl relative"
            >
              <button 
                onClick={() => setShowCreateModal(false)}
                className="absolute right-4 top-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-950 transition"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="text-md md:text-lg font-bold text-white mb-2 font-display flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-400" /> Provision Google Chat Space
              </h3>
              <p className="text-xs text-zinc-400 mb-5 leading-relaxed">
                Creates a blank shared Google Chat Space channel in your organization. Team members can join and collaborate together.
              </p>

              <form onSubmit={handleCreateSpace} className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-zinc-400 tracking-wider mb-2">Space Display Name</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="e.g. #bridgelyn-synergy"
                    value={newSpaceName}
                    onChange={(e) => setNewSpaceName(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-805 rounded-xl py-2.5 px-4 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-700 transition"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl text-zinc-400 hover:text-white transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingSpace || !newSpaceName.trim()}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white transition flex items-center gap-1.5"
                  >
                    {creatingSpace ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Provisioning...
                      </>
                    ) : (
                      <>Provision Channel</>
                    )}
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
