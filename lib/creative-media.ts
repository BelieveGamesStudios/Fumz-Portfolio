export const PRESET_CREATIVE_TAGS = [
  'DaVinci Resolve',
  'GIMP',
  'Blender',
  'After Effects',
  'Premiere Pro',
  'Motion Graphics',
  '3D Animation',
  'Color Grading',
  'VFX',
] as const

export type CreativeWorkType = 'motion_graphics' | 'video'
export type CreativeMediaSource = 'stream' | 'upload'
export type CreativeStatus = 'draft' | 'published'

export interface ParsedVideoSource {
  platform: string
  embedUrl: string | null
  thumbnailUrl: string | null
  isDirectVideo: boolean
}

export function normalizeCreativeTags(tags: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []

  for (const raw of tags) {
    const trimmed = raw.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
  }

  return result
}

export function parseStreamingVideo(url: string, mediaSource?: CreativeMediaSource): ParsedVideoSource {
  const trimmed = (url || '').trim()
  if (!trimmed) {
    return {
      platform: 'Video',
      embedUrl: null,
      thumbnailUrl: null,
      isDirectVideo: false,
    }
  }

  // Direct uploaded video or video file URL
  if (
    mediaSource === 'upload' ||
    /\.(mp4|webm|mov|m4v|ogg|ogv)(\?.*)?$/i.test(trimmed) ||
    trimmed.startsWith('/api/media/')
  ) {
    return {
      platform: 'Direct Upload',
      embedUrl: null,
      thumbnailUrl: null,
      isDirectVideo: true,
    }
  }

  // YouTube (watch, shorts, live, embed, youtu.be)
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/i
  )
  if (ytMatch?.[1]) {
    const id = ytMatch[1]
    return {
      platform: 'YouTube',
      embedUrl: `https://www.youtube.com/embed/${id}?rel=0`,
      thumbnailUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      isDirectVideo: false,
    }
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/i)
  if (vimeoMatch?.[1]) {
    return {
      platform: 'Vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      thumbnailUrl: null,
      isDirectVideo: false,
    }
  }

  // Streamable
  const streamableMatch = trimmed.match(/streamable\.com\/(?:e\/)?([a-zA-Z0-9]+)/i)
  if (streamableMatch?.[1]) {
    return {
      platform: 'Streamable',
      embedUrl: `https://streamable.com/e/${streamableMatch[1]}`,
      thumbnailUrl: null,
      isDirectVideo: false,
    }
  }

  // Loom
  const loomMatch = trimmed.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/i)
  if (loomMatch?.[1]) {
    return {
      platform: 'Loom',
      embedUrl: `https://www.loom.com/embed/${loomMatch[1]}`,
      thumbnailUrl: null,
      isDirectVideo: false,
    }
  }

  // Dailymotion
  const dmMatch = trimmed.match(/(?:dailymotion\.com\/video\/|dai\.ly\/)([a-zA-Z0-9]+)/i)
  if (dmMatch?.[1]) {
    return {
      platform: 'Dailymotion',
      embedUrl: `https://www.dailymotion.com/embed/video/${dmMatch[1]}`,
      thumbnailUrl: null,
      isDirectVideo: false,
    }
  }

  // Google Drive
  const gdriveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/i)
  if (gdriveMatch?.[1]) {
    return {
      platform: 'Google Drive',
      embedUrl: `https://drive.google.com/file/d/${gdriveMatch[1]}/preview`,
      thumbnailUrl: null,
      isDirectVideo: false,
    }
  }

  // TikTok
  const tiktokMatch = trimmed.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/i)
  if (tiktokMatch?.[1]) {
    return {
      platform: 'TikTok',
      embedUrl: `https://www.tiktok.com/embed/v2/${tiktokMatch[1]}`,
      thumbnailUrl: null,
      isDirectVideo: false,
    }
  }

  // Fallback for other external links
  return {
    platform: 'External Stream',
    embedUrl: null,
    thumbnailUrl: null,
    isDirectVideo: false,
  }
}
