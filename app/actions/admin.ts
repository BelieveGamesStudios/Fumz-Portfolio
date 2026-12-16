'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { DEFAULT_SKILL_CATEGORIES, validateSkillCategories, type SkillCategory } from '@/lib/skills'
import { projectDetailsForSave, type ProjectActionType } from '@/lib/project-details'

export async function getAdminUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return user
}

// Projects actions
export async function getProjects() {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export async function addProject(projectData: {
  title: string
  description: string
  category: string
  image: string
  platforms: string[]
  link: string
  video_url?: string
  tags?: string[]
  action_type?: ProjectActionType
  website_url?: string
  download_url?: string
  screenshots?: Array<{ url: string; caption?: string }>
  status?: 'draft' | 'published'
}) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('projects')
    .insert([
      {
        user_id: user.id,
        title: projectData.title,
        description: projectData.description,
        category: projectData.category,
        image_url: projectData.image,
        platform: projectData.platforms.join(','),
        featured: false,
        video_url: projectData.video_url || null,
        ...projectDetailsForSave(projectData),
        screenshots: projectData.screenshots || [],
        status: projectData.status || 'published',
      },
    ])
    .select()

  if (error) throw error
  return data[0]
}

export async function updateProject(
  projectId: string,
  projectData: {
    title: string
    description: string
    category: string
    image: string
    platforms: string[]
    link: string
    video_url?: string
    tags?: string[]
    action_type?: ProjectActionType
    website_url?: string
    download_url?: string
    screenshots?: Array<{ url: string; caption?: string }>
    status?: 'draft' | 'published'
  }
) {
  const supabase = await createClient()
  const user = await getAdminUser()

  console.log('Updating project:', projectId)
  console.log('Update data:', projectData)

  const { data, error } = await supabase
    .from('projects')
    .update({
      title: projectData.title,
      description: projectData.description,
      category: projectData.category,
      image_url: projectData.image,
      platform: projectData.platforms.join(','),
      video_url: projectData.video_url || null,
      ...projectDetailsForSave(projectData),
      screenshots: projectData.screenshots || [],
      status: projectData.status || 'published',
      updated_at: new Date().toISOString(),
    })
    .eq('id', projectId)
    .eq('user_id', user.id)
    .select()

  if (error) throw error
  return data[0]
}

export async function updateProjectStatus(
  projectId: string,
  status: 'draft' | 'published'
) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('projects')
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', projectId)
    .eq('user_id', user.id)
    .select()

  if (error) throw error
  return data[0]
}

export async function deleteProject(projectId: string) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', user.id)

  if (error) throw error
}

// About section actions
export async function getAboutSection() {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('about_section')
    .select('*')
    .eq('user_id', user.id)
    .single()

  // It's okay if there's no about section yet
  if (error?.code === 'PGRST116') {
    return null
  }

  if (error) throw error
  return data
}

