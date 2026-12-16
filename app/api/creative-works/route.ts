import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('creative_works')
    .select('id, title, description, work_type, media_source, video_url, thumbnail_url, tags, status, created_at, updated_at')
    .eq('status', 'published')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching creative works:', error)
    return Response.json([], { status: 500 })
  }

  return Response.json(data || [])
}
