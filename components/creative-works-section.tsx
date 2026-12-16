'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Film, Sparkles, Play, Tag, ExternalLink, Layers } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  parseStreamingVideo,
  type CreativeWorkType,
} from '@/lib/creative-media'

interface CreativeWork {
  id: string
  title: string
  description?: string | null
  work_type: CreativeWorkType
  media_source: 'stream' | 'upload'
  video_url: string
  thumbnail_url?: string | null
  tags?: string[]
  created_at?: string
}

export function CreativeWorksSection() {
  const [works, setWorks] = useState<CreativeWork[]>([])
  const [loading, setLoading] = useState(true)
  const [activeType, setActiveType] = useState<'all' | CreativeWorkType>('all')
  const [activeTag, setActiveTag] = useState<string>('all')
  const [selectedWork, setSelectedWork] = useState<CreativeWork | null>(null)

  useEffect(() => {
    async function fetchWorks() {
      try {
        const res = await fetch('/api/creative-works')
        if (res.ok) {
          const data = await res.json()
          setWorks(Array.isArray(data) ? data : [])
        }
      } catch (err) {
        console.error('Error fetching creative works:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchWorks()
  }, [])

  const availableTags = useMemo(() => {
    const map = new Map<string, string>()
    works.forEach((w) => {
      ;(w.tags || []).forEach((tag) => {
        const trimmed = tag.trim()
        if (trimmed && !map.has(trimmed.toLowerCase())) {
          map.set(trimmed.toLowerCase(), trimmed)
        }
      })
    })
    return Array.from(map.values())
  }, [works])

  const filteredWorks = useMemo(() => {
    return works.filter((w) => {
      const matchesType = activeType === 'all' || w.work_type === activeType
      const matchesTag =
        activeTag === 'all' ||
        (w.tags || []).some((t) => t.toLowerCase() === activeTag.toLowerCase())
      return matchesType && matchesTag
    })
  }, [works, activeType, activeTag])

  return (
    <section
      id="creative-works"
      className="relative w-full py-20 px-4 sm:px-8 lg:px-14 bg-[#FAFAFC] border-t border-neutral-200/80"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-10 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E31B23]" />
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Motion &amp; Visuals
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-neutral-900 tracking-tight uppercase">
              Creative Works
            </h2>
          </div>

          {/* Type Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'all' as const, label: 'All Works', icon: <Layers className="w-3.5 h-3.5" /> },
              {
                value: 'motion_graphics' as const,
                label: 'Motion Graphics',
                icon: <Sparkles className="w-3.5 h-3.5" />,
              },
              { value: 'video' as const, label: 'Videos', icon: <Film className="w-3.5 h-3.5" /> },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setActiveType(item.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                  activeType === item.value
                    ? 'bg-[#E31B23] text-white shadow-sm'
                    : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tool / Tag Filter Bar */}
        {availableTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mr-1">
              Tools:
            </span>
            <button
              type="button"
              onClick={() => setActiveTag('all')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                activeTag === 'all'
                  ? 'bg-neutral-900 text-white'
                  : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
              }`}
            >
              All Tools
            </button>
            {availableTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                  activeTag.toLowerCase() === tag.toLowerCase()
                    ? 'bg-neutral-900 text-white'
                    : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Tag className="w-3 h-3" />
                {tag}
              </button>
            ))}
          </div>
        )}

        {/* Creative Works Grid */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-neutral-500 text-sm">Loading creative works...</p>
          </div>
        ) : filteredWorks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredWorks.map((work) => {
              const parsed = parseStreamingVideo(work.video_url, work.media_source)
              const thumb = work.thumbnail_url || parsed.thumbnailUrl

              return (
                <button
                  key={work.id}
                  type="button"
                  onClick={() => setSelectedWork(work)}
                  className="group text-left bg-white rounded-2xl overflow-hidden border border-neutral-200/80 shadow-sm hover:shadow-xl hover:border-neutral-300 transition-all duration-300 flex flex-col cursor-pointer"
                >
                  {/* Thumbnail / Video Preview */}
                  <div className="relative aspect-video w-full overflow-hidden bg-neutral-950">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={work.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : parsed.isDirectVideo ? (
                      <video
                        src={work.video_url}
                        muted
                        preload="metadata"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-neutral-900 to-neutral-800 text-neutral-400">
                        <Film className="w-10 h-10 mb-2 text-neutral-500" />
                        <span className="text-xs font-semibold uppercase tracking-wider">
                          {parsed.platform}
                        </span>
                      </div>
                    )}

                    {/* Dark gradient + Play button */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent group-hover:from-black/80 transition-colors" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-14 h-14 rounded-full bg-[#E31B23]/95 group-hover:bg-[#E31B23] group-hover:scale-110 transition-all flex items-center justify-center shadow-lg">
                        <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                      </div>
                    </div>

                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm text-white text-[10px] font-bold uppercase tracking-wider">
                        {work.work_type === 'motion_graphics' ? 'Motion Graphics' : 'Video'}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-white/90 text-neutral-900 text-[10px] font-bold uppercase tracking-wider">
                        {parsed.platform}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="text-lg font-extrabold text-neutral-900 group-hover:text-[#E31B23] transition-colors line-clamp-1">
                        {work.title}
                      </h3>
                      {work.description && (
                        <p className="text-xs sm:text-sm text-neutral-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {work.description}
                        </p>
                      )}
                    </div>

                    {(work.tags || []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-neutral-100">
                        {(work.tags || []).map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-[11px] font-semibold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="p-10 rounded-2xl bg-white border border-neutral-200/80 text-center">
            <p className="text-sm text-neutral-500">
              No creative works published yet. Check back soon for motion graphics and video reels.
            </p>
          </div>
        )}
      </div>

      {/* Embedded Video Viewer Modal */}
      <Dialog open={!!selectedWork} onOpenChange={(open) => !open && setSelectedWork(null)}>
        <DialogContent className="max-w-5xl w-[95vw] p-0 overflow-hidden bg-neutral-950 border-neutral-800 text-white rounded-2xl shadow-2xl">
          {selectedWork && (() => {
            const parsed = parseStreamingVideo(selectedWork.video_url, selectedWork.media_source)
            return (
              <div>
                <div className="aspect-video w-full bg-black">
                  {parsed.isDirectVideo ? (
                    <video
                      src={selectedWork.video_url}
                      poster={selectedWork.thumbnail_url || undefined}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : parsed.embedUrl ? (
                    <iframe
                      src={parsed.embedUrl}
                      title={selectedWork.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
                      <Film className="w-10 h-10 text-neutral-500" />
                      <p className="text-sm text-neutral-300">
                        This video cannot be embedded directly. Open it on {parsed.platform}.
                      </p>
                      <a
                        href={selectedWork.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E31B23] hover:bg-[#c9151c] text-white text-xs font-bold transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Watch on {parsed.platform}
                      </a>
                    </div>
                  )}
                </div>

                <div className="p-5 sm:p-6 space-y-3 bg-neutral-950 border-t border-neutral-800">
                  <DialogHeader className="text-left space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <DialogTitle className="text-lg sm:text-xl font-extrabold text-white">
                        {selectedWork.title}
                      </DialogTitle>
                      {!parsed.isDirectVideo && (
                        <a
                          href={selectedWork.video_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-white transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open on {parsed.platform}
                        </a>
                      )}
                    </div>
                    <DialogDescription className="text-xs text-neutral-400">
                      {selectedWork.work_type === 'motion_graphics' ? 'Motion Graphics' : 'Video'}{' '}
                      &bull; {parsed.platform}
                    </DialogDescription>
                  </DialogHeader>

                  {selectedWork.description && (
                    <p className="text-sm text-neutral-300 leading-relaxed">
                      {selectedWork.description}
                    </p>
                  )}

                  {(selectedWork.tags || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(selectedWork.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-full bg-neutral-800 text-neutral-200 text-xs font-semibold border border-neutral-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })()}
        </DialogContent>
      </Dialog>
    </section>
  )
}