export async function updateAboutSection(aboutData: {
  title: string
  content: string
  image_url?: string
}) {
  const supabase = await createClient()
  const user = await getAdminUser()

  // Check if about section exists
  const existing = await getAboutSection()

  if (existing) {
    const { data, error } = await supabase
      .from('about_section')
      .update({
        title: aboutData.title,
        content: aboutData.content,
        image_url: aboutData.image_url,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .select()

    if (error) throw error
    return data[0]
  } else {
    const { data, error } = await supabase
      .from('about_section')
      .insert([
        {
          user_id: user.id,
          title: aboutData.title,
          content: aboutData.content,
          image_url: aboutData.image_url,
        },
      ])
      .select()

    if (error) throw error
    return data[0]
  }
}

// Contact submissions actions
export async function getContactSubmissions() {
  const supabase = await createClient()
  await getAdminUser() // Verify admin access

  const { data, error } = await supabase
    .from('contact_submissions')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export async function markContactAsRead(submissionId: string) {
  const supabase = await createClient()
  await getAdminUser()

  const { error } = await supabase
    .from('contact_submissions')
    .update({ read: true })
    .eq('id', submissionId)

  if (error) throw error
}

export async function archiveContact(submissionId: string) {
  const supabase = await createClient()
  await getAdminUser()

  const { error } = await supabase
    .from('contact_submissions')
    .update({ archived: true })
    .eq('id', submissionId)

  if (error) throw error
}

export async function deleteContact(submissionId: string) {
  const supabase = await createClient()
  await getAdminUser()

  const { error } = await supabase
    .from('contact_submissions')
    .delete()
    .eq('id', submissionId)

  if (error) throw error
}

export async function submitContactForm(formData: {
  name: string
  email: string
  subject?: string
  message: string
}) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('contact_submissions')
    .insert([
      {
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
      },
    ])

  if (error) throw error
}

// Skills actions
export async function getSkillCategories(): Promise<SkillCategory[]> {
  const supabase = await createClient()
  const user = await getAdminUser()
  const { data, error } = await supabase
    .from('skill_sections')
    .select('categories')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) throw new Error(`Unable to load skills: ${error.message}`)
  return validateSkillCategories(data ? data.categories : DEFAULT_SKILL_CATEGORIES)
}

export async function saveSkillCategories(categories: unknown): Promise<SkillCategory[]> {
  const supabase = await createClient()
  const user = await getAdminUser()
  const validated = validateSkillCategories(categories)
  const { error } = await supabase.from('skill_sections').upsert({
    user_id: user.id,
    categories: validated,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })

  if (error) throw new Error(`Unable to save skills: ${error.message}`)
  return validated
}

// Certifications actions
export async function getCertifications() {
  const supabase = await createClient()
  const user = await getAdminUser()

  try {
    const { data, error } = await supabase
      .from('certifications')
      .select('*')
      .eq('user_id', user.id)
      .order('issued_date', { ascending: false })

    if (error) {
      console.error('Certifications fetch error:', error.message, error.details, error.hint)
      throw new Error(`Failed to fetch certifications: ${error.message}`)
    }
    return data || []
  } catch (err: any) {
    console.error('Error in getCertifications:', err)
    throw err
  }
}

export async function addCertification(cert: { title: string; issuer: string; issued_date?: string; credential_url?: string }) {
  const supabase = await createClient()
  const user = await getAdminUser()

  try {
    console.log('Adding certification for user:', user.id)
    console.log('Certification data:', cert)

    const { data, error } = await supabase
      .from('certifications')
      .insert([
        {
          user_id: user.id,
          title: cert.title,
          issuer: cert.issuer,
          issued_date: cert.issued_date || null,
          credential_url: cert.credential_url || null,
        },
      ])
      .select()

    if (error) {
      console.error('Certification insert error - Message:', error.message)
      console.error('Certification insert error - Details:', error.details)
      console.error('Certification insert error - Hint:', error.hint)
      console.error('Certification insert error - Code:', error.code)

      if (error.message?.includes('row-level security')) {
        throw new Error('RLS policy prevents insert. The certifications table may not exist or RLS policies are not configured. Run the SQL setup script from SETUP_MISSING_TABLES.md')
      }

      if (error.code === 'PGRST116') {
        throw new Error('The certifications table does not exist. Please run the SQL setup script from SETUP_MISSING_TABLES.md')
      }

      throw new Error(`Failed to add certification: ${error.message}`)
    }

    console.log('Certification added successfully:', data)
    return data[0]
  } catch (err: any) {
    console.error('Error in addCertification:', err)
    throw err
  }
}

export async function deleteCertification(certId: string) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { error } = await supabase
    .from('certifications')
    .delete()
    .eq('id', certId)
    .eq('user_id', user.id)

  if (error) throw error
}
// Experience actions
export async function getExperiences() {
  const supabase = await createClient()
  // Public read access is allowed, but for admin we might want to ensure fetching
  // However, since we made it public, no special auth needed for reading, but for editing we use admin user

  const { data, error } = await supabase
    .from('experiences')
    .select('*')
    .order('start_date', { ascending: false })

  if (error && error.code !== 'PGRST116') { // Ignore "no rows" type errors if consistent
    // For new table, it might not exist yet if SQL script not run
    console.error('Error fetching experiences:', error)
    return []
  }
  return data || []
}

