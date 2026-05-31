import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Heart, 
  Eye, 
  Share2, 
  Repeat, 
  Award, 
  Users, 
  Flame, 
  Compass, 
  Sparkles, 
  CheckCircle2, 
  Globe, 
  Clock, 
  FileText, 
  Briefcase, 
  UserCheck, 
  ClipboardCheck,
  TrendingUp,
  AlertCircle,
  Megaphone,
  User as UserIcon,
  ShieldCheck,
  Zap,
  Bookmark
} from 'lucide-react';
import { db, auth } from '../firebase';
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  doc, 
  updateDoc, 
  increment, 
  arrayUnion, 
  arrayRemove, 
  where,
  getDocs,
  serverTimestamp 
} from 'firebase/firestore';

interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  authorEmail: string;
  content: string;
  category: string; // 'Achievement' | 'Global Impact' | 'Article/Blog' | 'Recruiting' | 'Job Posting' | 'Ideology' | 'Inspiration'
  timestamp: any;
  likes: { [userId: string]: boolean };
  likesCount: number;
  views: number;
  sharesCount: number;
  repostsCount: number;
  // Repost info
  isRepost?: boolean;
  repostComment?: string;
  parentPost?: {
    id: string;
    authorName: string;
    authorRole: string;
    content: string;
    category: string;
  };
}

interface ProfileViewEvent {
  id: string;
  viewerUid: string;
  viewerName: string;
  viewerRole: string;
  viewerEmail: string;
  timestamp: any;
}

