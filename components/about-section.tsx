"use client"

import { useEffect, useRef, useState } from "react"
import { getPublicAboutSection, getPublicSkills } from "@/app/actions/public"
import { Award, Code2, Layers, Cpu } from "lucide-react"

interface Skill {
  id: string
  skill_name: string
  level: number
  category: string
}

interface SkillCategory {
  name: string
  skills: Skill[]
}

const DEFAULT_SKILLS: SkillCategory[] = [
  {
    name: "Game Development",
    skills: [
      { id: "1", skill_name: "Programming & Scripting (C#)", level: 92, category: "Game Development" },
      { id: "2", skill_name: "Game Architecture & Design", level: 88, category: "Game Development" },
      { id: "3", skill_name: "Asset Pipeline & Physics", level: 85, category: "Game Development" },
      { id: "4", skill_name: "Optimization & Profiling", level: 82, category: "Game Development" },
    ],
  },
  {
    name: "XR Development",
    skills: [
      { id: "5", skill_name: "Unity XR Interaction Toolkit", level: 94, category: "XR Development" },
      { id: "6", skill_name: "Spatial Computing & Audio", level: 88, category: "XR Development" },
      { id: "7", skill_name: "AR Foundation (ARKit / ARCore)", level: 85, category: "XR Development" },
      { id: "8", skill_name: "Headset Latency Optimization", level: 80, category: "XR Development" },
    ],
  },
  {
    name: "Platforms & Hardware",
    skills: [
      { id: "9", skill_name: "Meta Quest 2 & 3 / Pro", level: 92, category: "Platforms & Hardware" },
      { id: "10", skill_name: "Apple Vision Pro & iOS", level: 84, category: "Platforms & Hardware" },
      { id: "11", skill_name: "PCVR & SteamVR", level: 88, category: "Platforms & Hardware" },
      { id: "12", skill_name: "Cross-Platform Android", level: 82, category: "Platforms & Hardware" },
    ],
  },
  {
    name: "Tools & Ecosystem",
    skills: [
      { id: "13", skill_name: "Unity Engine 6 / LTS", level: 95, category: "Tools & Ecosystem" },
      { id: "14", skill_name: "Blender 3D Modeling", level: 80, category: "Tools & Ecosystem" },
      { id: "15", skill_name: "Git / Perforce Version Control", level: 88, category: "Tools & Ecosystem" },
      { id: "16", skill_name: "Shader Graph & VFX Graph", level: 78, category: "Tools & Ecosystem" },
    ],
  },
]

export function AboutSection() {
  const [skillsData, setSkillsData] = useState<SkillCategory[]>(DEFAULT_SKILLS)
  const [aboutContent, setAboutContent] = useState<{ title: string; content: string; image_url?: string } | null>(null)
  const [projectCount, setProjectCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const [about, skills, projectsRes] = await Promise.all([
          getPublicAboutSection().catch(() => null),
          getPublicSkills().catch(() => []),
          fetch("/api/projects")
            .then((res) => (res.ok ? res.json() : []))
            .catch(() => []),
        ])

        if (Array.isArray(projectsRes)) {
          setProjectCount(projectsRes.length)
        }

        if (about) {
          setAboutContent({
            title: about.title,
            content: about.content,
            image_url: about.image_url,
          })
        }

        if (skills && skills.length > 0) {
          // Group skills by category
          const grouped: Record<string, Skill[]> = {}
          skills.forEach((s) => {
            const cat = s.category || "General"
            if (!grouped[cat]) grouped[cat] = []
            grouped[cat].push(s)
          })

          const formatted: SkillCategory[] = Object.keys(grouped).map((catName) => ({
            name: catName,
            skills: grouped[catName],
          }))
          if (formatted.length > 0) {
            setSkillsData(formatted)
          }
        }
      } catch (err) {
        console.error("Error loading about/skills data:", err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  return (
    <section id="about" className="relative w-full py-20 px-4 sm:px-8 lg:px-14 bg-[#FAFAFC] border-t border-neutral-200/80">
      <div className="max-w-7xl mx-auto">
        {/* Top Tag */}
        <div className="flex items-center gap-2 mb-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E31B23]" />
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
            About The Creator
          </span>
        </div>
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-neutral-900 tracking-tight uppercase mb-12">
          Afolabi Funmilade
        </h2>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left Column: Bio & Core Mission */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-8 bg-white rounded-3xl border border-neutral-200/80 shadow-sm space-y-6">
              <h3 className="text-xl font-extrabold text-neutral-900 tracking-tight">
                {aboutContent?.title || "Crafting Next-Generation Virtual Worlds"}
              </h3>

              {aboutContent?.content ? (
                <div
                  className="prose text-sm text-neutral-600 leading-relaxed space-y-4"
                  dangerouslySetInnerHTML={{ __html: aboutContent.content }}
                />
              ) : (
                <div className="text-sm text-neutral-600 leading-relaxed space-y-4">
                  <p>
                    I am an XR &amp; Game Developer dedicated to building high-performance, immersive virtual experiences and interactive software. Specializing in Unity, C#, and spatial computing, my work bridges imagination and code.
                  </p>
                  <p>
                    From multiplayer VR escape rooms to enterprise mixed reality training and mobile applications, I focus on intuitive interactions, smooth frame rates, and unforgettable player presence.
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="#contact"
                  className="px-5 py-2.5 rounded-full bg-[#E31B23] text-white text-xs font-bold hover:bg-[#c9151c] transition-colors shadow-sm"
                >
                  Collaborate with Fumz
                </a>
                <a
                  href="/resume.pdf"
                  download="resume.pdf"
                  className="px-5 py-2.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold transition-colors"
                >
                  Download CV
                </a>
              </div>
            </div>

            {/* Quick Stat Pill */}
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 bg-white rounded-2xl border border-neutral-200/80 text-center">
                <span className="block text-2xl font-black text-[#E31B23]">3+</span>
                <span className="text-[11px] font-semibold text-neutral-500 uppercase">Years Coding</span>
              </div>
              <div className="p-4 bg-white rounded-2xl border border-neutral-200/80 text-center">
                <span className="block text-2xl font-black text-neutral-900">
                  {projectCount !== null ? projectCount : "—"}
                </span>
                <span className="text-[11px] font-semibold text-neutral-500 uppercase">Projects Shipped</span>
              </div>
              <div className="p-4 bg-white rounded-2xl border border-neutral-200/80 text-center">
                <span className="block text-2xl font-black text-neutral-900">2</span>
                <span className="text-[11px] font-semibold text-neutral-500 uppercase">Hackathons Won</span>
              </div>
            </div>
          </div>

          {/* Right Column: Key Technical Arsenal */}
          <div className="lg:col-span-7">
            <div className="p-8 bg-white rounded-3xl border border-neutral-200/80 shadow-sm">
              <h3 className="text-xl font-extrabold text-neutral-900 tracking-tight mb-6">
                Technical Arsenal &amp; Capabilities
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {skillsData.map((category) => (
                  <div key={category.name} className="space-y-3">
                    <span className="text-xs font-black uppercase tracking-wider text-neutral-400">
                      {category.name}
                    </span>
                    <div className="space-y-2.5">
                      {category.skills.map((skill) => (
                        <div key={skill.id || skill.skill_name} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold text-neutral-800">
                            <span>{skill.skill_name}</span>
                            <span className="text-[#E31B23]">{skill.level}%</span>
                          </div>
                          {/* Progress bar */}
                          <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#E31B23] rounded-full transition-all duration-700"
                              style={{ width: `${skill.level}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
