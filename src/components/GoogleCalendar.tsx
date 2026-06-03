import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar as CalendarIcon, 
  Plus, 
  Trash2, 
  RefreshCw, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle, 
  Search, 
  ExternalLink, 
  Edit3, 
  Clock, 
  MapPin, 
  FileText,
  X,
  ChevronRight,
  Filter,
  Layers,
  Sparkles
} from 'lucide-react';
import { auth, getCachedCalendarToken, setCachedCalendarToken, signInWithGoogleForCalendar } from '../firebase';

interface CalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  status?: string;
  htmlLink?: string;
  start?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  created?: string;
  updated?: string;
}

export default function GoogleCalendar() {
  const [token, setToken] = useState<string | null>(getCachedCalendarToken());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  
  // UI States
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  // Create / Edit modal state
  const [showModal, setShowModal] = useState<'create' | 'edit' | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  
  // Form fields
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('12:00');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('13:00');
  
  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState<'all' | 'upcoming' | 'today'>('upcoming');

  // API Error Info
  const [apiError, setApiError] = useState<{ message: string; code?: number; status?: string } | null>(null);

  // Sync token state on mount
  useEffect(() => {
    const cached = getCachedCalendarToken();
    if (cached) {
      setToken(cached);
    }
  }, []);

  // Fetch events whenever token becomes active/available
  useEffect(() => {
    if (token) {
      fetchEvents();
    }
  }, [token]);

  const handleConnect = async () => {
    try {
      setApiError(null);
      const activeToken = await signInWithGoogleForCalendar();
      setToken(activeToken);
    } catch (err: any) {
      console.error("Calendar OAuth login aborted/failed:", err);
      setApiError({ message: err.message || "Failed to complete Google OAuth login." });
    }
  };

  const handleDisconnect = () => {
    setCachedCalendarToken(null);
    setToken(null);
    setEvents([]);
  };

  const fetchEvents = async () => {
    if (!token) return;
    setLoading(true);
    setApiError(null);
    try {
      // Show events from beginning of today or a month ago to catch any recent items.
      const timeMin = new Date();
      timeMin.setHours(0, 0, 0, 0);
      const isoTimeMin = timeMin.toISOString();
      
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(isoTimeMin)}&maxResults=80`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      const data = await res.json();
      if (res.ok) {
        setEvents(data.items || []);
      } else {
        setApiError({
          message: data.error?.message || "Verify the Calendar API is enabled in Google Cloud Console.",
          code: data.error?.code,
          status: data.error?.status
        });
      }
    } catch (err: any) {
      setApiError({ message: "Unable to reach Google APIs. Make sure your internet connection or API settings are valid." });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    setSummary('');
    setDescription('');
    setLocation('');
    setStartDate(todayStr);
    setStartTime('10:00');
    setEndDate(todayStr);
    setEndTime('11:00');
    setEditingEvent(null);
    setShowModal('create');
  };

  const handleOpenEditModal = (event: CalendarEvent) => {
    setEditingEvent(event);
    setSummary(event.summary || '');
    setDescription(event.description || '');
    setLocation(event.location || '');
    
    // Parse Google's dates (e.g., 2026-06-03 or ISO string)
    const startStr = event.start?.dateTime || event.start?.date || '';
    const endStr = event.end?.dateTime || event.end?.date || '';
    
    if (startStr) {
      const dt = new Date(startStr);
      setStartDate(dt.toLocaleDateString('sv-SE')); // YYYY-MM-DD
      setStartTime(dt.toTimeString().substring(0, 5)); // HH:MM
    }
    if (endStr) {
      const dt = new Date(endStr);
      setEndDate(dt.toLocaleDateString('sv-SE')); // YYYY-MM-DD
      setEndTime(dt.toTimeString().substring(0, 5)); // HH:MM
    }
    
    setShowModal('edit');
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    
    setProcessing(true);
    setApiError(null);
    
    try {
      const startDateTimeStr = `${startDate}T${startTime}:00`;
      const endDateTimeStr = `${endDate}T${endTime}:00`;
      
      const startDT = new Date(startDateTimeStr);
      const endDT = new Date(endDateTimeStr);
      
      if (endDT <= startDT) {
        alert("The event end date/time must occur after the start date/time.");
        setProcessing(false);
        return;
      }

      const payload = {
        summary: summary.trim(),
        description: description.trim(),
        location: location.trim(),
        start: {
          dateTime: startDT.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
        },
        end: {
          dateTime: endDT.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
      };

      const url = showModal === 'edit' && editingEvent
        ? `https://www.googleapis.com/calendar/v3/calendars/primary/events/${editingEvent.id}`
        : `https://www.googleapis.com/calendar/v3/calendars/primary/events`;
        
      const method = showModal === 'edit' ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json();
      if (res.ok) {
        setShowModal(null);
        fetchEvents(); // Reload clean state
      } else {
        alert(`Error: ${data.error?.message || "Failed to commit calendar event changes."}`);
      }
    } catch (err: any) {
      console.error("Event persistence error:", err);
      alert("Failed to connect to Google Workspace services.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteEvent = async (eventId: string, eventTitle: string) => {
    if (!token) return;
    
    // MANDATORY Confirmation dialog before performing destructive operations
    const isConfirmed = window.confirm(
      `Are you sure you want to permanently delete the calendar event "${eventTitle || 'Untitled Event'}" from your Google Calendar?`
    );
    if (!isConfirmed) return;

    setDeletingId(eventId);
    setApiError(null);
    
    try {
      const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (res.ok) {
        setEvents((prev) => prev.filter(e => e.id !== eventId));
      } else {
        const data = await res.json();
        alert(`Error: ${data.error?.message || "Failed to remove event from Google Calendar."}`);
      }
    } catch (err) {
      console.error("Delete operation rejected:", err);
      alert("Failed to submit delete command to Google services.");
    } finally {
      setDeletingId(null);
    }
  };

  // Chronological group filtering
  const getFilteredEvents = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return events.filter(e => {
      // Apply search query
      const matchSearch = 
        (e.summary || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.location || '').toLowerCase().includes(searchQuery.toLowerCase());
        
      if (!matchSearch) return false;

      const eventStartStr = e.start?.dateTime || e.start?.date || '';
      if (!eventStartStr) return true;
      const eventDate = new Date(eventStartStr);
      
      if (timeFilter === 'today') {
        return eventDate >= today && eventDate < tomorrow;
      } else if (timeFilter === 'upcoming') {
        return eventDate >= today;
      }
      return true;
    });
  };

  const filteredEvents = getFilteredEvents();

  // Helpers for friendly date formatting
  const formatEventTime = (e: CalendarEvent) => {
    const startStr = e.start?.dateTime || e.start?.date;
    const endStr = e.end?.dateTime || e.end?.date;
    if (!startStr) return '';
    
    const startObj = new Date(startStr);
    
    // If it's an all-day event
    if (e.start?.date && !e.start?.dateTime) {
      return `All Day • ${startObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    
    const options: Intl.DateTimeFormatOptions = { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    };

    const timeStart = startObj.toLocaleTimeString(undefined, options);
    
    let timeEnd = '';
    if (endStr) {
      const endObj = new Date(endStr);
      timeEnd = ` - ${endObj.toLocaleTimeString(undefined, options)}`;
    }
    
    const dateStr = startObj.toLocaleDateString(undefined, { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });

    return `${dateStr} @ ${timeStart}${timeEnd}`;
  };

  return (
    <div className="min-h-[500px] bg-[#020617] rounded-[32px] border border-white/5 p-6 md:p-8 relative overflow-hidden backdrop-blur-xl" id="google-calendar-root">
      {/* Background radial glow visual accents */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/5 mb-6 gap-4" id="google-calendar-header">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black uppercase tracking-widest font-mono mb-2">
            <Layers className="w-3.5 h-3.5 text-blue-400" />
            Calendar sync engine
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight font-display">
            Workspace <span className="text-blue-500">Google Calendar</span>
          </h2>
        </div>

        {token && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono text-[9px] uppercase tracking-widest font-bold">
              <CalendarIcon className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
              Calendar online
            </div>
            <button 
              onClick={handleDisconnect}
              className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 transition-all font-mono text-[8px] uppercase tracking-widest font-extrabold"
              id="btn-calendar-disconnect"
            >
              Disconnect
            </button>
          </div>
        )}
      </div>

      {/* Non-Authenticated Setup Area */}
      {!token ? (
        <div className="flex flex-col items-center justify-center py-16 text-center space-y-6" id="calendar-oauth-prompt">
          <div className="w-20 h-20 rounded-[24px] bg-white/5 flex items-center justify-center border border-white/10 shadow-3xl text-blue-400">
            <CalendarIcon className="w-10 h-10 animate-bounce" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-lg font-black text-white uppercase tracking-wider font-mono">Sync Your Google Calendar</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Authenticate with your Google Workspace profile to seamlessly schedule interviews, mentor check-ins, or manage deadlines directly on your dynamic timeline. This platform writes back immediately to your Calendar.
            </p>
          </div>
          <div className="pt-2">
            <button 
              onClick={handleConnect}
              className="gsi-material-button text-xs font-bold transition-all transform hover:scale-[1.02]"
              id="btn-calendar-connect-google"
            >
              <div className="gsi-material-button-state"></div>
              <div className="gsi-material-button-content-wrapper bg-blue-600 hover:bg-blue-505 rounded-2xl p-[1px] shadow-xl shadow-blue-500/10">
                <div className="flex items-center gap-3 bg-[#020617] px-5 py-3 rounded-2xl text-white">
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }} className="w-4 h-4">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest">Connect Calendar Workspace</span>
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
        /* Authenticated Calendar Dashboard */
        <div className="space-y-6" id="calendar-operations-area">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white/[0.02] border border-white/5 rounded-2xl p-4">
            
            {/* Filter Toggle Buttons */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
              <button
                onClick={() => setTimeFilter('upcoming')}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase font-mono tracking-wider transition-all whitespace-nowrap ${timeFilter === 'upcoming' ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`}
              >
                Upcoming
              </button>
              <button
                onClick={() => setTimeFilter('today')}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase font-mono tracking-wider transition-all whitespace-nowrap ${timeFilter === 'today' ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`}
              >
                Today
              </button>
              <button
                onClick={() => setTimeFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase font-mono tracking-wider transition-all whitespace-nowrap ${timeFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-400 hover:text-white'}`}
              >
                All
              </button>
            </div>

            {/* Title / Search Field */}
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="SEARCH CALENDAR..."
                className="w-full bg-slate-950 text-white font-mono text-[9px] font-bold uppercase tracking-widest pl-9 pr-3 py-2 rounded-xl border border-white/5 outline-none focus:border-blue-500/40 transition-all placeholder:text-zinc-650"
              />
            </div>

            {/* Sync trigger & Create trigger */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button 
                onClick={fetchEvents}
                className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all flex items-center justify-center flex-shrink-0"
                title="Sync Google Calendar"
                id="btn-calendar-sync"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              
              <button 
                onClick={handleOpenCreateModal}
                className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-blue-600 text-white text-[9px] font-black uppercase tracking-widest hover:bg-blue-550 transition-all flex items-center justify-center gap-1.5 font-mono shadow-md shadow-blue-650/10"
                id="btn-calendar-new-event"
              >
                <Plus className="w-3.5 h-3.5" />
                Schedule Event
              </button>
            </div>
          </div>

          {/* Setup / Warning Banners */}
          {apiError && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-[11px] space-y-3" id="calendar-api-warning">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-500 mt-0.5 animate-pulse" />
                <div>
                  <p className="font-bold uppercase tracking-wider">Workspace Error: Calendar API Inactive</p>
                  <p className="font-sans text-slate-400 leading-relaxed mt-1">
                    {apiError.message.includes('not been used in project') ? (
                      <span>
                        The <strong>Google Calendar API</strong> needs to be enabled for your enterprise email <code>({auth.currentUser?.email})</code> in your Google Developer Project console.
                      </span>
                    ) : (
                      apiError.message
                    )}
                  </p>
                </div>
              </div>
              {apiError.message.includes('not been used in project') && (
                <div className="pt-2 border-t border-amber-500/10 flex flex-wrap gap-2.5 items-center justify-between text-[10px]">
                  <span className="text-slate-500 font-sans">Once it is active, click refresh to sync your scheduled agenda.</span>
                  <a 
                    href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 hover:text-black text-amber-400 font-mono font-bold uppercase transition-all flex items-center gap-1"
                  >
                    Activate Calendar API <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Events Matrix / List Area */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-3" id="calendar-loading-visual">
              <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
              <span className="text-[10px] font-black font-mono text-zinc-500 uppercase tracking-widest animate-pulse">Synchronizing timeline coordinates...</span>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="text-center py-20 px-4 border border-dashed border-white/5 rounded-3xl bg-[#050817]/40" id="calendar-empty-state">
              <CalendarIcon className="w-12 h-12 mx-auto text-zinc-700 mb-3" />
              <p className="text-xs font-black font-mono text-zinc-500 uppercase tracking-widest">No matching events scheduled</p>
              <p className="text-slate-400 text-xs mt-1.5 max-w-sm mx-auto font-sans leading-relaxed">
                {searchQuery ? "No events found matching your filter keyword phrase." : "Your schedule is clear. Use 'Schedule Event' above to chart a meeting or key task."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" id="calendar-events-grid">
              {filteredEvents.map((event) => (
                <motion.div
                  key={event.id}
                  layoutId={event.id}
                  className="bg-[#0b1026]/60 hover:bg-[#0e1633]/80 border border-white/5 hover:border-blue-500/20 p-5 rounded-2xl relative overflow-hidden group flex flex-col justify-between transition-all duration-300"
                >
                  {/* Styling indicator bar on top */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600/50 via-indigo-650/40 to-cyan-500/30 group-hover:from-blue-500 group-hover:to-cyan-400 transition-all duration-500" />

                  {/* Header Title & Actions */}
                  <div className="space-y-3 mb-4">
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[8px] font-black uppercase text-blue-400 tracking-wider bg-blue-500/5 px-2 py-0.5 rounded border border-blue-500/10">
                        {event.status === 'confirmed' ? 'Confirmed' : 'Event'}
                      </span>
                      <div className="flex items-center gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
                        <button 
                          onClick={() => handleOpenEditModal(event)}
                          className="p-1 rounded bg-slate-900 border border-white/5 text-slate-400 hover:text-white transition-all"
                          title="Edit event"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button 
                          onClick={() => handleDeleteEvent(event.id, event.summary || 'Untitled Event')}
                          disabled={deletingId === event.id}
                          className="p-1 rounded bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-all"
                          title="Delete event"
                        >
                          {deletingId === event.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono line-clamp-2">
                      {event.summary || "Untitled Calendar Event"}
                    </h4>

                    {/* Timeline text info */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center gap-2 text-[10px] text-slate-300 font-mono">
                        <Clock className="w-3.5 h-3.5 text-blue-400/80 flex-shrink-0" />
                        <span className="font-medium">{formatEventTime(event)}</span>
                      </div>
                      
                      {event.location && (
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-sans line-clamp-1">
                          <MapPin className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                          <span>{event.location}</span>
                        </div>
                      )}
                    </div>

                    {event.description && (
                      <p className="text-slate-500 text-[10px] leading-relaxed font-sans pt-1 border-t border-white/5 mt-2 line-clamp-3">
                        {event.description}
                      </p>
                    )}
                  </div>

                  {/* Footer metadata */}
                  <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[8px] font-mono text-zinc-600">
                    <span className="uppercase font-bold tracking-widest text-[7px]">
                      {event.id.substring(0, 15)}...
                    </span>
                    {event.htmlLink && (
                      <a 
                        href={event.htmlLink} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-0.5 text-blue-500/70 hover:text-blue-400 font-black uppercase tracking-wider"
                      >
                        Source <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREATE & EDIT EVENT DIALOG MODAL */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#070b1e] border border-white/10 p-6 rounded-[24px] max-w-lg w-full shadow-3xl text-left space-y-4 relative"
              id="event-action-modal"
            >
              <button 
                onClick={() => setShowModal(null)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                <CalendarIcon className="w-4.5 h-4.5 text-blue-400 animate-pulse" />
                <span className="text-xs font-black text-white uppercase tracking-widest font-mono">
                  {showModal === 'edit' ? 'Update Calendar Event' : 'Deploy Calendar Event'}
                </span>
              </div>

              <p className="text-[11px] text-slate-550 leading-relaxed font-sans">
                Fill in the details below to sync scheduled check-ins or interview coordinates straight to your Google Agenda.
              </p>

              <form onSubmit={handleSaveEvent} className="space-y-4">
                {/* Summary / Title */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">Event Summary Title</label>
                  <input 
                    type="text"
                    required
                    maxLength={140}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="ENTER TITLE..."
                    className="w-full bg-[#030617] text-white font-mono text-[11px] font-bold uppercase tracking-widest px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-blue-500/50 transition-all placeholder:text-zinc-700"
                  />
                </div>

                {/* Location */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">Location / Meet Link</label>
                  <input 
                    type="text"
                    maxLength={120}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="ENTER STREET ADDRESS OR AUDIO ROOM..."
                    className="w-full bg-[#030617] text-white font-sans text-xs px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-blue-500/50 transition-all placeholder:text-zinc-700"
                  />
                </div>

                {/* Start Date & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest font-mono">Start Date</label>
                    <input 
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-[#030617] text-white font-mono text-[10px] px-3 py-2 rounded-xl border border-white/10 outline-none text-center"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest font-mono">Start Time</label>
                    <input 
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full bg-[#030617] text-white font-mono text-[10px] px-3 py-2 rounded-xl border border-white/10 outline-none text-center"
                    />
                  </div>
                </div>

                {/* End Date & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest font-mono">End Date</label>
                    <input 
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-[#030617] text-white font-mono text-[10px] px-3 py-2 rounded-xl border border-white/10 outline-none text-center"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest font-mono">End Time</label>
                    <input 
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full bg-[#030617] text-white font-mono text-[10px] px-3 py-2 rounded-xl border border-white/10 outline-none text-center"
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black font-mono text-zinc-500 uppercase tracking-widest">Event Description</label>
                  <textarea 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="ADD EXPLANATORY AGENDA NOTES..."
                    className="w-full bg-[#030617] text-white font-sans text-xs leading-relaxed px-3.5 py-2.5 rounded-xl border border-white/10 outline-none focus:border-blue-500/50 transition-all placeholder:text-zinc-700"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 justify-end pt-2">
                  <button 
                    type="button"
                    onClick={() => setShowModal(null)}
                    className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 font-mono text-[9px] uppercase tracking-widest font-black hover:bg-white/10 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={processing || !summary.trim() || !startDate}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white font-mono text-[9px] uppercase tracking-widest font-black hover:bg-blue-550 transition-all flex items-center gap-1.5 shadow-lg shadow-blue-500/20"
                    id="btn-modal-save"
                  >
                    {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    {showModal === 'edit' ? 'Update Event' : 'Deploy Event'}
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
