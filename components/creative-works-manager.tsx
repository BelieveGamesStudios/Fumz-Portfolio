'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  getCreativeWorks,
  addCreativeWork,
  updateCreativeWork,
  updateCreativeWorkStatus,
  deleteCreativeWork,
} from '@/app/actions/admin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/use-toast'
import { FileUploadOrUrl } from '@/components/ui/file-upload-or-url'
import {
  PRESET_CREATIVE_TAGS,
  normalizeCreativeTags,
  parseStreamingVideo,
  type CreativeStatus,
  type CreativeWorkType,
} from '@/lib/creative-media'
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Film,
  Sparkles,
  Play,
  X,
  Tag,
} from 'lucide-react'

interface CreativeWork {
  id: string
  title: string
  description?: string | null
  work_type: CreativeWorkType
  media_source: 'stream' | 'upload'
  video_url: string
  thumbnail_url?: string | null
  tags?: string[]
  status?: CreativeStatus
  created_at?: string
}

export function CreativeWorksManager() {
  const [works, setWorks] = useState<CreativeWork[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [previewWork, setPreviewWork] = useState<CreativeWork | null>(null)
  const [tagInput, setTagInput] = useState('')
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    work_type: 'motion_graphics' as CreativeWorkType,
    video_url: '',
    thumbnail_url: '',
    tags: [] as string[],
    status: 'published' as CreativeStatus,
  })

  useEffect(() => {
    loadWorks()
  }, [])

  async function loadWorks() {
    try {
      setLoading(true)
      const data = await getCreativeWorks()
      setWorks(data)
    } catch (error) {
      console.error('Failed to load creative works:', error)
      toast({
        title: 'Error',
        description: 'Failed to load creative works',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const suggestedTags = useMemo(() => {
    const existing = works.flatMap((w) => w.tags || [])
    return normalizeCreativeTags([...PRESET_CREATIVE_TAGS, ...existing])
  }, [works])

  const parsedFormVideo = useMemo(
    () => parseStreamingVideo(formData.video_url),
    [formData.video_url]
  )

  function addTag(rawTag: string) {
    const parts = rawTag
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    if (parts.length === 0) return

    setFormData((current) => ({
      ...current,
      tags: normalizeCreativeTags([...current.tags, ...parts]),
    }))
    setTagInput('')
  }

  function removeTag(tagToRemove: string) {
    setFormData((current) => ({
      ...current,
      tags: current.tags.filter((t) => t.toLowerCase() !== tagToRemove.toLowerCase()),
    }))
  }

  function toggleSuggestedTag(tag: string) {
    const exists = formData.tags.some((t) => t.toLowerCase() === tag.toLowerCase())
    if (exists) {
      removeTag(tag)
    } else {
      addTag(tag)
    }
  }

  function resetForm() {
    setFormData({
      title: '',
      description: '',
      work_type: 'motion_graphics',
      video_url: '',
      thumbnail_url: '',
      tags: [],
      status: 'published',
    })
    setTagInput('')
    setEditingId(null)
  }

  function handleNew() {
    resetForm()
    setIsOpen(true)
  }

  function handleEdit(work: CreativeWork) {
    setFormData({
      title: work.title,
      description: work.description || '',
      work_type: work.work_type || 'motion_graphics',
      video_url: work.video_url || '',
      thumbnail_url: work.thumbnail_url || '',
      tags: work.tags || [],
      status: work.status || 'published',
    })
    setTagInput('')
    setEditingId(work.id)
    setIsOpen(true)
  }

  async function handleSubmit() {
    if (!formData.title.trim() || !formData.video_url.trim()) {
      toast({
        title: 'Missing Required Fields',
        description: 'Title and a video upload or streaming link are required.',
        variant: 'destructive',
      })
      return
    }

    try {
      setSaving(true)
      const mediaSource = parsedFormVideo.isDirectVideo ? 'upload' : 'stream'
      const finalTags = normalizeCreativeTags([
        ...formData.tags,
        ...(tagInput.trim() ? [tagInput.trim()] : []),
      ])

      const payload = {
        title: formData.title,
        description: formData.description,
        work_type: formData.work_type,
        media_source: mediaSource as 'stream' | 'upload',
        video_url: formData.video_url,
        thumbnail_url: formData.thumbnail_url || parsedFormVideo.thumbnailUrl || undefined,
        tags: finalTags,
        status: formData.status,
      }

      if (editingId) {
        await updateCreativeWork(editingId, payload)
        toast({ title: 'Success', description: 'Creative work updated successfully' })
      } else {
        await addCreativeWork(payload)
        toast({ title: 'Success', description: 'Creative work added successfully' })
      }

      setIsOpen(false)
      resetForm()
      await loadWorks()
    } catch (error: any) {
      console.error('Save creative work error:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to save creative work',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleStatus(work: CreativeWork) {
    const currentStatus = work.status || 'published'
    const nextStatus: CreativeStatus = currentStatus === 'published' ? 'draft' : 'published'
    try {
      await updateCreativeWorkStatus(work.id, nextStatus)
      toast({
        title: 'Visibility Updated',
        description: `"${work.title}" is now ${nextStatus === 'published' ? 'Published' : 'Draft'}.`,
      })
      await loadWorks()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update creative work status',
        variant: 'destructive',
      })
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this creative work?')) return
    try {
      await deleteCreativeWork(id)
      toast({ title: 'Success', description: 'Creative work deleted successfully' })
      await loadWorks()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete creative work',
        variant: 'destructive',
      })
    }
  }

  if (loading) return <div>Loading creative works...</div>

  return (
    <div className="space-y-4">
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button
            onClick={handleNew}
            className="gap-2 bg-neutral-900 hover:bg-neutral-800 text-white font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Creative Work
          </Button>
        </DialogTrigger>

        <DialogContent className="max-w-[95vw] sm:max-w-[90vw] md:max-w-3xl w-full max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden rounded-2xl bg-white border border-neutral-200 shadow-2xl">
          <DialogHeader className="p-5 sm:p-6 pb-4 border-b border-neutral-100 bg-neutral-50/70 shrink-0">
            <DialogTitle className="text-lg sm:text-xl font-bold text-neutral-900">
              {editingId ? 'Edit Creative Work' : 'Add Creative Work'}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-neutral-500">
              Showcase motion graphics, edits, and videos via streaming links or direct R2 upload.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 min-w-0">
            {/* Title */}
            <div className="space-y-1.5">
              <Label htmlFor="creative-title" className="text-xs font-bold text-neutral-800">
                Title *
              </Label>
              <Input
                id="creative-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Cybernetic Title Sequence / Blender Reel"
              />
            </div>

            {/* Type & Publish Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2">
                <Label className="text-xs font-bold text-neutral-800">Category</Label>
                <div className="inline-flex w-full rounded-lg bg-neutral-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, work_type: 'motion_graphics' })}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      formData.work_type === 'motion_graphics'
                        ? 'bg-neutral-900 text-white shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Motion Graphics
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, work_type: 'video' })}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      formData.work_type === 'video'
                        ? 'bg-neutral-900 text-white shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <Film className="w-3.5 h-3.5" />
                    Video
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2">
                <Label className="text-xs font-bold text-neutral-800">Visibility Status</Label>
                <div className="inline-flex w-full rounded-lg bg-neutral-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, status: 'published' })}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      formData.status === 'published'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Published
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, status: 'draft' })}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      formData.status === 'draft'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    Draft
                  </button>
                </div>
              </div>
            </div>

            {/* Video Upload or Streaming Link */}
            <FileUploadOrUrl
              label="Video / Motion Graphic *"
              value={formData.video_url}
              onChange={(url) => setFormData({ ...formData, video_url: url })}
              folder="creative"
              accept="video/*"
              maxSizeMB={1000}
              placeholder="https://youtube.com/watch?v=..., https://vimeo.com/..., https://streamable.com/..."
              description="Upload a video directly to Cloudflare R2 (up to 1GB) or paste a streaming link (YouTube, Vimeo, Streamable, Loom, Dailymotion, Google Drive, TikTok)."
            />

            {/* Live Embedded Preview inside Modal */}
            {formData.video_url && (
              <div className="rounded-xl border border-neutral-200 bg-neutral-950 overflow-hidden">
                <div className="px-3 py-2 bg-neutral-900 text-white flex items-center justify-between text-xs">
                  <span className="font-semibold">Embedded Viewer Preview</span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-neutral-200">
                    {parsedFormVideo.platform}
                  </span>
                </div>
                <div className="aspect-video w-full bg-black">
                  {parsedFormVideo.isDirectVideo ? (
                    <video
                      src={formData.video_url}
                      poster={formData.thumbnail_url || undefined}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : parsedFormVideo.embedUrl ? (
                    <iframe
                      src={parsedFormVideo.embedUrl}
                      title="Creative work preview"
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-neutral-400 p-4 text-center">
                      No inline embed available for this URL — it will open as an external link.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Optional Thumbnail */}
            <FileUploadOrUrl
              label="Custom Thumbnail (Optional)"
              value={formData.thumbnail_url}
              onChange={(url) => setFormData({ ...formData, thumbnail_url: url })}
              folder="projects"
              accept="image/*"
              maxSizeMB={25}
              placeholder="https://example.com/thumbnail.jpg"
              description="Optional poster image. YouTube links automatically fetch a thumbnail if left empty."
            />

            {/* Tags (DaVinci Resolve, GIMP, Blender & Custom) */}
            <div className="space-y-2.5">
              <Label className="text-xs font-bold text-neutral-800">
                Tools &amp; Software Tags
              </Label>

              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault()
                      addTag(tagInput)
                    }
                  }}
                  placeholder="Add custom tag (e.g., DaVinci Resolve, GIMP, Blender) and press Enter"
                  className="text-xs sm:text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addTag(tagInput)}
                  className="shrink-0"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>

              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-900 text-white text-xs font-semibold"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="hover:text-red-300 cursor-pointer"
                        aria-label={`Remove ${tag}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] font-semibold text-neutral-500 mr-1">Quick tags:</span>
                {suggestedTags.map((tag) => {
                  const selected = formData.tags.some(
                    (t) => t.toLowerCase() === tag.toLowerCase()
                  )
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleSuggestedTag(tag)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#E31B23] text-white border-[#E31B23]'
                          : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {tag}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="creative-description" className="text-xs font-bold text-neutral-800">
                Description (Optional)
              </Label>
              <textarea
                id="creative-description"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Notes on creative direction, compositing, grading, or 3D workflow..."
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-[#E31B23] resize-none"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 border-t border-neutral-100 bg-neutral-50/70 flex items-center justify-end gap-2.5 shrink-0">
            <Button variant="outline" onClick={() => setIsOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={saving}
              className="bg-[#E31B23] hover:bg-[#c9151c] text-white font-bold"
            >
              {saving ? 'Saving...' : editingId ? 'Update Creative Work' : 'Save Creative Work'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Works List */}
      <div className="grid gap-4">
        {works.map((work) => {
          const isPublished = (work.status || 'published') === 'published'
          const parsed = parseStreamingVideo(work.video_url, work.media_source)
          const thumb = work.thumbnail_url || parsed.thumbnailUrl

          return (
            <Card
              key={work.id}
              className={`p-4 sm:p-5 border shadow-xs hover:border-neutral-300 transition-all bg-white ${
                isPublished ? 'border-neutral-200/90' : 'border-amber-200/90 bg-amber-50/20'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setPreviewWork(work)}
                    className="relative w-24 h-16 rounded-lg overflow-hidden bg-neutral-900 border border-neutral-200 shrink-0 group cursor-pointer"
                    title="Open embedded viewer"
                  >
                    {thumb ? (
                      <img src={thumb} alt={work.title} className="w-full h-full object-cover" />
                    ) : parsed.isDirectVideo ? (
                      <video
                        src={work.video_url}
                        muted
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-400">
                        <Film className="w-5 h-5" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/35 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                      <Play className="w-5 h-5 text-white fill-white" />
                    </div>
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-base sm:text-lg text-neutral-900 break-words">
                        {work.title}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          isPublished
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {isPublished ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {isPublished ? 'Published' : 'Draft'}
                      </span>
                    </div>

                    {work.description && (
                      <p className="text-xs sm:text-sm text-neutral-600 mt-1 line-clamp-2">
                        {work.description}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      <span className="text-[11px] bg-neutral-100 text-neutral-700 font-semibold px-2 py-0.5 rounded border border-neutral-200/80">
                        {work.work_type === 'motion_graphics' ? 'Motion Graphics' : 'Video'}
                      </span>
                      <span className="text-[11px] bg-red-50 text-[#E31B23] font-semibold px-2 py-0.5 rounded border border-red-200/80">
                        {parsed.platform}
                      </span>
                      {(work.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 text-[11px] bg-neutral-50 text-neutral-700 font-medium px-2 py-0.5 rounded border border-neutral-200"
                        >
                          <Tag className="w-2.5 h-2.5 text-neutral-400" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:flex-shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggleStatus(work)}
                    className={`gap-1.5 flex-1 sm:flex-initial text-xs font-medium ${
                      isPublished
                        ? 'border-amber-300 text-amber-800 hover:bg-amber-50'
                        : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                    }`}
                  >
                    {isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {isPublished ? 'Draft' : 'Publish'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(work)}
                    className="gap-1.5 flex-1 sm:flex-initial text-xs font-medium border-neutral-300 text-neutral-800 hover:bg-neutral-100"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(work.id)}
                    className="gap-1.5 flex-1 sm:flex-initial text-xs font-medium bg-red-600 hover:bg-red-700 text-white shadow-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {works.length === 0 && !loading && (
        <Card className="p-8 text-center text-muted-foreground">
          No creative works yet. Add your first motion graphic or video!
        </Card>
      )}

      {/* Embedded Viewer Modal for Admin Preview */}
      <Dialog open={!!previewWork} onOpenChange={(open) => !open && setPreviewWork(null)}>
        <DialogContent className="max-w-4xl w-[95vw] p-0 overflow-hidden bg-neutral-950 border-neutral-800 text-white rounded-2xl">
          {previewWork && (() => {
            const parsed = parseStreamingVideo(previewWork.video_url, previewWork.media_source)
            return (
              <div>
                <DialogHeader className="p-4 sm:p-5 border-b border-neutral-800">
                  <DialogTitle className="text-base sm:text-lg font-bold text-white">
                    {previewWork.title}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-neutral-400">
                    {previewWork.work_type === 'motion_graphics' ? 'Motion Graphics' : 'Video'} &bull;{' '}
                    {parsed.platform}
                  </DialogDescription>
                </DialogHeader>
                <div className="aspect-video w-full bg-black">
                  {parsed.isDirectVideo ? (
                    <video
                      src={previewWork.video_url}
                      poster={previewWork.thumbnail_url || undefined}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : parsed.embedUrl ? (
                    <iframe
                      src={parsed.embedUrl}
                      title={previewWork.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
                      <p className="text-sm text-neutral-300">
                        This streaming URL cannot be embedded inline.
                      </p>
                      <a
                        href={previewWork.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full bg-[#E31B23] text-white text-xs font-bold"
                      >
                        Open Video Link
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )
          })()}
        </DialogContent>
      </Dialog>
    </div>
  )
}