export async function addExperience(exp: {
  company: string
  role: string
  location?: string
  start_date: string
  end_date?: string | null
  current: boolean
  description?: string
  company_logo?: string
}) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('experiences')
    .insert([
      {
        user_id: user.id,
        company: exp.company,
        role: exp.role,
        location: exp.location,
        start_date: exp.start_date,
        end_date: exp.end_date || null,
        current: exp.current,
        description: exp.description,
        company_logo: exp.company_logo,
      },
    ])
    .select()

  if (error) throw error
  return data[0]
}

export async function updateExperience(
  id: string,
  exp: {
    company: string
    role: string
    location?: string
    start_date: string
    end_date?: string | null
    current: boolean
    description?: string
    company_logo?: string
  }
) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('experiences')
    .update({
      company: exp.company,
      role: exp.role,
      location: exp.location,
      start_date: exp.start_date,
      end_date: exp.end_date || null,
      current: exp.current,
      description: exp.description,
      company_logo: exp.company_logo,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()

  if (error) throw error
  return data[0]
}

export async function deleteExperience(id: string) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { error } = await supabase
    .from('experiences')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw error
}


export async function getSocialLinks(): Promise<Record<string, string>> {
  const supabase = await createClient()
  await getAdminUser()

  const { data, error } = await supabase
    .from('social_links')
    .select('platform, url')

  if (error) {
    console.error('Error fetching social links:', error)
    return {}
  }

  const map: Record<string, string> = {
    x: '',
    linkedin: '',
    github: '',
    instagram: '',
  }

  data?.forEach((row: { platform: string; url: string }) => {
    map[row.platform.toLowerCase()] = row.url || ''
  })

  return map
}

export async function updateSocialLinks(links: Record<string, string>) {
  const supabase = await createClient()
  await getAdminUser()

  const entries = Object.entries(links)
  for (const [platform, url] of entries) {
    const cleanPlatform = platform.toLowerCase().trim()
    const cleanUrl = url.trim()

    const { error } = await supabase
      .from('social_links')
      .upsert(
        {
          platform: cleanPlatform,
          url: cleanUrl,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'platform' }
      )

    if (error) {
      console.error(`Error updating social link for ${cleanPlatform}:`, error)
      throw error
    }
  }

  return true
}

// Creative Works actions
export interface CreativeWorkInput {
  title: string
  description?: string
  work_type: 'motion_graphics' | 'video'
  media_source: 'stream' | 'upload'
  video_url: string
  thumbnail_url?: string
  tags?: string[]
  status?: 'draft' | 'published'
}

export async function getCreativeWorks() {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('creative_works')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function addCreativeWork(workData: CreativeWorkInput) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('creative_works')
    .insert([
      {
        user_id: user.id,
        title: workData.title.trim(),
        description: workData.description?.trim() || null,
        work_type: workData.work_type,
        media_source: workData.media_source,
        video_url: workData.video_url.trim(),
        thumbnail_url: workData.thumbnail_url?.trim() || null,
        tags: workData.tags || [],
        status: workData.status || 'published',
      },
    ])
    .select()

  if (error) throw error
  return data[0]
}

export async function updateCreativeWork(workId: string, workData: CreativeWorkInput) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('creative_works')
    .update({
      title: workData.title.trim(),
      description: workData.description?.trim() || null,
      work_type: workData.work_type,
      media_source: workData.media_source,
      video_url: workData.video_url.trim(),
      thumbnail_url: workData.thumbnail_url?.trim() || null,
      tags: workData.tags || [],
      status: workData.status || 'published',
      updated_at: new Date().toISOString(),
    })
    .eq('id', workId)
    .eq('user_id', user.id)
    .select()

  if (error) throw error
  return data[0]
}

export async function updateCreativeWorkStatus(
  workId: string,
  status: 'draft' | 'published'
) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { data, error } = await supabase
    .from('creative_works')
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', workId)
    .eq('user_id', user.id)
    .select()

  if (error) throw error
  return data[0]
}

export async function deleteCreativeWork(workId: string) {
  const supabase = await createClient()
  const user = await getAdminUser()

  const { error } = await supabase
    .from('creative_works')
    .delete()
    .eq('id', workId)
    .eq('user_id', user.id)

  if (error) throw error
}