export default function CommunityFeed({ userRole }: { userRole: string | null }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Achievement');
  const [publishing, setPublishing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Profile Views Analytics
  const [profileViewsCount, setProfileViewsCount] = useState(0);
  const [visitors, setVisitors] = useState<ProfileViewEvent[]>([]);
  const [visitorsLoading, setVisitorsLoading] = useState(true);

  // Reposting Dialog State
  const [repostingPost, setRepostingPost] = useState<Post | null>(null);
  const [repostComment, setRepostComment] = useState('');

  const currentUser = auth.currentUser;
  const viewedIncrementedPosts = useRef<Set<string>>(new Set());

  // Set default category according to role
  useEffect(() => {
    if (userRole === 'mentor') {
      setCategory('Ideology');
    } else if (userRole === 'recruiter' || userRole === 'company') {
      setCategory('Recruiting');
    } else {
      setCategory('Global Impact');
    }
  }, [userRole]);

  // Load Feed Posts
  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('timestamp', 'desc'), limit(100));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedPosts: Post[] = [];
      snapshot.forEach((doc) => {
        loadedPosts.push({ id: doc.id, ...doc.data() } as Post);
      });
      setPosts(loadedPosts);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching posts:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Load Profile Visitors Analytics
  useEffect(() => {
    if (!currentUser) return;

    // Visitors List
    const visitorsQuery = query(
      collection(db, 'profile_views'), 
      where('viewedUid', '==', currentUser.uid),
      orderBy('timestamp', 'desc'),
      limit(10)
    );

    const unsubscribeVisitors = onSnapshot(visitorsQuery, (snapshot) => {
      const logs: ProfileViewEvent[] = [];
      snapshot.forEach((doc) => {
        logs.push({ id: doc.id, ...doc.data() } as ProfileViewEvent);
      });
      setVisitors(logs);
      setProfileViewsCount(snapshot.size);
      setVisitorsLoading(false);
    }, (error) => {
      console.error('Error fetching profile views:', error);
      setVisitorsLoading(false);
    });

    return () => unsubscribeVisitors();
  }, [currentUser]);

  // Increment Post Impression (View Count) when rendered on screen
  const registerPostImpression = async (postId: string) => {
    if (viewedIncrementedPosts.current.has(postId)) return;
    viewedIncrementedPosts.current.add(postId);
    
    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, {
        views: increment(1)
      });
    } catch (e) {
      console.warn('Could not register post impression:', e);
    }
  };

  // Publish Post Handler
  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !content.trim()) return;

    setPublishing(true);
    try {
      // Get author display fields
      const userSnap = await getDocs(query(collection(db, 'users'), where('uid', '==', currentUser.uid)));
      let authorName = currentUser.displayName || currentUser.email?.split('@')[0] || 'Anonymous';
      let authorRole = userRole || 'student';

      if (!userSnap.empty) {
        const u = userSnap.docs[0].data();
        if (u.firstName) {
          authorName = `${u.firstName} ${u.lastName || ''}`.trim();
        }
        authorRole = u.role || authorRole;
      }

      await addDoc(collection(db, 'posts'), {
        authorId: currentUser.uid,
        authorName,
        authorRole,
        authorEmail: currentUser.email || '',
        content: content.trim(),
        category,
        timestamp: serverTimestamp(),
        likes: {},
        likesCount: 0,
        views: 0,
        sharesCount: 0,
        repostsCount: 0
      });

      setContent('');
      showToast('Post published to Bridgelyn professional stream!');
      
      // Award Gamification Points for contributing to community
      try {
        const { awardXP, XP_VALUES } = await import('../services/gamification');
        await awardXP(currentUser.uid, 50, 'Community Insight Published');
      } catch (axpe) {
        console.warn('XP award ignored:', axpe);
      }
    } catch (err) {
      console.error('Error adding post:', err);
    } finally {
      setPublishing(false);
    }
  };

  // Toggle Like Handler
  const handleToggleLike = async (post: Post) => {
    if (!currentUser) return;
    const postRef = doc(db, 'posts', post.id);
    const hasLiked = post.likes && post.likes[currentUser.uid];

    try {
      if (hasLiked) {
        await updateDoc(postRef, {
          [`likes.${currentUser.uid}`]: false,
          likesCount: increment(-1)
        });
      } else {
        await updateDoc(postRef, {
          [`likes.${currentUser.uid}`]: true,
          likesCount: increment(1)
        });
      }
    } catch (err) {
      console.error('Error toggling like:', err);
    }
  };

  // Share Content Copier
  const handleSharePost = async (post: Post) => {
    try {
      const shareText = `"${post.content}" - shared via Bridgelyn Ecosystem from ${post.authorName} (${post.authorRole.toUpperCase()})`;
      await navigator.clipboard.writeText(shareText);
      
      const postRef = doc(db, 'posts', post.id);
      await updateDoc(postRef, {
        sharesCount: increment(1)
      });

      showToast('Ecosystem share link copied to clipboard!');
    } catch (err) {
      showToast('Shared successfully!');
    }
  };

  // Publish Repost Handler
  const handlePublishRepost = async () => {
    if (!currentUser || !repostingPost) return;

    try {
      let authorName = currentUser.displayName || currentUser.email?.split('@')[0] || 'Anonymous';
      let authorRole = userRole || 'student';
      
      const userSnap = await getDocs(query(collection(db, 'users'), where('uid', '==', currentUser.uid)));
      if (!userSnap.empty) {
        const u = userSnap.docs[0].data();
        if (u.firstName) {
          authorName = `${u.firstName} ${u.lastName || ''}`.trim();
        }
        authorRole = u.role || authorRole;
      }

      await addDoc(collection(db, 'posts'), {
        authorId: currentUser.uid,
        authorName,
        authorRole,
        authorEmail: currentUser.email || '',
        content: repostComment.trim() || 'Shared a professional insight',
        category: 'Inspiration',
        timestamp: serverTimestamp(),
        likes: {},
        likesCount: 0,
        views: 0,
        sharesCount: 0,
        repostsCount: 0,
        isRepost: true,
        parentPost: {
          id: repostingPost.id,
          authorName: repostingPost.authorName,
          authorRole: repostingPost.authorRole,
          content: repostingPost.content,
          category: repostingPost.category
        }
      });

      // Update parent repost count
      const parentRef = doc(db, 'posts', repostingPost.id);
      await updateDoc(parentRef, {
        repostsCount: increment(1)
      });

      setRepostingPost(null);
      setRepostComment('');
      showToast('Ecosystem Repost complete!');
    } catch (err) {
      console.error('Repost failed:', err);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'Achievement':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Global Impact':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'Article/Blog':
        return 'bg-violet-500/10 text-violet-400 border-violet-500/20';
      case 'Recruiting':
      case 'Job Posting':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'Ideology':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-white/5';
    }
  };

  // Calculate total impressions across all posts made by currentUser
  const userPosts = posts.filter(p => p.authorId === currentUser?.uid);
  const totalPostViews = userPosts.reduce((acc, p) => acc + (p.views || 0), 0);
  const totalPostLikes = userPosts.reduce((acc, p) => acc + (p.likesCount || 0), 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start relative">
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-8 right-8 z-50 bg-slate-900 border border-emerald-500/30 text-white px-6 py-4 rounded-2xl flex items-center gap-3 shadow-[0_4px_30px_rgba(16,185,129,0.25)]"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-xs font-bold tracking-tight">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FEED CENTER COLUMN */}
      <div className="lg:col-span-2 space-y-6">
        {/* Post Publisher */}
        <div className="p-6 md:p-8 bg-zinc-950/80 rounded-[32px] border border-white/10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-[80px] pointer-events-none" />
          
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-blue-500" />
            <h3 className="text-xs font-black uppercase text-blue-400 tracking-wider">Professional Insight Publisher</h3>
          </div>

          <form onSubmit={handlePublishPost} className="space-y-4">
            <div className="relative">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={
                  userRole === 'mentor' 
                    ? "Share professional philosophies, mentoring ideologies, or guidance..."
                    : userRole === 'recruiter' || userRole === 'company'
                      ? "Share career openings, recruitment updates, or company highlights..."
                      : "Post achievements, global impact initiatives, research blogs, or academic successes..."
                }
                maxLength={800}
                rows={4}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs md:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all resize-none"
              />
              <span className="absolute bottom-3 right-3 text-[10px] text-zinc-600 font-mono">
                {content.length}/800
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                <span className="text-[10px] font-black uppercase text-zinc-500 tracking-wider">Post Type:</span>
                <div className="flex flex-wrap gap-1.5">
                  {userRole === 'mentor' ? (
                    ['Ideology', 'Inspiration', 'Article/Blog'].map((catName) => (
                      <button
                        key={catName}
                        type="button"
                        onClick={() => setCategory(catName)}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase transition-all ${category === catName ? 'bg-indigo-600 text-white' : 'bg-white/5 text-zinc-500 hover:text-zinc-300'}`}
                      >
                        {catName}
                      </button>
                    ))
                  ) : userRole === 'recruiter' || userRole === 'company' ? (
                    ['Recruiting', 'Job Posting', 'Inspiration'].map((catName) => (
                      <button
                        key={catName}
                        type="button"
                        onClick={() => setCategory(catName)}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase transition-all ${category === catName ? 'bg-amber-600 text-white' : 'bg-white/5 text-zinc-500 hover:text-zinc-300'}`}
                      >
                        {catName}
                      </button>
                    ))
                  ) : (
                    ['Global Impact', 'Achievement', 'Article/Blog'].map((catName) => (
                      <button
                        key={catName}
                        type="button"
                        onClick={() => setCategory(catName)}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase transition-all ${category === catName ? 'bg-blue-600 text-white' : 'bg-white/5 text-zinc-500 hover:text-zinc-300'}`}
                      >
                        {catName}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={publishing || !content.trim()}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:hover:bg-blue-600 text-white text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
              >
                {publishing ? 'Publishing...' : 'Publish'} <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>

        {/* FEED POSTS LIST */}
        <div className="space-y-6">
          {loading ? (
            <div className="p-12 text-center text-zinc-500">
              <span className="inline-block animate-pulse text-xs font-bold tracking-widest uppercase">Stream Loading...</span>
            </div>
          ) : posts.length === 0 ? (
            <div className="p-12 text-center bg-zinc-950 rounded-[32px] border border-white/5 text-zinc-500 space-y-2">
              <Compass className="w-10 h-10 text-zinc-700 mx-auto" />
              <p className="text-sm font-bold uppercase tracking-tight text-white">No community posts yet</p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">Be the first to publish a professional achievement, project blog, or recruitment news!</p>
            </div>
          ) : (
            posts.map((post) => {
              const hasLiked = post.likes && post.likes[currentUser?.uid || ''];
              return (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  onViewportEnter={() => registerPostImpression(post.id)}
                  className="p-6 md:p-8 bg-zinc-950/40 border border-white/5 hover:border-white/10 rounded-[32px] transition-all space-y-4 shadow-sm"
                >
                  {/* Author Header */}
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center font-black text-white text-sm">
                        {post.authorName ? post.authorName.charAt(0).toUpperCase() : 'B'}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-white text-sm">{post.authorName}</span>
                          <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-500 text-[8px] uppercase font-black tracking-widest">{post.authorRole}</span>
                        </div>
                        <span className="text-[10px] text-zinc-500 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-zinc-600" />
                          {post.timestamp ? new Date(post.timestamp.seconds * 1000).toLocaleDateString() : 'Active Recently'}
                        </span>
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${getCategoryColor(post.category)}`}>
                      {post.category}
                    </span>
                  </div>

                  {/* Post Content */}
                  <div className="text-zinc-200 text-xs md:text-sm leading-relaxed whitespace-pre-wrap">
                    {post.content}
                  </div>

                  {/* Nested Repost Parent */}
                  {post.isRepost && post.parentPost && (
                    <div className="p-4 md:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                      <div className="flex justify-between items-center text-[10px]">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-slate-300">{post.parentPost.authorName}</span>
                          <span className="px-1.5 py-0.2 rounded bg-white/5 text-slate-500 font-extrabold text-[7px] uppercase uppercase tracking-wider">{post.parentPost.authorRole}</span>
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-white/15 text-[8px] uppercase tracking-wider text-slate-400 font-medium">
                          {post.parentPost.category}
                        </span>
                      </div>
                      <p className="text-slate-400 text-xs line-clamp-3">
                        {post.parentPost.content}
                      </p>
                    </div>
                  )}

                  {/* Actions / Metrics Bar */}
                  <div className="pt-4 border-t border-white/5 flex items-center justify-between text-zinc-500 text-xs">
                    {/* View Count Indicator */}
                    <div className="flex items-center gap-1.5" title="Impressions tracked in real-time">
                      <Eye className="w-4 h-4 text-zinc-600" />
                      <span className="font-mono text-[11px] text-zinc-400 font-bold">{post.views || 0} <span className="text-[9px] text-zinc-600 uppercase font-sans tracking-wide">Views</span></span>
                    </div>

                    {/* Social Action Controls */}
                    <div className="flex items-center gap-3 md:gap-5">
                      {/* Repost Toggle */}
                      <button
                        onClick={() => {
                          setRepostingPost(post);
                          setRepostComment('');
                        }}
                        className="flex items-center gap-1 hover:text-indigo-400 font-bold transition-all p-1"
                        title="Repost insight with your comments"
                      >
                        <Repeat className="w-4 h-4" />
                        <span className="font-mono text-[11px]">{post.repostsCount || 0}</span>
                      </button>

                      {/* Share Copy */}
                      <button
                        onClick={() => handleSharePost(post)}
                        className="flex items-center gap-1 hover:text-teal-400 font-bold transition-all p-1"
                        title="Copy shareable link"
                      >
                        <Share2 className="w-4 h-4" />
                        {post.sharesCount ? <span className="font-mono text-[11px]">{post.sharesCount}</span> : null}
                      </button>

                      {/* Like Action */}
                      <button
                        onClick={() => handleToggleLike(post)}
                        className={`flex items-center gap-1 font-bold transition-all p-1.5 rounded-lg ${hasLiked ? 'text-rose-500 bg-rose-500/5' : 'hover:text-rose-400'}`}
                      >
                        <Heart className={`w-4 h-4 ${hasLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                        <span className="font-mono text-[11px]">{post.likesCount || 0}</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT SIDEBAR: PROFILE VISITOR LIST & METRICS */}
      <div className="space-y-6">
        {/* Profile Statistics Panel */}
        <div className="p-6 md:p-8 bg-zinc-950/80 rounded-[32px] border border-white/10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 rounded-full blur-[60px] pointer-events-none" />
          
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              <h3 className="text-xs font-black uppercase text-white tracking-widest">Profile Insights</h3>
            </div>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
              <div className="text-2xl font-black text-indigo-400 font-mono mb-1">{profileViewsCount}</div>
              <div className="text-[9px] text-zinc-500 font-extrabold uppercase tracking-wider">Profile Views</div>
            </div>
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
              <div className="text-2xl font-black text-blue-400 font-mono mb-1">{totalPostViews}</div>
              <div className="text-[9px] text-zinc-500 font-extrabold uppercase tracking-wider">Post Impressions</div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-zinc-500">Post Engagement Rate</span>
              <span className="font-bold text-white font-mono">{totalPostViews > 0 ? ((totalPostLikes / totalPostViews) * 100).toFixed(1) : '0.0'}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-indigo-500" 
                style={{ width: `${totalPostViews > 0 ? Math.min(100, (totalPostLikes / totalPostViews) * 100) : 0}%` }} 
              />
            </div>
          </div>
        </div>

        {/* Visitors Hub: "Who viewed your profile" */}
        <div className="p-6 md:p-8 bg-zinc-950/80 rounded-[32px] border border-white/10 shadow-2xl">
          <div className="flex items-center gap-2.5 mb-6">
            <Users className="w-5 h-5 text-blue-500" />
            <div className="flex flex-col">
              <h3 className="text-xs font-black uppercase text-white tracking-widest">Who Viewed Your Profile</h3>
              <p className="text-[9px] text-zinc-500">Mentors, companies, and peers visiting your link</p>
            </div>
          </div>

          <div className="space-y-4">
            {visitorsLoading ? (
              <div className="py-8 text-center text-zinc-600 text-xs font-bold animate-pulse">
                SCANNING Ecosystem SATELLITE...
              </div>
            ) : visitors.length === 0 ? (
              <div className="py-8 text-center bg-white/5 rounded-2xl border border-white/5 space-y-2">
                <ShieldCheck className="w-8 h-8 text-zinc-700 mx-auto" />
                <p className="text-[11px] font-bold uppercase text-white tracking-tight">Zero visitors logged</p>
                <p className="text-[9px] text-zinc-500 max-w-xs mx-auto px-4">Generate visibility by adding projects, blogging, and commenting on relevant initiatives.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1 scrollbar-thin">
                {visitors.map((visitor) => (
                  <div 
                    key={visitor.id}
                    className="p-3.5 rounded-2xl bg-white/5 border border-white/5 flex items-start gap-3 hover:border-indigo-500/30 transition-all"
                  >
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center font-bold text-xs text-white uppercase">
                      {visitor.viewerName ? visitor.viewerName.charAt(0) : 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-white truncate line-clamp-1">{visitor.viewerName}</span>
                        <span className={`px-1.5 py-0.2 rounded text-[7px] font-black uppercase tracking-wider ${getCategoryColor(visitor.viewerRole === 'recruiter' || visitor.viewerRole === 'company' ? 'Recruiting' : 'Student')}`}>
                          {visitor.viewerRole}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-500 truncate">{visitor.viewerEmail}</p>
                      
                      <div className="flex items-center gap-1 mt-1 text-[8px] text-zinc-600">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{visitor.timestamp ? new Date(visitor.timestamp.seconds * 1000).toLocaleTimeString() : 'Just now'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* REPOST MODAL/POPUP */}
      <AnimatePresence>
        {repostingPost && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-950 border border-white/15 rounded-[36px] p-6 md:p-8 w-full max-w-lg shadow-[0_0_60px_rgba(37,99,235,0.15)] space-y-6"
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Repeat className="w-4 h-4 text-blue-500" />
                  <h3 className="text-sm font-black uppercase tracking-widest text-white">Ecosystem Repost</h3>
                </div>
                <button
                  onClick={() => setRepostingPost(null)}
                  className="p-2 hover:bg-white/5 rounded-full text-zinc-500 hover:text-white transition-all"
                >
                  <Clock className="w-4 h-4 rotate-45" />
                </button>
              </div>

              <div className="space-y-4">
                <textarea
                  value={repostComment}
                  onChange={(e) => setRepostComment(e.target.value)}
                  placeholder="Introduce this professional insight or share why you're reposting..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs md:text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-blue-600 resize-none"
                  rows={3}
                />

                <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1 text-xs">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="font-extrabold text-blue-400">{repostingPost.authorName}</span>
                    <span className="px-1 header text-zinc-500 uppercase text-[8px] font-black">{repostingPost.category}</span>
                  </div>
                  <p className="text-zinc-400 line-clamp-3 leading-relaxed">
                    {repostingPost.content}
                  </p>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  onClick={() => setRepostingPost(null)}
                  className="px-5 py-2.5 rounded-xl border border-white/10 text-xs font-bold text-zinc-400 hover:bg-white/5 transition-all uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePublishRepost}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-500 shadow-lg shadow-blue-600/20 uppercase tracking-wide flex items-center gap-1.5"
                >
                  Confirm Repost <Repeat className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
