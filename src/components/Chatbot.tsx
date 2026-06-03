import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, Bot, User, Cpu, X, MessageSquare, Brain, Smile, ShieldCheck, 
  Activity, Users, FileText, Paperclip, Loader2, Search, ArrowLeft, 
  Lock, Check, Clock, UserPlus, UserCheck, UserMinus, Flame, MessageCircle 
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getChatResponse, getChatResponseStream } from '../lib/gemini';
import { GenerateContentResponse } from "@google/genai";
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { 
  collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, 
  where, doc, setDoc, deleteDoc 
} from 'firebase/firestore';

interface Message {
  id?: string;
  role: 'user' | 'model';
  text: string;
  timestamp?: any;
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'ai' | 'messages'>('ai');
  
  // AI Chat States
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [useThinking, setUseThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const p2pScrollRef = useRef<HTMLDivElement>(null);

  // Direct Message & Friend States
  const [usersList, setUsersList] = useState<any[]>([]);
  const [friendRequests, setFriendRequests] = useState<any[]>([]);
  const [friendsList, setFriendsList] = useState<any[]>([]);
  const [directMessages, setDirectMessages] = useState<any[]>([]);
  const [searchUserQuery, setSearchUserQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [loadingDirectMessages, setLoadingDirectMessages] = useState(false);
  const [sendingDirectMessage, setSendingDirectMessage] = useState(false);
  const [directMessageText, setDirectMessageText] = useState('');
  const [peerIsTyping, setPeerIsTyping] = useState(false);
  const typingTimeoutRef = useRef<any>(null);

  // Sync AI chats
  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, `chats/${auth.currentUser.uid}/messages`),
      orderBy('timestamp', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      setMessages(msgs);
    }, (error) => {
      if (error.message.toLowerCase().includes('quota exceeded') || error.message.toLowerCase().includes('resource-exhausted')) {
        console.warn("Chatbot: Quota exceeded, real-time message sync paused.");
      } else {
        handleFirestoreError(error, OperationType.GET, `chats/${auth.currentUser?.uid}/messages`);
      }
    });

