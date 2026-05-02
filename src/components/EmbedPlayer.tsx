import React from 'react';
import { ExternalLink, Play, Code2, Figma, Youtube, Github } from 'lucide-react';

interface EmbedPlayerProps {
  url: string;
  title?: string;
}

export default function EmbedPlayer({ url, title }: EmbedPlayerProps) {
  const getEmbedUrl = (inputUrl: string) => {
    try {
      const urlObj = new URL(inputUrl);
      
      // YouTube
      if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be')) {
        let videoId = '';
        if (urlObj.hostname.includes('youtu.be')) {
          videoId = urlObj.pathname.slice(1);
        } else {
          videoId = urlObj.searchParams.get('v') || '';
        }
        if (videoId) return `https://www.youtube.com/embed/${videoId}`;
      }
      
      // Figma
      if (urlObj.hostname.includes('figma.com')) {
        return `https://www.figma.com/embed?embed_host=astra&url=${encodeURIComponent(inputUrl)}`;
      }
      
      // CodePen
      if (urlObj.hostname.includes('codepen.io')) {
        const parts = urlObj.pathname.split('/');
        // Format: /user/pen/id or /user/details/id
        const penId = parts[parts.length - 1];
        const user = parts[1];
        return `https://codepen.io/${user}/embed/${penId}?default-tab=result&theme-id=dark`;
      }

      // Replit
      if (urlObj.hostname.includes('replit.com')) {
        return `${inputUrl}?embed=true`;
      }

      // GitHub Gist
      if (urlObj.hostname.includes('gist.github.com')) {
        // Gists don't embed easily in iframes without hacks, but we can try
        return null;
      }

      return inputUrl;
    } catch (e) {
      return inputUrl;
    }
  };

  const embedUrl = getEmbedUrl(url);

  if (!embedUrl || url.includes('github.com') && !url.includes('gist')) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-slate-900/50 rounded-2xl border border-white/10 aspect-video group">
        <Github className="w-12 h-12 text-slate-700 group-hover:text-white transition-colors mb-4" />
        <p className="text-sm font-bold text-slate-400 mb-6 text-center">GitHub repositories cannot be embedded directly.</p>
        <a 
          href={url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="px-6 py-2 rounded-xl bg-white text-slate-900 font-bold text-xs flex items-center gap-2 hover:bg-slate-200 transition-all"
        >
          View Source <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  const isFigma = url.includes('figma.com');
  const isYoutube = url.includes('youtube.com') || url.includes('youtu.be');
  const isCode = url.includes('codepen.io') || url.includes('replit.com');

  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/10 group">
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 flex items-center gap-2">
          {isYoutube && <Youtube className="w-3 h-3 text-red-500" />}
          {isFigma && <Figma className="w-3 h-3 text-purple-400" />}
          {isCode && <Code2 className="w-3 h-3 text-blue-400" />}
          <span className="text-[10px] font-bold text-white uppercase tracking-widest">{title || 'Interactive Demo'}</span>
        </div>
      </div>
      
      <iframe 
        src={embedUrl}
        className="w-full h-full border-none"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        loading="lazy"
        title={title || "Embedded Content"}
      />

      <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
        <a 
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-white hover:bg-white/10 transition-all"
          title="Open in new tab"
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}
