'use client'

import React from 'react'
import { PlayCircleIcon, VideoCameraIcon, PhotoIcon } from '@heroicons/react/24/solid'

interface NewsItem {
  title: string
  link: string
  publisher?: string
  providerPublishTime?: number // Sometimes seconds, sometimes ms
  thumbnail?: {
    resolutions?: { url: string }[]
  }
  img?: string
  image?: string
  uuid?: string
}

interface NewsSectionProps {
  title: string
  newsItems: NewsItem[]
}

const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1611974765270-ca1258634369?auto=format&fit=crop&q=80&w=2664", 
  "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=2670",
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=2670", 
  "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?auto=format&fit=crop&q=80&w=2670",
  "https://images.unsplash.com/photo-1526304640155-24e5d12a4790?auto=format&fit=crop&q=80&w=2670"
]

export function NewsSection({ title, newsItems }: NewsSectionProps) {
  if (!newsItems || newsItems.length === 0) return null

  const mainStory = newsItems[0]
  const sideStories = newsItems.slice(1, 4)

  // --- SMART DATE FORMATTER ---
  const formatDateTime = (timestamp?: number) => {
    if (!timestamp) return 'Recent';
    
    // Auto-detect: If timestamp is small (e.g. 1700000000), it's seconds. If huge, it's ms.
    // 1000000000000 is a safe threshold (year 2001 in ms)
    const isSeconds = timestamp < 1000000000000;
    const date = new Date(timestamp * (isSeconds ? 1000 : 1));

    // If date is invalid or way off (e.g. 1970), fallback
    if (isNaN(date.getTime()) || date.getFullYear() < 2020) return 'Recent';

    // Format: "Dec 30, 7:30 PM"
    return date.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: 'numeric', 
      minute: '2-digit', 
      hour12: true 
    });
  }

  const getImageUrl = (item: NewsItem, index: number) => {
    if (item.thumbnail?.resolutions?.[0]?.url) return item.thumbnail.resolutions[0].url
    if (item.img) return item.img
    if (item.image) return item.image
    
    const fallbackIndex = (index + item.title.length) % FALLBACK_IMAGES.length
    return FALLBACK_IMAGES[fallbackIndex]
  }

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const target = e.currentTarget;
    target.onerror = null; 
    target.src = FALLBACK_IMAGES[Math.floor(Math.random() * FALLBACK_IMAGES.length)];
  }

  // ✅ FIX: Safety check for undefined link
  const isVideo = (link: string | undefined | null) => {
    if (!link) return false; 
    const lowerLink = link.toLowerCase();
    return lowerLink.includes('video') || lowerLink.includes('watch') || lowerLink.includes('youtube');
  }

  const isVideoContent = isVideo(mainStory.link)

  return (
    <div className="w-full bg-[#0f111a]/80 backdrop-blur-md border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-20">
      
      {/* HEADER */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-8 bg-indigo-500 rounded-full shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
          <h2 className="text-2xl font-bold text-white tracking-wide uppercase">{title}</h2>
        </div>
        <a href={mainStory.link} target="_blank" className="text-indigo-400 text-sm font-semibold hover:text-indigo-300 transition-colors flex items-center gap-1 group cursor-pointer">
          View all news <span className="group-hover:translate-x-1 transition-transform">→</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* --- MAIN STORY CARD --- */}
        <a 
          href={mainStory.link} target="_blank" rel="noreferrer"
          className="lg:col-span-2 relative group cursor-pointer overflow-hidden rounded-2xl min-h-[350px] lg:min-h-[450px] border border-slate-800 hover:border-indigo-500/50 transition-all shadow-lg block"
        >
          <img 
            src={getImageUrl(mainStory, 0)} 
            onError={handleImageError} 
            alt="news" 
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-60 bg-slate-900" 
          />
          
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
          
          {isVideoContent && (
            <div className="absolute inset-0 flex items-center justify-center z-20">
                <div className="w-20 h-20 bg-white/10 backdrop-blur-md border border-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-2xl group-hover:bg-indigo-600/80 group-hover:border-indigo-500">
                  <PlayCircleIcon className="w-12 h-12 text-white drop-shadow-lg" />
                </div>
            </div>
          )}
          
          <div className="absolute bottom-0 left-0 p-6 sm:p-8 z-30 w-full">
            <div className="flex items-center gap-2 mb-3">
                {isVideoContent ? (
                  <span className="bg-red-600/90 text-white text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1"><VideoCameraIcon className="w-3 h-3" /> WATCH</span>
                ) : (
                  <span className="bg-indigo-600/90 text-white text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1"><PhotoIcon className="w-3 h-3" /> STORY</span>
                )}
                <span className="bg-indigo-600 text-white text-[10px] font-bold px-3 py-1 rounded-full tracking-wider shadow-lg">FEATURED</span>
            </div>
            <h3 className="text-2xl sm:text-4xl font-bold text-white mb-3 leading-tight group-hover:text-indigo-200 transition-colors drop-shadow-md line-clamp-3">
              {mainStory.title}
            </h3>
            <div className="flex items-center gap-3 text-slate-300 text-sm font-medium">
                <span>{mainStory.publisher || 'Market News'}</span>
                <span className="w-1 h-1 bg-slate-500 rounded-full"></span>
                <span>{formatDateTime(mainStory.providerPublishTime)}</span>
            </div>
          </div>
        </a>

        {/* --- SIDE STORIES --- */}
        <div className="flex flex-col gap-4">
          {sideStories.map((item, i) => (
            <a 
              key={i} href={item.link} target="_blank" rel="noreferrer"
              className="flex flex-col justify-center bg-slate-800/40 border border-slate-700/50 p-5 rounded-xl hover:bg-slate-800 hover:border-indigo-500/30 transition-all cursor-pointer group h-full relative overflow-hidden"
            >
               <div className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-500 pointer-events-none">
                  <img 
                    src={getImageUrl(item, i + 1)} 
                    onError={handleImageError} 
                    className="w-full h-full object-cover grayscale" 
                  />
              </div>

              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wide border ${
                    i === 0 ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' : 
                    i === 1 ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 
                    'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    {item.publisher || "News"}
                  </span>
                  <span className="text-slate-500 text-xs font-medium">{formatDateTime(item.providerPublishTime)}</span>
                </div>
                <h4 className="text-slate-100 font-semibold leading-relaxed group-hover:text-indigo-400 transition-colors line-clamp-3">
                  {item.title}
                </h4>
              </div>
            </a>
          ))}
        </div>

      </div>
    </div>
  )
}