    return () => unsubscribe();
  }, [auth.currentUser]);

  // Load registered Bridgelyn platform users from Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snap) => {
      const u: any[] = [];
      snap.forEach((doc) => {
        const d = doc.data();
        u.push({
          id: doc.id,
          email: d.email || '',
          firstName: d.firstName || '',
          lastName: d.lastName || '',
          role: d.role || '',
          isAuthorized: d.isAuthorized || false,
          photoURL: d.photoURL || ''
        });
      });
      setUsersList(u);
    }, (err) => {
      console.error("Chatbot: Failed to load user list:", err);
    });
    return () => unsub();
  }, []);

  // Sync friend requests in real-time
  useEffect(() => {
    if (!auth.currentUser) return;
    const unsub = onSnapshot(collection(db, 'friend_requests'), (snap) => {
      const list: any[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setFriendRequests(list);
    }, (err) => {
      console.error("Chatbot: Failed to load friend requests:", err);
    });
    return () => unsub();
  }, [auth.currentUser]);

  // Sync mutual friends list in real-time
  useEffect(() => {
    if (!auth.currentUser) return;
    const unsub = onSnapshot(collection(db, 'friends'), (snap) => {
      const list: any[] = [];
      snap.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() });
      });
      setFriendsList(list);
    }, (err) => {
      console.error("Chatbot: Failed to load friends list:", err);
    });
    return () => unsub();
  }, [auth.currentUser]);

  // Sync direct messages for current selected peer chat
  useEffect(() => {
    if (!auth.currentUser || !selectedMember) {
      setDirectMessages([]);
      return;
    }
    setLoadingDirectMessages(true);
    const chatId = [auth.currentUser.uid, selectedMember.id].sort().join('_');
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
      console.error("Chatbot P2P: Failed to load direct messages:", err);
      setLoadingDirectMessages(false);
    });
    return () => unsub();
  }, [auth.currentUser, selectedMember]);

  // Sync peer typing status
  useEffect(() => {
    if (!auth.currentUser || !selectedMember) {
      setPeerIsTyping(false);
      return;
    }

    const chatId = [auth.currentUser.uid, selectedMember.id].sort().join('_');
    const peerDocRef = doc(db, 'typing_states', `${chatId}_${selectedMember.id}`);

    const unsubscribe = onSnapshot(peerDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setPeerIsTyping(data.isTyping === true);
      } else {
        setPeerIsTyping(false);
      }
    }, (err) => {
      console.error("Chatbot: Syncing peer typing state failed:", err);
    });

    return () => {
      unsubscribe();
    };
  }, [auth.currentUser, selectedMember]);

  // Clean up typing status on unmount or member change
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (auth.currentUser && selectedMember) {
        const chatId = [auth.currentUser.uid, selectedMember.id].sort().join('_');
        const myDocRef = doc(db, 'typing_states', `${chatId}_${auth.currentUser.uid}`);
        setDoc(myDocRef, { isTyping: false }, { merge: true }).catch(() => {});
      }
    };
  }, [selectedMember, auth.currentUser]);

  // Scroll to bottom on updates
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText, isOpen, activeMode]);

  useEffect(() => {
    if (p2pScrollRef.current) {
      p2pScrollRef.current.scrollTop = p2pScrollRef.current.scrollHeight;
    }
  }, [directMessages, selectedMember, activeMode, peerIsTyping]);

  const toggleThinking = async () => {
    if (!useThinking) {
      const aistudio = (window as any).aistudio;
      if (aistudio) {
        const hasKey = await aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await aistudio.openSelectKey();
          return;
        }
      }
    }
    setUseThinking(!useThinking);
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);

    const newUserMsg: Message = { role: 'user', text: userMessage };
    setMessages(prev => [...prev, newUserMsg]);

    try {
      if (auth.currentUser) {
        addDoc(collection(db, `chats/${auth.currentUser.uid}/messages`), {
          role: 'user',
          text: userMessage,
          timestamp: serverTimestamp(),
          userId: auth.currentUser.uid
        }).catch(err => console.error("Error saving user message:", err));
      }

      const history = messages.map(m => ({ role: m.role, text: m.text }));
      history.push({ role: 'user', text: userMessage });

      const systemInstruction = `You are Jo, a friendly and highly capable AI agent for Bridgelyn. Your goal is to be more than just a chatbot; you are a career companion and talent scout. You have a warm, human-like personality. 

You are an expert in the 10 Key Human Quotients:
1. IQ (Intelligence Quotient): Logical reasoning, problem-solving, analytical ability, academic/technical intelligence.
2. EQ (Emotional Quotient): Understanding/managing emotions, empathy, self-awareness.
3. SQ (Social Quotient): Social interaction, communication, networking.
4. CQ (Creative Quotient): Creativity, innovation, thinking outside the box.
5. AQ (Adversity Quotient): Handling stress, resilience, challenges.
6. CurQ (Curiosity Quotient): Desire to learn, explore, ask questions.
7. XQ (Execution Quotient): Ability to take action and get things done.
8. CulQ (Cultural Quotient): Adapting to different environments.
9. SQ (Spiritual Quotient): Sense of purpose, values, ethics.
10. DQ (Digital Quotient): Ability to use digital tools effectively.

You should advise users about their careers, help evaluate their templates/projects, and encourage peer networking. Ensure students know they must send a friendship request to connect and chat with peer students.`;

      const stream = await getChatResponseStream(history, systemInstruction, useThinking);
      let fullResponse = '';

      for await (const chunk of stream) {
        const text = (chunk as GenerateContentResponse).text || '';
        fullResponse += text;
        setStreamingText(fullResponse);
      }

      setStreamingText('');

      if (!fullResponse.trim()) {
        throw new Error("Empty response from AI");
      }

      if (auth.currentUser) {
        addDoc(collection(db, `chats/${auth.currentUser.uid}/messages`), {
          role: 'model',
          text: fullResponse,
          timestamp: serverTimestamp(),
          userId: auth.currentUser.uid
        }).catch(err => console.error("Error saving AI response:", err));
      } else {
        const newAiMsg: Message = { role: 'model', text: fullResponse };
        setMessages(prev => [...prev, newAiMsg]);
      }
    } catch (error) {
      console.error("Chat error:", error);
      const errorMsg: Message = { 
        role: 'model', 
        text: `I'm sorry, I encountered an issue: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.` 
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Relationship & Status Resolvers
  const getRelationToMember = (targetMember: any) => {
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

  const verifyChatPermission = (targetMember: any) => {
    const targetRole = targetMember?.role || 'student';
    
    if (myRole === 'admin' || myRole === 'super_admin' || targetRole === 'admin' || targetRole === 'super_admin') {
      return { allowed: true };
    }
    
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
      return { allowed: false, reason: 'Recruiters are not permitted to chat with student or mentor profiles.' };
    }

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

    if (myRole === 'student' && targetRole === 'student') {
      const relation = getRelationToMember(targetMember);
      const requestId = [auth.currentUser?.uid, targetMember.id].sort().join('_');
      const isMutualFriend = friendsList.some(f => f.id === requestId);

      if (isMutualFriend) {
        return { allowed: true };
      }
      return { 
        allowed: false, 
        reason: 'Students can only chat with peer students once a friendly connection is requested and accepted.',
        isStudentRelationshipLock: true,
        relationStatus: isMutualFriend ? 'accepted' : (relation.status === 'accepted' ? 'none' : relation.status),
        isSender: relation.isSender
      };
    }

    return { allowed: false, reason: 'Direct communication channels not authorized.' };
  };

  const handleDirectMessageInputChange = (val: string) => {
    setDirectMessageText(val);

    if (!auth.currentUser || !selectedMember) return;

    const chatId = [auth.currentUser.uid, selectedMember.id].sort().join('_');
    const myDocRef = doc(db, 'typing_states', `${chatId}_${auth.currentUser.uid}`);

    // Mark as typing immediately
    setDoc(myDocRef, {
      isTyping: val.trim().length > 0,
      timestamp: serverTimestamp()
    }, { merge: true }).catch(err => console.error("Error setting typing status:", err));

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set timeout to clear typing state after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      if (auth.currentUser) {
        setDoc(myDocRef, {
          isTyping: false,
          timestamp: serverTimestamp()
        }, { merge: true }).catch(err => console.error("Error clearing typing status:", err));
      }
    }, 2000);
  };

  const handleSendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directMessageText.trim() || !selectedMember || !auth.currentUser) return;

    setSendingDirectMessage(true);
    try {
      const chatId = [auth.currentUser.uid, selectedMember.id].sort().join('_');
      
      // Clear typing timeouts and state
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      const myDocRef = doc(db, 'typing_states', `${chatId}_${auth.currentUser.uid}`);
      setDoc(myDocRef, { isTyping: false }, { merge: true }).catch(err => console.error(err));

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
      console.error("Failed to dispatch direct message:", err);
    } finally {
      setSendingDirectMessage(false);
    }
  };

  const filteredUsers = usersList.filter(u => {
    if (u.id === auth.currentUser?.uid) return false;
    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
    const queryLower = searchUserQuery.toLowerCase();
    return fullName.includes(queryLower) || u.email.toLowerCase().includes(queryLower);
  });

  return (
    <>
      {/* Chat Trigger Button */}
      <button
        id="chatbot_trigger_btn"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-2xl z-50 hover:scale-110 transition-transform active:scale-95 group"
      >
        <div className="absolute right-20 px-4 py-2 bg-slate-900 border border-white/10 rounded-xl text-xs font-bold text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl">
          Chat with Network & Jo
        </div>
        {isOpen ? <X className="w-8 h-8" /> : <Smile className="w-8 h-8 group-hover:rotate-12 transition-transform" />}
        {!isOpen && (
          <div className="absolute -top-2 -right-2 w-6 h-6 bg-emerald-500 border-4 border-[#020617] rounded-full animate-pulse" />
        )}
      </button>

      {/* Main Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="chatbot_main_window"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed sm:bottom-28 sm:right-8 bottom-0 right-0 w-full sm:w-[420px] h-full sm:h-[650px] bg-slate-900 sm:rounded-[40px] rounded-none shadow-2xl z-50 flex flex-col overflow-hidden border border-white/10 backdrop-blur-2xl"
          >
            {/* Elegant Header */}
            <div className="p-5 sm:p-6 bg-slate-800/40 border-b border-white/5 flex justify-between items-center">
              <div className="flex items-center gap-3">
                {selectedMember && activeMode === 'messages' ? (
                  <button 
                    onClick={() => setSelectedMember(null)}
                    className="p-1.5 rounded-lg bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all mr-1"
                    title="Back to Directory"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : null}

                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md">
                  {activeMode === 'ai' ? (
                    <Smile className="w-5.5 h-5.5 text-white" />
                  ) : (
                    <Users className="w-5.h-5.5 text-white" />
                  )}
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-sm sm:text-base font-display tracking-tight flex items-center gap-1.5">
                    {activeMode === 'ai' ? "Jo" : selectedMember ? `${selectedMember.firstName} ${selectedMember.lastName}` : "Direct Messages"}
                  </h3>
                  <div className="flex items-center gap-1">
                    <div className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
                    <p className="text-[10px] text-slate-400 font-medium font-mono uppercase tracking-wider">
                      {activeMode === 'ai' ? "AI Agent Scout" : selectedMember ? (selectedMember.role || 'Member') : "Secure Friendship Gate"}
                    </p>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 text-slate-500 hover:bg-white/10 hover:text-white transition-all"
                title="Minimize Channel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Seamless Mode Selection Bar */}
            <div className="flex border-b border-white/5 bg-slate-900/60 p-2 gap-2" id="chatbot_mode_tabs">
              <button
                id="chatbot_mode_tab_ai"
                onClick={() => {
                  setActiveMode('ai');
                  setSelectedMember(null);
                }}
                className={`flex-1 py-1 px-3 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all text-center ${
                  activeMode === 'ai'
                    ? 'bg-blue-600/25 text-blue-300 border border-blue-500/15 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                AI Companion (Jo)
              </button>
              <button
                id="chatbot_mode_tab_dm"
                onClick={() => setActiveMode('messages')}
                className={`flex-1 py-1 px-3 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all text-center ${
                  activeMode === 'messages'
                    ? 'bg-indigo-600/25 text-indigo-300 border border-indigo-500/15 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                Direct Messages
              </button>
            </div>

            {/* Content Area */}
            {activeMode === 'ai' ? (
              // AI Chatbot Interface (Original Behavior Preserved)
              <>
                <div ref={scrollRef} className="flex-grow overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-900/40 scrollbar-hide">
                  {messages.length === 0 && (
                    <div className="text-center py-6">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/10 to-indigo-500/10 flex items-center justify-center mx-auto mb-4 border border-white/5">
                        <Smile className="w-8 h-8 text-blue-400" />
                      </div>
                      <p className="text-white font-extrabold text-lg mb-1 tracking-tight">Meet Jo</p>
                      <p className="text-slate-400 text-xs font-semibold mb-4 px-4 leading-normal">Your AI Recruiter advisor & Career Companion.</p>
                      
                      <div className="grid grid-cols-2 gap-1.5 max-w-[340px] mx-auto px-2">
                        <button onClick={() => setInput("How can I improve my portfolio?")} className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/5 text-[9.5px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-1.5">
                          <Cpu className="w-3 h-3 text-blue-400" /> Portfolio Tips
                        </button>
                        <button onClick={() => setInput("What are the eligibility criteria?")} className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/5 text-[9.5px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-1.5">
                          <ShieldCheck className="w-3 h-3 text-blue-400" /> Eligibility
                        </button>
                        <button onClick={() => setInput("Tell me about the Problem Bridgelyn solves.")} className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/5 text-[9.5px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-1.5">
                          <MessageSquare className="w-3 h-3 text-blue-400" /> The Problem
                        </button>
                        <button onClick={() => setInput("How does the Solution work?")} className="px-2.5 py-2 rounded-xl bg-white/5 border border-white/5 text-[9.5px] text-slate-300 hover:bg-white/10 transition-all text-left flex items-center gap-1.5">
                          <Activity className="w-3 h-3 text-blue-400" /> The Solution
                        </button>
                      </div>
                    </div>
                  )}
                  {messages.map((msg, i) => (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={i} 
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[85%] p-4 rounded-2xl text-xs ${msg.role === 'user' ? 'bg-blue-600 text-white shadow-md' : 'bg-white/5 text-slate-200 border border-white/5'}`}>
                        <div className="prose prose-invert prose-xs max-w-none">
                          <ReactMarkdown>{msg.text}</ReactMarkdown>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {streamingText && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] p-4 rounded-2xl text-xs bg-white/5 text-slate-200 border border-white/5">
                        <div className="prose prose-invert prose-xs max-w-none">
                          <ReactMarkdown>{streamingText}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  )}
                  {isLoading && !streamingText && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] p-4 rounded-2xl bg-white/5 border border-white/5 flex flex-col gap-2 shadow-inner">
                        <div className="flex items-center gap-1.5 text-[10px] text-blue-400 font-bold font-mono uppercase tracking-widest leading-none">
                          <Bot className="w-3.5 h-3.5 text-blue-400 animate-spin" style={{ animationDuration: '4s' }} />
                          <span>Jo is typing...</span>
                        </div>
                        <div className="flex gap-1 px-1 py-0.5">
                          <motion.div 
                            className="w-1.5 h-1.5 bg-blue-500 rounded-full" 
                            animate={{ y: [0, -4, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
                          />
                          <motion.div 
                            className="w-1.5 h-1.5 bg-blue-500 rounded-full" 
                            animate={{ y: [0, -4, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.15 }}
                          />
                          <motion.div 
                            className="w-1.5 h-1.5 bg-blue-500 rounded-full" 
                            animate={{ y: [0, -4, 0] }}
                            transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Input with Toggle Thinking inside */}
                <div className="p-4 bg-slate-800/30 border-t border-white/5 flex flex-col gap-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[9px] font-black font-mono tracking-widest uppercase text-slate-500">Thinking Mode</span>
                    <button 
                      onClick={toggleThinking}
                      className={`text-[8px] font-black uppercase tracking-widest font-mono py-0.5 px-2 rounded-full border transition-all ${
                        useThinking 
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' 
                          : 'bg-white/5 text-slate-500 border-white/5 hover:text-slate-300'
                      }`}
                    >
                      {useThinking ? "Enabled (Deep)" : "Disabled (Fast)"}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="Type a message to Jo..."
                      className="w-full pl-4 pr-12 py-3 rounded-xl bg-white/5 border border-white/10 focus:bg-white/10 focus:border-blue-500 outline-none transition-all text-xs text-white placeholder:text-slate-600"
                    />
                    <button
                      onClick={handleSend}
                      disabled={isLoading || !input.trim()}
                      className="absolute right-1.5 top-1.5 w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center hover:bg-blue-500 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              // Secure Direct Message Interface with Friends System
              <>
                {!selectedMember ? (
                  // Selection & Search User directory
                  <div className="flex-grow flex flex-col overflow-hidden">
                    <div className="p-3 bg-slate-900/40 border-b border-white/5">
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="text"
                          placeholder="Search friends or members..."
                          value={searchUserQuery}
                          onChange={(e) => setSearchUserQuery(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                        />
                      </div>
                    </div>

                    <div className="flex-grow overflow-y-auto p-4 space-y-2 scrollbar-none">
                      {filteredUsers.length === 0 ? (
                        <div className="text-center py-12 text-slate-500 text-xs">
                          No users matching search query found.
                        </div>
                      ) : (
                        filteredUsers.map((member) => {
                          const relation = getRelationToMember(member);
                          const permission = verifyChatPermission(member);

                          return (
                            <div 
                              key={member.id}
                              onClick={() => setSelectedMember(member)}
                              className="p-3 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between hover:bg-white/10 transition-all cursor-pointer group"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-black text-white relative">
                                  {member.firstName ? member.firstName[0].toUpperCase() : member.email[0].toUpperCase()}
                                  <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-slate-900 ${relation.isFriend ? 'bg-emerald-500' : 'bg-slate-600'}`} />
                                </div>
                                <div className="text-left">
                                  <h4 className="text-xs font-bold text-white group-hover:text-indigo-400 transition-colors">
                                    {member.firstName} {member.lastName}
                                  </h4>
                                  <span className="text-[9px] font-mono tracking-widest text-slate-400 uppercase">
                                    {member.role || 'student'}
                                  </span>
                                </div>
                              </div>

                              <div className="text-right">
                                {relation.status === 'accepted' ? (
                                  <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase font-mono tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                                    <UserCheck className="w-2.5 h-2.5" />
                                    Friend
                                  </span>
                                ) : relation.status === 'pending' ? (
                                  <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase font-mono tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                                    <Clock className="w-2.5 h-2.5" />
                                    Pending
                                  </span>
                                ) : permission.allowed ? (
                                  <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase font-mono tracking-wider text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full">
                                    <MessageCircle className="w-2.5 h-2.5" />
                                    Direct
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase font-mono tracking-wider text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full">
                                    <Lock className="w-2.5 h-2.5" />
                                    Locked
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : (
                  // Selected member chat body
                  <div className="flex-grow flex flex-col overflow-hidden">
                    {/* Connection Gate Guard Panel */}
                    {(() => {
                      const permission = verifyChatPermission(selectedMember);
                      const relation = getRelationToMember(selectedMember);

                      if (!permission.allowed) {
                        return (
                          <div className="flex-grow p-6 flex flex-col justify-center items-center text-center space-y-6 bg-slate-950/20">
                            <div className="w-16 h-16 rounded-3xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 animate-pulse">
                              <Lock className="w-8 h-8" />
                            </div>
                            <div className="space-y-2 max-w-sm">
                              <h4 className="text-xs font-black font-mono tracking-widest text-rose-400 uppercase">Communication Clearance Revoked</h4>
                              <p className="text-[11px] text-zinc-400 leading-relaxed font-sans">{permission.reason}</p>
                            </div>

                            {/* Show Actions if relationship lock (Student to Student) */}
                            {permission.isStudentRelationshipLock && (
                              <div className="w-full bg-slate-800/30 p-4 border border-white/5 rounded-2xl flex flex-col items-center gap-3">
                                {relation.status === 'none' && (
                                  <>
                                    <p className="text-[10px] text-zinc-300">Would you like to transmit a mutual friend request signal to make contact?</p>
                                    <button
                                      onClick={() => handleSendFriendRequest(selectedMember.id)}
                                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest py-2 rounded-xl flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all"
                                    >
                                      <UserPlus className="w-3.5 h-3.5" />
                                      Send Friend Connection
                                    </button>
                                  </>
                                )}

                                {relation.status === 'pending' && relation.isSender && (
                                  <>
                                    <div className="flex items-center gap-2 text-amber-400 text-[10px]">
                                      <Clock className="w-3.5 h-3.5 animate-spin" />
                                      <span>Request Signal Active & Pending</span>
                                    </div>
                                    <button
                                      onClick={() => handleRemoveFriendRequest(selectedMember.id)}
                                      className="text-red-400 hover:text-red-300 underline font-mono text-[9px] font-black uppercase tracking-widest py-1"
                                    >
                                      Withdraw Signal
                                    </button>
                                  </>
                                )}

                                {relation.status === 'pending' && !relation.isSender && (
                                  <>
                                    <p className="text-[10px] text-indigo-300">This member sent you a friend request. Accept to enable instantly!</p>
                                    <div className="flex gap-2 w-full">
                                      <button
                                        onClick={() => handleAcceptFriendRequest(selectedMember.id)}
                                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-black uppercase tracking-widest py-2 rounded-xl flex items-center justify-center gap-1"
                                      >
                                        <Check className="w-3 h-3" />
                                        Accept
                                      </button>
                                      <button
                                        onClick={() => handleRemoveFriendRequest(selectedMember.id)}
                                        className="flex-1 bg-white/5 hover:bg-red-500 text-slate-300 hover:text-white border border-white/5 text-[9px] font-black uppercase tracking-widest py-2 rounded-xl"
                                      >
                                        Decline
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            )}

                            <button
                              onClick={() => setSelectedMember(null)}
                              className="text-[10px] text-slate-400 hover:text-white font-mono uppercase tracking-widest underline decoration-indigo-500/50"
                            >
                              Browse Other Members
                            </button>
                          </div>
                        );
                      }

                      // Allowed - Show Real-Time Chat messages
                      return (
                        <>
                          <div ref={p2pScrollRef} className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-900/30 scrollbar-none">
                            {directMessages.length === 0 ? (
                              <div className="text-center py-12">
                                <MessageCircle className="w-10 h-10 text-indigo-500/40 mx-auto mb-3" />
                                <p className="text-white text-xs font-bold leading-normal">Start Chatting</p>
                                <p className="text-slate-500 text-[10px] mt-1">Direct communication channel verified as active.</p>
                              </div>
                            ) : (
                              directMessages.map((msg, idx) => {
                                const isMe = msg.senderId === auth.currentUser?.uid;
                                return (
                                  <div 
                                    key={msg.id || idx}
                                    className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                  >
                                    <div className={`max-w-[80%] p-3.5 rounded-2xl text-xs shadow-sm ${isMe ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white/5 border border-white/5 text-slate-200 rounded-tl-none'}`}>
                                      <p className="text-slate-400 text-[8.5px] font-black uppercase font-mono tracking-widest mb-1 select-none">
                                        {isMe ? "You" : msg.senderName}
                                      </p>
                                      <p className="font-sans leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                            {peerIsTyping && (
                              <div className="flex justify-start animate-fade-in">
                                <div className="max-w-[80%] p-3.5 rounded-2xl bg-white/5 border border-white/5 text-slate-200 rounded-tl-none flex flex-col gap-2 shadow-inner">
                                  <div className="flex items-center gap-1.5 text-[10px] text-indigo-400 font-bold font-mono uppercase tracking-widest leading-none">
                                    <Clock className="w-3.5 h-3.5 text-indigo-400 animate-spin" style={{ animationDuration: '3s' }} />
                                    <span>{selectedMember.firstName} is typing...</span>
                                  </div>
                                  <div className="flex gap-1 px-1 py-0.5">
                                    <motion.div 
                                      className="w-1.5 h-1.5 bg-indigo-500 rounded-full" 
                                      animate={{ y: [0, -4, 0] }}
                                      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
                                    />
                                    <motion.div 
                                      className="w-1.5 h-1.5 bg-indigo-500 rounded-full" 
                                      animate={{ y: [0, -4, 0] }}
                                      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.15 }}
                                    />
                                    <motion.div 
                                      className="w-1.5 h-1.5 bg-indigo-500 rounded-full" 
                                      animate={{ y: [0, -4, 0] }}
                                      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                            {loadingDirectMessages && (
                              <div className="text-center text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                                Syncing messages...
                              </div>
                            )}
                          </div>

                          {/* Direct Message Input */}
                          <form onSubmit={handleSendDirectMessage} className="p-4 bg-slate-800/40 border-t border-white/5 flex gap-2">
                            <input
                              type="text"
                              value={directMessageText}
                              onChange={(e) => handleDirectMessageInputChange(e.target.value)}
                              placeholder="Send a private message..."
                              disabled={sendingDirectMessage}
                              className="flex-grow px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:bg-white/10 focus:border-indigo-500 transition-all"
                            />
                            <button
                              type="submit"
                              disabled={sendingDirectMessage || !directMessageText.trim()}
                              className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </form>
                        </>
                      );
                    })()}
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
