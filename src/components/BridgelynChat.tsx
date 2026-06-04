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
  UserCheck,
  UserPlus,
  Check,
  X,
  XOctagon,
  Unlock,
  ShieldAlert,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { auth, db, getCachedChatToken, setCachedChatToken, signInWithGoogleForChat } from '../firebase';
import { useUser } from '../contexts/UserContext';
import { 
  collection, 
  onSnapshot,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';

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
  const { user } = useUser();
  const [token, setToken] = useState<string | null>(getCachedChatToken());
  const [spaces, setSpaces] = useState<ChatSpace[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<ChatSpace | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [usersList, setUsersList] = useState<BridgelynUser[]>([]);
  
  // Custom multi-channel navigation tab
  const [activeChatTab, setActiveChatTab] = useState<'spaces' | 'direct_messages'>('spaces');
  const [selectedMember, setSelectedMember] = useState<BridgelynUser | null>(null);
  const [searchMemberQuery, setSearchMemberQuery] = useState('');
  
  // Relationship & P2P Message States
  const [friendRequests, setFriendRequests] = useState<any[]>([]);
  const [friendsList, setFriendsList] = useState<any[]>([]);
  const [directMessages, setDirectMessages] = useState<any[]>([]);
  const [loadingDirectMessages, setLoadingDirectMessages] = useState(false);
  const [sendingDirectMessage, setSendingDirectMessage] = useState(false);
  const [directMessageText, setDirectMessageText] = useState('');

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
  const [showPolicy, setShowPolicy] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const p2pMessagesEndRef = useRef<HTMLDivElement>(null);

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

  // Load friend requests in real-time
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(collection(db, 'friend_requests'), (snap) => {
      const list: any[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setFriendRequests(list);
    }, (err) => {
      console.error("Failed to load friend requests:", err);
    });
    return () => unsub();
  }, [user]);

  // Load friends in real-time
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(collection(db, 'friends'), (snap) => {
      const list: any[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setFriendsList(list);
    }, (err) => {
      console.error("Failed to load friends list:", err);
    });
    return () => unsub();
  }, [user]);

  // Load direct messages
  useEffect(() => {
    if (!user || !selectedMember) {
      setDirectMessages([]);
      return;
    }
    setLoadingDirectMessages(true);
    const chatId = [user.uid, selectedMember.id].sort().join('_');
    const q = query(
      collection(db, 'direct_messages'),
      where('chatId', '==', chatId)
    );
    const unsub = onSnapshot(q, (snap) => {
      const list: any[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      list.sort((a, b) => {
        const tA = a.timestamp?.seconds || a.timestamp?.toMillis?.() || 0;
        const tB = b.timestamp?.seconds || b.timestamp?.toMillis?.() || 0;
        return tA - tB;
      });
      setDirectMessages(list);
      setLoadingDirectMessages(false);
    }, (err) => {
      console.error("Failed to load direct messages:", err);
      setLoadingDirectMessages(false);
    });
    return () => unsub();
  }, [user, selectedMember]);

  // Scroll to bottom on updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    p2pMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [directMessages]);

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

  // Relationship & Status Resolvers
  const getRelationToMember = (targetMember: BridgelynUser) => {
    const myUid = auth.currentUser?.uid;
    if (!myUid || !targetMember) return { status: 'none', isFriend: false, isSender: false };

    const requestId = [myUid, targetMember.id].sort().join('_');
    const request = friendRequests.find(r => r.id === requestId);

    // Check against Firestore 'friends' collection to ensure mutual friendship
    const isMutual = friendsList.some(f => f.id === requestId);

    if (isMutual) {
      return { status: 'accepted', isFriend: true, isSender: request ? request.senderId === myUid : false };
    }

    if (!request) return { status: 'none', isFriend: false, isSender: false };

    if (request.status === 'accepted') {
      // Restrict access if the mutual friend is not yet processed into the friends collection database record
      return { status: 'accepted', isFriend: false, isSender: request.senderId === myUid };
    } else if (request.status === 'pending') {
      return { status: 'pending', isFriend: false, isSender: request.senderId === myUid };
    }
    return { status: 'none', isFriend: false, isSender: false };
  };

  const handleSendFriendRequest = async (targetId: string) => {
    const myUid = auth.currentUser?.uid;
    if (!myUid) return;
    try {
      const requestId = [myUid, targetId].sort().join('_');
      await setDoc(doc(db, 'friend_requests', requestId), {
        senderId: myUid,
        receiverId: targetId,
        status: 'pending',
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Failed to send friend request:", err);
    }
  };

  const handleAcceptFriendRequest = async (targetId: string) => {
    const myUid = auth.currentUser?.uid;
    if (!myUid) return;
    try {
      const requestId = [myUid, targetId].sort().join('_');
      await setDoc(doc(db, 'friend_requests', requestId), {
        status: 'accepted',
        acceptedAt: serverTimestamp()
      }, { merge: true });

      // Store a duplicate verify reference in 'friends' collection
      await setDoc(doc(db, 'friends', requestId), {
        user1: myUid,
        user2: targetId,
        status: 'mutual',
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Failed to accept friend request:", err);
    }
  };

  const handleRemoveFriendRequest = async (targetId: string) => {
    const myUid = auth.currentUser?.uid;
    if (!myUid) return;
    try {
      const requestId = [myUid, targetId].sort().join('_');
      await deleteDoc(doc(db, 'friend_requests', requestId));
      await deleteDoc(doc(db, 'friends', requestId));
    } catch (err) {
      console.error("Failed to remove friend request:", err);
    }
  };

  const myUser = usersList.find(u => u.id === auth.currentUser?.uid);
  const myRole = myUser?.role || 'student';

  const verifyChatPermission = (targetMember: BridgelynUser) => {
    const targetRole = targetMember?.role || 'student';
    
    // Admin / super_admin can chat with anyone, and everyone can chat with admin
    if (myRole === 'admin' || myRole === 'super_admin' || targetRole === 'admin' || targetRole === 'super_admin') {
      return { allowed: true };
    }
    
    // Recruiter can only chat with Admin
    if (myRole === 'recruiter') {
      if (targetRole === 'admin' || targetRole === 'super_admin') {
        return { allowed: true };
      }
      return { allowed: false, reason: 'Recruiters are only authorized to chat directly with Administrator staff.' };
    }
    if (targetRole === 'recruiter') {
      if (myRole === 'admin' || myRole === 'super_admin') {
        return { allowed: true };
      }
      return { allowed: false, reason: 'Recruiters are not permitted to chat with general Student or Mentor profiles.' };
    }

    // Mentor can chat with Admin and Students
    if (myRole === 'mentor') {
      if (targetRole === 'admin' || targetRole === 'super_admin' || targetRole === 'student') {
        return { allowed: true };
      }
      return { allowed: false, reason: 'Mentors are only authorized to chat with Students and Administrator staff.' };
    }
    if (targetRole === 'mentor') {
      if (myRole === 'admin' || myRole === 'super_admin' || myRole === 'student') {
        return { allowed: true };
      }
      return { allowed: false, reason: 'Mentors can only participate in chats initiated with Students and Administrator staff.' };
    }

    // Student to Student connection gate
    if (myRole === 'student' && targetRole === 'student') {
      const relation = getRelationToMember(targetMember);
      const requestId = [auth.currentUser?.uid, targetMember.id].sort().join('_');
      const isMutualFriend = friendsList.some(f => f.id === requestId);

      if (isMutualFriend) {
        return { allowed: true };
      }
      return { 
        allowed: false, 
        reason: 'Page not authorized for P2P direct communication. Peer student must first accept a friend request signal.',
        isStudentRelationshipLock: true,
        relationStatus: isMutualFriend ? 'accepted' : (relation.status === 'accepted' ? 'none' : relation.status),
        isSender: relation.isSender
      };
    }

    return { allowed: false, reason: 'Direct channel transmission not authorized.' };
  };

  const executeSendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directMessageText.trim() || !selectedMember || !auth.currentUser) return;
    
    setSendingDirectMessage(true);
    try {
      const chatId = [auth.currentUser.uid, selectedMember.id].sort().join('_');
      await addDoc(collection(db, 'direct_messages'), {
        chatId: chatId,
        senderId: auth.currentUser.uid,
        senderName: [myUser?.firstName, myUser?.lastName].filter(Boolean).join(' ') || auth.currentUser.displayName || auth.currentUser.email?.split('@')[0] || "User",
        senderEmail: auth.currentUser.email || "",
        receiverId: selectedMember.id,
        receiverName: [selectedMember.firstName, selectedMember.lastName].filter(Boolean).join(' ') || selectedMember.email.split('@')[0],
        text: directMessageText.trim(),
        timestamp: serverTimestamp()
      });
      setDirectMessageText('');
    } catch (err) {
      console.error("Failed to send direct message:", err);
    } finally {
      setSendingDirectMessage(false);
    }
  };

  // Filter spaces on search
  const filteredSpaces = spaces.filter(s => 
    (s.displayName || s.name).toLowerCase().includes(searchSpaceQuery.toLowerCase())
  );

  // Filter platform members on search
  const filteredMembers = usersList.filter(u => {
    if (u.id === auth.currentUser?.uid) return false; // Hide self
    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
    const matchesSearch = fullName.includes(searchMemberQuery.toLowerCase()) || u.email.toLowerCase().includes(searchMemberQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="min-h-[550px] bg-[#020617] rounded-[32px] border border-white/5 p-6 md:p-8 relative overflow-hidden backdrop-blur-xl">
      {/* Background glow lines */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header section with Role indicators */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 mb-6 gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest font-mono mb-2">
            <Globe className="w-3.5 h-3.5" />
            WORKSPACE COMMUNICATION HUBS
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight font-display">
            Secure <span className="text-indigo-400">Bridgelyn Chat Console</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Current user role badge */}
          <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 font-mono text-[9px] uppercase tracking-widest font-extrabold flex items-center gap-2">
            <Lock className="w-3 h-3 text-indigo-400" />
            My Role: <span className="text-white bg-indigo-500/20 px-2 py-0.5 rounded border border-indigo-500/30">{myRole}</span>
          </div>

          {token && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono text-[9px] uppercase tracking-widest font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Google Gateway Connected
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
      </div>

      {/* Dynamic Guideline Policy Matrix Banner */}
      <div className="mb-6 bg-indigo-950/20 border border-indigo-500/15 rounded-[24px] p-4 overflow-hidden relative">
        <div className="flex items-center justify-between cursor-pointer select-none" onClick={() => setShowPolicy(!showPolicy)}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-400 animate-pulse" />
            <h3 className="text-[10px] cursor-pointer font-black font-mono text-indigo-300 uppercase tracking-wider">
              Bridgelyn Workspace Clearance & Chat Policy Guidelines
            </h3>
          </div>
          <button className="text-[8.5px] font-black font-mono text-slate-400 uppercase tracking-widest hover:text-white flex items-center gap-1 transition-colors">
            {showPolicy ? "Collapse Rules" : "Expand Rules"}
            {showPolicy ? <ChevronUp className="w-3.5 h-3.5 text-indigo-400" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {showPolicy && (
            <motion.div 
              initial={{ height: 0, opacity: 0, marginTop: 0 }}
              animate={{ height: "auto", opacity: 1, marginTop: 12 }}
              exit={{ height: 0, opacity: 0, marginTop: 0 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-3 border-t border-white/5 font-sans">
                <div className="p-3.5 bg-white/5 rounded-xl border border-white/5 flex flex-col space-y-1.5">
                  <span className="text-[9px] font-extrabold font-mono text-sky-400 uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                    Recruiters
                  </span>
                  <p className="text-[10px] text-zinc-400 leading-normal">
                    Authorized to initiate conversations with <strong>Administrators only</strong>. General Student and Mentor channels are locked.
                  </p>
                </div>
                <div className="p-3.5 bg-white/5 rounded-xl border border-white/5 flex flex-col space-y-1.5">
                  <span className="text-[9px] font-extrabold font-mono text-purple-450 text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                    Mentors
                  </span>
                  <p className="text-[10px] text-zinc-400 leading-normal">
                    Clearance to text <strong>Administrators</strong> and <strong>Students</strong> directly. Recruiter direct channels are locked.
                  </p>
                </div>
                <div className="p-3.5 bg-white/5 rounded-xl border border-white/5 flex flex-col space-y-1.5">
                  <span className="text-[9px] font-extrabold font-mono text-emerald-450 text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Students
                  </span>
                  <p className="text-[10px] text-zinc-400 leading-normal">
                    Allowed to message <strong>Administrators</strong> and <strong>Mentors</strong> instantly. Peer Student channels are locked by default.
                  </p>
                </div>
                <div className="p-3.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20 flex flex-col space-y-1.5">
                  <span className="text-[9px] font-extrabold font-mono text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-405 bg-indigo-455 bg-indigo-400 animate-pulse" />
                    Student Peer Gate
                  </span>
                  <p className="text-[10px] text-zinc-300 leading-normal">
                    Students cannot communicate with fellow students unless a <strong>mutual Friend Connection</strong> is requested and accepted in the directory.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
        {/* LEFT SIDEBAR: Unified Navigation & Member Directory */}
        <div className="lg:col-span-4 flex flex-col space-y-4 lg:border-r border-white/5 lg:pr-6">
          
          {/* Tab Selection */}
          <div className="grid grid-cols-2 gap-2 bg-[#04081c]/80 p-1.5 rounded-2xl border border-white/5 shadow-inner">
            <button
              onClick={() => {
                setActiveChatTab('spaces');
                setSelectedMember(null);
              }}
              className={`py-2 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider font-mono transition-all flex items-center justify-center gap-2 ${
                activeChatTab === 'spaces' 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Google Rooms
            </button>
            <button
              onClick={() => {
                setActiveChatTab('direct_messages');
                setSelectedSpace(null);
              }}
              className={`py-2 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider font-mono transition-all flex items-center justify-center gap-2 ${
                activeChatTab === 'direct_messages' 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Bridgelyn DM
            </button>
          </div>

          {/* TAB 1 CONTENT: Google Chat Spaces */}
          {activeChatTab === 'spaces' && (
            <div className="flex-1 flex flex-col space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8] font-mono flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                  Active Rooms List
                </div>
                {token && (
                  <button 
                    onClick={fetchSpaces}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all animate-none"
                    title="Refresh Spaces"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingSpaces ? 'animate-spin' : ''}`} />
                  </button>
                )}
              </div>

              {!token ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 text-center border border-dashed border-white/5 rounded-2xl bg-white/5 space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/20">
                    <Globe className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-black font-mono text-white uppercase tracking-wider">Gateway Authorization Required</h4>
                    <p className="text-[11px] text-slate-500 mt-1 leading-normal font-sans">
                      Connect your Workspace account to load, fetch, and send signals inside authentic Google Chat groups.
                    </p>
                  </div>
                  <button 
                    onClick={handleConnect}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-[9px] font-bold font-mono uppercase tracking-wider rounded-xl transition-all shadow-md shadow-blue-500/10"
                  >
                    Authenticate Gateway
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col space-y-3">
                  {/* Rooms Filtering Input */}
                  <input 
                    type="text"
                    value={searchSpaceQuery}
                    onChange={(e) => setSearchSpaceQuery(e.target.value)}
                    placeholder="Search spaces..."
                    className="w-full bg-[#050818] text-white font-mono text-[10px] font-bold uppercase tracking-widest px-3 py-2.5 rounded-xl border border-white/10 outline-none focus:border-blue-500/40 transition-all placeholder:text-zinc-600"
                  />

                  {/* Create Room Space */}
                  <button 
                    onClick={() => setShowCreateModal(true)}
                    className="w-full py-2.5 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 text-[9px] font-black uppercase tracking-widest hover:bg-blue-600/20 hover:text-white transition-all flex items-center justify-center gap-2 font-mono shadow-md shadow-blue-600/5"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Deploy New Space
                  </button>

                  {/* List Container */}
                  <div className="flex-1 overflow-y-auto max-h-[300px] space-y-1.5 pr-2 custom-scrollbar">
                    {loadingSpaces ? (
                      <div className="flex flex-col items-center justify-center py-10 space-y-2">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                        <span className="text-[9px] font-black font-mono text-zinc-650 uppercase tracking-widest">Listing channels...</span>
                      </div>
                    ) : filteredSpaces.length === 0 ? (
                      <div className="text-center py-12 px-4 border border-dashed border-white/5 rounded-2xl">
                        <MessageCircle className="w-8 h-8 mx-auto text-zinc-600 mb-2" />
                        <p className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">No active channels</p>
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
                              : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10 text-slate-350'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isSelected ? 'bg-blue-500/25 text-blue-400' : 'bg-[#05081b] text-slate-400'}`}>
                                <Hash className="w-4 h-4" />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-[11px] font-bold font-sans tracking-wide line-clamp-1">
                                  {space.displayName || "Direct Group Channel"}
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
                </div>
              )}
            </div>
          )}

          {/* TAB 2 CONTENT: Bridgelyn P2P Directory & Direct Messages */}
          {activeChatTab === 'direct_messages' && (
            <div className="flex-1 flex flex-col space-y-4">
              <div className="text-[10px] font-black uppercase tracking-widest text-[#94a3b8] font-mono flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                Platform Members Lobby
              </div>

              {/* Members Filtering Input */}
              <input 
                type="text"
                value={searchMemberQuery}
                onChange={(e) => setSearchMemberQuery(e.target.value)}
                placeholder="Search lobby members..."
                className="w-full bg-[#050818] text-white font-mono text-[10px] font-bold uppercase tracking-widest px-3 py-2.5 rounded-xl border border-white/10 outline-none focus:border-indigo-500/40 transition-all placeholder:text-zinc-650"
              />

              {/* Members Lobby List */}
              <div className="flex-1 overflow-y-auto max-h-[385px] space-y-1.5 pr-2 custom-scrollbar">
                {filteredMembers.length === 0 ? (
                  <div className="text-center py-12 px-4 border border-dashed border-white/5 rounded-2xl">
                    <Users className="w-8 h-8 mx-auto text-zinc-600 mb-2" />
                    <p className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">No active users located</p>
                  </div>
                ) : (
                  filteredMembers.map((member) => {
                    const isSelected = selectedMember?.id === member.id;
                    const relation = getRelationToMember(member);
                    
                    const roleColor = member.role === 'admin' || member.role === 'super_admin' ? 'bg-rose-500/10 text-rose-450 border-rose-500/20' :
                                      member.role === 'mentor' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                                      member.role === 'recruiter' ? 'bg-sky-500/10 text-sky-400 border-sky-500/20' :
                                      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';

                    return (
                      <div
                        key={member.id}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all flex flex-col space-y-2.5 ${
                          isSelected 
                            ? 'bg-indigo-600/10 border-indigo-500/35' 
                            : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'
                        }`}
                      >
                        <button
                          onClick={() => {
                            setSelectedMember(member);
                            setApiError(null);
                          }}
                          className="w-full flex items-center justify-between text-left group"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8.5 h-8.5 rounded-xl flex items-center justify-center font-bold text-[11px] text-white ${
                              isSelected ? 'bg-indigo-600' : 'bg-[#05081b] border border-white/10'
                            }`}>
                              {(member.firstName?.[0] || member.email?.[0] || 'U').toUpperCase()}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[11.5px] font-black font-sans tracking-wide text-white line-clamp-1 group-hover:text-indigo-300 transition-colors">
                                {member.firstName ? `${member.firstName} ${member.lastName || ''}`.trim() : member.email.split('@')[0]}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className={`px-1.5 py-0.5 rounded text-[7px] font-black uppercase tracking-widest border ${roleColor}`}>
                                  {member.role || 'student'}
                                </span>
                                {member.role === 'student' && myRole === 'student' && (
                                  <span className={`text-[7px] font-black uppercase tracking-wider ${
                                    relation.status === 'accepted' ? 'text-indigo-400' :
                                    relation.status === 'pending' ? 'text-amber-400' : 'text-slate-500'
                                  }`}>
                                    {relation.status === 'accepted' ? '• Friend' :
                                     relation.status === 'pending' ? '• Pending' : '• Restricted'}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <ChevronRightIcon className={`w-4 h-4 text-slate-500 transition-transform ${isSelected ? 'translate-x-1 text-indigo-400' : 'group-hover:translate-x-0.5'}`} />
                        </button>

                        {/* Interactive friendship buttons directly inside the user cards for student interaction */}
                        {myRole === 'student' && member.role === 'student' && (
                          <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                            {relation.status === 'none' && (
                              <button
                                onClick={() => handleSendFriendRequest(member.id)}
                                className="w-full text-center py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 hover:border-indigo-500/40 text-indigo-450 hover:text-white font-mono text-[7.5px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-1"
                              >
                                <UserPlus className="w-2.5 h-2.5" />
                                Send Friend Request
                              </button>
                            )}

                            {relation.status === 'pending' && relation.isSender && (
                              <div className="w-full flex items-center justify-between text-[7px] font-mono uppercase font-black tracking-widest text-slate-500 px-1 py-1">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-2.5 h-2.5 text-amber-500" />
                                  Sent pending
                                </span>
                                <button
                                  onClick={() => handleRemoveFriendRequest(member.id)}
                                  className="text-red-400 hover:text-red-300 underline"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}

                            {relation.status === 'pending' && !relation.isSender && (
                              <div className="w-full flex items-center gap-1.5">
                                <button
                                  onClick={() => handleAcceptFriendRequest(member.id)}
                                  className="flex-1 text-center py-1 rounded bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white font-mono text-[7px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-0.5 border border-emerald-500/20"
                                >
                                  <Check className="w-2.5 h-2.5" />
                                  Accept
                                </button>
                                <button
                                  onClick={() => handleRemoveFriendRequest(member.id)}
                                  className="py-1 px-2 rounded bg-red-500/10 hover:bg-red-500 text-red-405 hover:text-white font-mono text-[7px] font-black uppercase tracking-widest transition-all border border-red-500/20"
                                >
                                  Decline
                                </button>
                              </div>
                            )}

                            {relation.status === 'accepted' && (
                              <div className="w-full text-center py-0.5 rounded text-emerald-400/80 font-mono text-[7.5px] font-black uppercase tracking-widest flex items-center justify-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                Friendly Connection Verified
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Footer Active Platform Member Directory Widget */}
          <div className="bg-[#040717]/85 border border-white/5 rounded-2xl p-3.5 space-y-2.5 mt-auto">
            <span className="text-[8px] font-black font-mono text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              Lobby Active Core System ({usersList.length} members)
            </span>
            <div className="flex flex-wrap gap-1 max-h-[85px] overflow-y-auto">
              {usersList.slice(0, 16).map((usr) => (
                <div 
                  key={usr.id} 
                  className="px-2 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/10 text-[8px] font-mono uppercase tracking-wider flex items-center gap-1"
                  title={`${usr.firstName} ${usr.lastName} (${usr.role})`}
                >
                  <div className={`w-1 h-1 rounded-full ${usr.isAuthorized ? 'bg-emerald-500' : 'bg-slate-500'}`} />
                  {usr.firstName || usr.email.split('@')[0]}
                  <span className="text-[6.5px] text-indigo-400">({usr.role?.slice(0, 3)})</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT VIEW: Responsive Messaging timeline Console */}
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
                  <span className="text-slate-500 font-sans">Once enabled, click refresh to load active spaces.</span>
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

          {/* RENDER VIEW 1: Google Chat Space Detail */}
          {selectedSpace && (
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
                  <span className="text-[8px] font-bold font-mono text-blue-400 uppercase tracking-widest">Active Google Sink</span>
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
                  <div className="text-center py-16 px-4 my-auto space-y-2">
                    <MessageCircle className="w-10 h-10 mx-auto text-zinc-700 animate-pulse" />
                    <p className="text-[10px] font-black font-mono text-zinc-500 uppercase tracking-widest">Empty Workspace Feed</p>
                    <p className="text-[11px] text-zinc-650 mt-1 max-w-xs mx-auto">No messages have been sent inside this Google Chat room yet. Broadcast a secure ping.</p>
                  </div>
                ) : (
                  <div className="space-y-3 overflow-y-auto max-h-[340px]">
                    {messages.map((msg, index) => {
                      const isMe = msg.sender?.displayName?.toLowerCase() === auth.currentUser?.displayName?.toLowerCase() || 
                                   msg.sender?.name?.includes('users/me') ||
                                   msg.sender?.displayName?.replace(/\s/g, '').toLowerCase() === auth.currentUser?.email?.split('@')[0].toLowerCase();
                      
                      return (
                        <div 
                          key={msg.name || index} 
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div className="flex items-center gap-1.5 mb-1 text-[8.5px] text-zinc-500 font-mono">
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
                              : 'bg-[#05081b] border-white/5 text-slate-300 rounded-tl-none'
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
                <div className="p-3.5 bg-blue-950/80 border border-blue-500/30 rounded-2xl mb-3 flex items-center justify-between text-[10px] font-mono">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 animate-pulse" />
                    <span className="text-slate-300">Are you sure you want to broadcast this message to Google Chat?</span>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setPendingConfirmMessage(null)}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-405 uppercase font-black"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={() => executeSendMessage(pendingConfirmMessage)}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white uppercase font-black"
                    >
                      Confirm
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
                  placeholder="ENTER SECURE WORKSPACE TRANSMISSION..."
                  className="flex-1 bg-[#050817] text-white font-mono text-[10.5px] font-bold uppercase tracking-widest px-4 py-3 rounded-xl border border-white/10 outline-none focus:border-blue-500/50 transition-all placeholder:text-zinc-600"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim() || sendingMessage || !!pendingConfirmMessage}
                  className="p-3 rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-all disabled:bg-zinc-800 disabled:text-zinc-600 flex items-center justify-center shrink-0"
                  title="Send message"
                >
                  {sendingMessage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>

              {/* Confirmation Toggle Switch */}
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
          )}

          {/* RENDER VIEW 2: Bridgelyn P2P Direct Message Detail & Checks */}
          {selectedMember && (
            <div className="flex-1 flex flex-col bg-white/5 border border-white/5 rounded-[24px] p-4 relative overflow-hidden">
              
              {/* Member Core Info Panel */}
              <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20 font-bold text-xs uppercase">
                    {(selectedMember.firstName?.[0] || selectedMember.email?.[0] || '?').toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono flex items-center gap-2">
                      {selectedMember.firstName ? `${selectedMember.firstName} ${selectedMember.lastName || ''}`.trim() : selectedMember.email.split('@')[0]}
                      <span className="px-1.5 py-0.5 rounded text-[7px] font-black bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {selectedMember.role || 'student'}
                      </span>
                    </h4>
                    <p className="text-[7.5px] font-bold font-mono text-zinc-500 tracking-wider">
                      DIRECT ENCRYPTED TRANSMISSION • {selectedMember.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-505 bg-indigo-500 animate-ping" />
                  <span className="text-[8px] font-bold font-mono text-indigo-400 uppercase tracking-widest">SECURED CHID</span>
                </div>
              </div>

              {/* Verify permission gates representation */}
              {(() => {
                const check = verifyChatPermission(selectedMember);
                if (!check.allowed) {
                  return (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center my-auto space-y-4">
                      <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                        <ShieldAlert className="w-7 h-7" />
                      </div>
                      <div className="max-w-md space-y-2">
                        <h4 className="text-sm font-black font-mono uppercase tracking-wider text-red-400">Signal Communication Locked</h4>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans px-4">
                          {check.reason}
                        </p>
                      </div>

                      {/* Explicit Interactive Friendship Gates for students rendering */}
                      {check.isStudentRelationshipLock && (
                        <div className="max-w-xs w-full bg-white/5 border border-white/10 p-4 rounded-2xl flex flex-col items-center space-y-3 mt-4">
                          <p className="text-[9px] font-bold font-mono text-indigo-400 uppercase tracking-wider">Connect to initiate conversation</p>
                          
                          {check.relationStatus === 'none' && (
                            <button
                              onClick={() => handleSendFriendRequest(selectedMember.id)}
                              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-[9px] uppercase tracking-widest font-black rounded-xl transition-all shadow-lg shadow-indigo-600/15 flex items-center justify-center gap-1.5"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              Send Connection Request
                            </button>
                          )}

                          {check.relationStatus === 'pending' && check.isSender && (
                            <div className="text-center py-2 text-[10px] font-mono text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                              <Clock className="w-4 h-4 text-amber-400" />
                              Awaiting peer acceptance...
                            </div>
                          )}

                          {check.relationStatus === 'pending' && !check.isSender && (
                            <div className="w-full flex flex-col gap-2 pt-2">
                              <button
                                onClick={() => handleAcceptFriendRequest(selectedMember.id)}
                                className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-white font-mono text-[9px] uppercase tracking-widest font-black rounded-lg transition-all flex items-center justify-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Accept Peer Connection
                              </button>
                              <button
                                onClick={() => handleRemoveFriendRequest(selectedMember.id)}
                                className="w-full py-1.5 text-red-400 hover:text-red-300 font-mono text-[8.5px] uppercase tracking-widest font-black transition-all text-center underline"
                              >
                                Decline Signal
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }

                // Authorized P2P chat timeline
                return (
                  <div className="flex-1 flex flex-col justify-between overflow-hidden">
                    <div className="flex-1 overflow-y-auto max-h-[350px] space-y-4 mb-4 pr-2 custom-scrollbar flex flex-col justify-end">
                      {loadingDirectMessages ? (
                        <div className="flex flex-col items-center justify-center py-20 space-y-2 my-auto text-zinc-500 font-mono text-[9px] uppercase tracking-widest">
                          <Loader2 className="w-7 h-7 animate-spin text-indigo-500" />
                          <span>Syncing platform connection...</span>
                        </div>
                      ) : directMessages.length === 0 ? (
                        <div className="text-center py-16 px-4 my-auto space-y-2">
                          <Unlock className="w-10 h-10 mx-auto text-indigo-500/20 active:animate-ping" />
                          <p className="text-[10px] font-black font-mono text-indigo-400 uppercase tracking-widest">Peer Secure channel open</p>
                          <p className="text-[11px] text-zinc-500 max-w-xs mx-auto">You have active clearance to chat. Send a friendly message below to launch P2P direct transmission.</p>
                        </div>
                      ) : (
                        <div className="space-y-3 overflow-y-auto max-h-[330px]">
                          {directMessages.map((msg, index) => {
                            const isMe = msg.senderId === auth.currentUser?.uid;
                            return (
                              <div 
                                key={msg.id || index} 
                                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                              >
                                <div className="flex items-center gap-1.5 mb-1 text-[8.5px] text-zinc-500 font-mono">
                                  <span className="font-bold text-slate-400">
                                    {isMe ? "You" : msg.senderName}
                                  </span>
                                  <span>•</span>
                                  <Clock className="w-2.5 h-2.5 inline" />
                                  <span>
                                    {msg.timestamp 
                                      ? new Date(msg.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                      : 'Sending...'}
                                  </span>
                                </div>

                                <div 
                                  className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-[11px] leading-relaxed font-sans border shadow-sm ${
                                    isMe 
                                      ? 'bg-indigo-600 border-indigo-500 text-white rounded-tr-none' 
                                      : 'bg-[#05081b] border-white/5 text-slate-300 rounded-tl-none'
                                  }`}
                                >
                                  {msg.text}
                                </div>
                              </div>
                            );
                          })}
                          <div ref={p2pMessagesEndRef} />
                        </div>
                      )}
                    </div>

                    {/* Send Trigger form */}
                    <form onSubmit={executeSendDirectMessage} className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={directMessageText}
                        disabled={sendingDirectMessage}
                        onChange={(e) => setDirectMessageText(e.target.value)}
                        placeholder={`Type private message to ${selectedMember.firstName || 'user'}...`}
                        className="flex-1 bg-[#050817] text-white font-mono text-[10.5px] font-bold uppercase tracking-widest px-4 py-3 rounded-xl border border-white/10 outline-none focus:border-indigo-500/50 transition-all placeholder:text-zinc-600"
                      />
                      <button
                        type="submit"
                        disabled={!directMessageText.trim() || sendingDirectMessage}
                        className="p-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 transition-all disabled:bg-zinc-800 disabled:text-zinc-600 flex items-center justify-center shrink-0"
                        title="Send P2P signal"
                      >
                        {sendingDirectMessage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      </button>
                    </form>
                  </div>
                );
              })()}
            </div>
          )}

          {/* RENDER VIEW 3: Empty / Not Selected State */}
          {!selectedSpace && !selectedMember && (
            <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-white/5 rounded-[24px] p-8 text-center bg-white/5 relative overflow-hidden min-h-[420px]">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-[40px] pointer-events-none" />
              <MessageSquare className="w-12 h-12 text-slate-700 mb-4 animate-bounce" />
              <h4 className="text-sm font-black text-white uppercase tracking-wider font-mono">No Active Chat Selected</h4>
              <p className="text-xs text-slate-400 mt-2 max-w-sm leading-relaxed font-sans">
                Select an active Google Workspace room channel, or click the <strong>Bridgelyn DM</strong> tab to initiate highly structured peer-to-peer chats governed by platform roles.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
                <button 
                  onClick={() => setActiveChatTab('direct_messages')}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-550 rounded-xl text-white font-mono text-[9px] uppercase tracking-widest font-bold transition-all shadow-lg shadow-indigo-500/20"
                >
                  Browse Lounge Directory
                </button>
                <button 
                  onClick={() => {
                    setActiveChatTab('spaces');
                    if (token) fetchSpaces();
                  }}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 text-slate-350 font-mono text-[9px] uppercase tracking-widest font-bold transition-all"
                >
                  Verify Google Streams
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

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
