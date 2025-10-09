"use client"

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import StudentNavbar from '@/components/StudentNavbar'
import { signOut } from 'next-auth/react'
import { useUserData } from '@/lib/context/UserDataContext'

export default function Student() {
  // Use UserDataContext
  const {
    courses,
    enrollments,
    enrolledIds,
    currentPage,
    hasMoreCourses,
    totalCourses,
    isLoadingCourses,
    isLoadingEnrollments,
    isLoadingMore,
    loadInitialCourses,
    loadCourses,
    loadEnrollments,
    updateEnrollment,
    isAuthenticated,
    isLoading,
  } = useUserData()

  // Local state for UI interactions
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState({})
  const [modalCourse, setModalCourse] = useState(null)
  const [message, setMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All Categories')
  const [levelFilter, setLevelFilter] = useState('All Levels')
  const [confirm, setConfirm] = useState(null)
  const [loadingActions, setLoadingActions] = useState({})
  const coursesPerPage = 3

  // Load initial courses using context - show stored courses first, then load more if needed
  useEffect(() => {
    if (isAuthenticated) {
      loadInitialCourses(debouncedSearchTerm, categoryFilter, levelFilter)
    }
  }, [debouncedSearchTerm, categoryFilter, levelFilter, isAuthenticated, loadInitialCourses])

  // Load enrollments using context
  useEffect(() => {
    if (isAuthenticated) {
      loadEnrollments()
    }
  }, [isAuthenticated, loadEnrollments])

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      // Filter on every 5 characters or if user presses Enter
      if (searchTerm.length >= 5 || searchTerm.length === 0) {
        setDebouncedSearchTerm(searchTerm)
      }
    }, 300) // 300ms debounce delay

    return () => clearTimeout(timer)
  }, [searchTerm])

  const doSignOut = async () => {
    await signOut({ callbackUrl: '/login' })
  }

  // Load more courses function using context
  const loadMoreCourses = () => {
    if (isLoadingMore || !hasMoreCourses || courses.length === 0) return
    const nextPage = currentPage + 1
    loadCourses(debouncedSearchTerm, categoryFilter, levelFilter, nextPage, true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-white">
      <StudentNavbar />

      {/* Content */}
      <main className="mx-auto max-w-6xl px-4 pt-12 pb-10 space-y-8">
        {/* Header */}
        <header>
          <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">Student Dashboard</h1>
          <p className="mt-2 text-slate-600">Continue your learning journey and discover new courses</p>
        </header>

        {/* Stats at the very top */}
        <section>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="Enrolled Courses"
              value={isLoading || isLoadingEnrollments ? '...' : enrollments.length}
              accent="border-l-4 border-blue-500"
              isLoading={isLoading || isLoadingEnrollments}
            />
            <StatCard
              title="Completed"
              value={isLoading || isLoadingEnrollments ? '...' : enrollments.filter((e) => {
                const total = e.courseId?.lessons?.length || 0
                const done = (e.progress || []).filter((p) => p.completed).length
                return total > 0 && done >= total
              }).length}
              accent="border-l-4 border-emerald-500"
              isLoading={isLoading || isLoadingEnrollments}
            />
            <StatCard
              title="Avg. Progress"
              value={isLoading || isLoadingEnrollments ? '...' : (() => {
                if (!enrollments.length) return '0%'
                let totalCompletedLessons = 0
                let totalLessons = 0
                for (const e of enrollments) {
                  const courseLessons = e.courseId?.lessons?.length || 0
                  const completedLessons = (e.progress || []).filter((p) => p.completed).length
                  totalCompletedLessons += completedLessons
                  totalLessons += courseLessons
                }
                const avgPct = totalLessons ? (totalCompletedLessons / totalLessons) * 100 : 0
                return Math.round(avgPct) + '%'
              })()}
              accent="border-l-4 border-fuchsia-500"
              isLoading={isLoading || isLoadingEnrollments}
            />
          </div>
        </section>

        {/* Discover + functional filters below stats */}
        <section>
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900">Discover Courses</h1>
              <p className="text-gray-600">Continue your learning journey and discover new courses</p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5"><path fillRule="evenodd" d="M10.5 3.75a6.75 6.75 0 1 0 4.2 12.03l4.26 4.26a.75.75 0 1 0 1.06-1.06l-4.26-4.26A6.75 6.75 0 0 0 10.5 3.75Zm-5.25 6.75a5.25 5.25 0 1 1 10.5 0 5.25 5.25 0 0 1-10.5 0Z" clipRule="evenodd" /></svg>
                </span>
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setDebouncedSearchTerm(searchTerm)
                    }
                  }}
                  className="h-10 w-full rounded-full border border-gray-200 bg-white/80 pl-10 pr-4 text-sm text-gray-700 placeholder-gray-400 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  placeholder="Search courses... (min 5 chars or press Enter)"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-10 w-full sm:w-auto rounded-xl border border-gray-200 bg-white/80 px-4 text-sm text-gray-700 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option>All Categories</option>
                {Array.from(new Set(courses.map((x) => x.category).filter(Boolean))).map((cat) => (
                  <option key={cat}>{cat}</option>
                ))}
              </select>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="h-10 w-full sm:w-auto rounded-xl border border-gray-200 bg-white/80 px-4 text-sm text-gray-700 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option>All Levels</option>
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
          </div>
        </section>

        {/* Filtered course grid */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading || isLoadingCourses ? (
            // Loading skeleton for courses
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.15)] ring-1 ring-black/5 animate-pulse">
                <div className="h-56 w-full bg-slate-200"></div>
                <div className="p-6 space-y-4">
                  <div className="h-6 bg-slate-200 rounded"></div>
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                  <div className="flex justify-between items-center">
                    <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                    <div className="h-8 bg-slate-200 rounded w-16"></div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            courses.map((c) => {
            const diff = String(c.difficulty || '').toLowerCase()
            const badge = diff === 'beginner'
              ? { bg: 'bg-white/90', ring: 'ring-emerald-200', text: 'text-emerald-700' }
              : diff === 'intermediate'
              ? { bg: 'bg-white/90', ring: 'ring-amber-200', text: 'text-amber-700' }
              : { bg: 'bg-white/90', ring: 'ring-rose-200', text: 'text-rose-700' }

            const enrollment = enrollments.find((e) => String(e.courseId?._id || e.courseId) === String(c._id))
            const totalLessons = c.lessonsCount ?? c.lessons?.length ?? 0
            const completedLessons = (enrollment?.progress || []).filter((p) => p.completed).length
            const progressPct = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0

            return (
              <article key={c._id} className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.15)] ring-1 ring-black/5">
                {/* Image */}
                <div className="relative h-56 w-full">
                  <img src={c.imageUrl || '/img2.jpg'} alt="Course banner" className="h-full w-full object-cover" />
                  {/* Badge */}
                  <div className="absolute left-3 top-3">
                    <span className={`rounded-full ${badge.bg} px-3 py-1 text-xs font-semibold ${badge.text} shadow-sm ring-1 ${badge.ring} capitalize`}>
                      {c.difficulty || 'beginner'}
                  </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  <h2 className="text-xl font-semibold text-slate-900 line-clamp-2">{c.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">by {c.instructor || 'Course Instructor'}</p>

                  {/* Progress */}
                  <div className="mt-5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-700 font-medium">Progress</span>
                      <span className="text-slate-700 font-semibold">{progressPct}%</span>
                    </div>
                    <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-slate-800" style={{ width: `${progressPct}%` }} />
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-xs text-slate-600 whitespace-nowrap">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                        <path d="M12 5v14" />
                        <path d="M12 5c-1.2-1-2.8-1.5-4.5-1.5C5 3.5 3 5 3 7.5V19c.9-1.2 2.5-2 4.5-2H12" />
                        <path d="M12 5c1.2-1 2.8-1.5 4.5-1.5C19 3.5 21 5 21 7.5V19c-.9-1.2-2.5-2-4.5-2H12" />
                      </svg>
                      <span>{(c.lessonsCount ?? c.lessons?.length) || 0} Lessons</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* View Lessons */}
                    <button
                        className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:from-indigo-500 hover:to-fuchsia-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={loadingActions[`view-${c._id}`]}
                      onClick={async () => {
                          setLoadingActions(prev => ({ ...prev, [`view-${c._id}`]: true }))
                          try {
                        const res = await fetch(`/api/courses?id=${c._id}`)
                        const data = await res.json().catch(() => ({}))
                        const lessons = data.lessons || []
                        setCourses((prev) => prev.map((x) => (x._id === c._id ? { ...x, lessons } : x)))
                        setModalCourse({ ...c, lessons })
                          } finally {
                            setLoadingActions(prev => ({ ...prev, [`view-${c._id}`]: false }))
                          }
                        }}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
                          <path d="M8 5v14l11-7L8 5z" />
                        </svg>
                        <span>View</span>
                      </button>

                      {/* Enroll/Unenroll toggle */}
                      {enrolledIds.has(String(c._id)) ? (
                        <button 
                          onClick={() => setConfirm({ id: c._id, title: c.title })} 
                          className="rounded-md bg-gradient-to-r from-slate-300 to-slate-400 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow hover:from-slate-200 hover:to-slate-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-400 whitespace-nowrap cursor-pointer"
                      >
                        Unenroll
                      </button>
                    ) : (
                      <button
                        onClick={async () => {
                            setLoadingActions(prev => ({ ...prev, [`enroll-${c._id}`]: true }))
                            try {
                              const res = await fetch('/api/enrollments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ courseId: c._id }) })
                          if (res.ok) {
                            updateEnrollment(c._id, 'enroll')
                            setMessage('Enrolled successfully!')
                              }
                            } finally {
                              setLoadingActions(prev => ({ ...prev, [`enroll-${c._id}`]: false }))
                          }
                        }}
                          className="rounded-md bg-gradient-to-r from-emerald-500 to-lime-500 px-3 py-1.5 text-xs font-semibold text-white shadow hover:from-emerald-400 hover:to-lime-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={loadingActions[`enroll-${c._id}`]}
                      >
                          {loadingActions[`enroll-${c._id}`] ? 'Enrolling...' : 'Enroll'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
            )
          })
          )}
        </section>

        {/* Load More Button */}
        {!isLoading && !isLoadingCourses && hasMoreCourses && courses.length > 0 && (
          <section className="flex justify-center mt-8">
            <button
              onClick={loadMoreCourses}
              disabled={isLoadingMore}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white rounded-lg hover:from-indigo-500 hover:to-fuchsia-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {isLoadingMore ? (
                <>
                  <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                    <path d="M12 5v14" />
                    <path d="M5 12h14" />
                  </svg>
                  <span>Load More Courses</span>
                </>
              )}
            </button>
          </section>
        )}

        {/* No more courses message */}
        {!isLoading && !isLoadingCourses && !hasMoreCourses && courses.length > 0 && (
          <section className="flex justify-center mt-8">
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-sm">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                  <path d="M9 12l2 2 4-4" />
                  <path d="M21 12c-1 0-3-1-3-3s2-3 3-3 3 1 3 3-2 3-3 3" />
                  <path d="M3 12c1 0 3-1 3-3s-2-3-3-3-3 1-3 3 2 3 3 3" />
                </svg>
                <span>All courses loaded</span>
              </div>
            </div>
          </section>
        )}
        {modalCourse && (
          <div className="fixed inset-0 z-50" onClick={() => setModalCourse(null)}>
            <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" />
            <div className="absolute inset-0 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
              <div className="w-full max-w-xl max-h-[80vh] overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.25)] ring-1 ring-black/5 flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b bg-slate-50/60 px-4 sm:px-5 py-4 shrink-0">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 line-clamp-1">{modalCourse.title} Lessons</h3>
                    <p className="text-xs text-slate-600 mt-1">{modalCourse.description || 'Preview of curriculum'}</p>
                  </div>
                  <button onClick={() => setModalCourse(null)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-r from-slate-300 to-slate-400 text-slate-800 shadow-sm hover:from-slate-200 hover:to-slate-300 shrink-0 cursor-pointer">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                      <path d="M18.3 5.71 12 12l6.3 6.29-1.41 1.42L10.59 13.41 4.29 19.71 2.88 18.3 9.17 12 2.88 5.71 4.29 4.29 10.59 10.59 16.89 4.29z" />
                    </svg>
                  </button>
                </div>

                {/* Body - Scrollable */}
                <div className="px-4 sm:px-5 py-4 overflow-y-auto flex-1">
                  <ul className="divide-y divide-slate-200">
                  {((modalCourse.lessons || []).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))).map((l, i) => (
                      <li key={l._id || i} className="py-3 text-sm flex items-center gap-3">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 text-xs font-semibold ring-1 ring-slate-200">
                          {i + 1}
                        </span>
                        <span className="text-slate-800 min-w-0 flex-1">{l.title ?? 'Untitled lesson'}</span>
                    </li>
                  ))}
                  {(modalCourse.lessons || []).length === 0 && (
                      <li className="py-6 text-sm text-slate-500 text-center">No lessons yet.</li>
                  )}
                </ul>
                </div>
              </div>
            </div>
          </div>
        )}
        {message && (
          <div className="fixed inset-0 z-50" onClick={() => setMessage('')}>
            <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" />
            <div className="absolute inset-0 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
              <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.25)] ring-1 ring-black/5">
                <div className="px-5 py-6 text-center">
                  <p className="text-slate-800">{message}</p>
                  <button onClick={() => setMessage('')} className="mt-4 rounded-lg bg-gradient-to-r from-emerald-500 to-lime-500 px-3 py-1.5 text-xs font-semibold text-white shadow hover:from-emerald-400 hover:to-lime-400 cursor-pointer">OK</button>
                </div>
              </div>
            </div>
          </div>
        )}
        {confirm && (
          <div className="fixed inset-0 z-50" onClick={() => setConfirm(null)}>
            <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" />
            <div className="absolute inset-0 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
              <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.25)] ring-1 ring-black/5">
                <div className="px-5 py-6 text-center">
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Unenroll?</h3>
                  <p className="text-sm text-slate-600 mb-4">You are about to unenroll from <span className="font-medium">{confirm.title}</span>.</p>
                  <div className="flex items-center justify-center gap-2">
                    <button 
                      onClick={() => setConfirm(null)} 
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={async () => {
                        setLoadingActions(prev => ({ ...prev, [`unenroll-${confirm.id}`]: true }))
                        try {
                          const res = await fetch(`/api/enrollments?courseId=${confirm.id}`, { method: 'DELETE' })
                          if (res.ok) {
                            updateEnrollment(confirm.id, 'unenroll')
                            setMessage('Unenrolled successfully')
                            setConfirm(null)
                          }
                        } finally {
                          setLoadingActions(prev => ({ ...prev, [`unenroll-${confirm.id}`]: false }))
                        }
                      }}
                      className="rounded-lg bg-gradient-to-r from-rose-500 to-red-500 px-3 py-1.5 text-xs font-semibold text-white shadow hover:from-rose-400 hover:to-red-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={loadingActions[`unenroll-${confirm.id}`]}
                    >
                      {loadingActions[`unenroll-${confirm.id}`] ? 'Unenrolling...' : 'Unenroll'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function StatCard({ title, value, accent, isLoading = false }) {
  const getVariant = () => {
    const a = String(accent || '')
    if (/blue/.test(a)) return { iconBg: 'bg-blue-100', iconText: 'text-blue-600', svg: 'book' }
    if (/(emerald|green)/.test(a)) return { iconBg: 'bg-emerald-100', iconText: 'text-emerald-600', svg: 'medal' }
    if (/(fuchsia|purple)/.test(a)) return { iconBg: 'bg-fuchsia-100', iconText: 'text-fuchsia-600', svg: 'target' }
    return { iconBg: 'bg-gray-100', iconText: 'text-gray-700', svg: 'info' }
  }
  const v = getVariant()

  return (
    <div className={`group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md ${accent || ''}`}>
      <div className="flex items-start justify-between gap-6">
      <div>
          <div className="text-sm font-semibold text-slate-600">{title}</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900">
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 rounded-full border-2 border-slate-300 border-t-slate-600 animate-spin"></div>
                <span className="text-slate-500 text-sm">Loading...</span>
              </div>
            ) : (
              value
            )}
          </div>
        </div>
        <div className={`rounded-xl ${v.iconBg} p-3 ${v.iconText}`}>
          {v.svg === 'book' && (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M12 5v14" />
              <path d="M12 5c-1.2-1-2.8-1.5-4.5-1.5C5 3.5 3 5 3 7.5V19c.9-1.2 2.5-2 4.5-2H12" />
              <path d="M12 5c1.2-1 2.8-1.5 4.5-1.5C19 3.5 21 5 21 7.5V19c-.9-1.2-2.5-2-4.5-2H12" />
            </svg>
          )}
          {v.svg === 'medal' && (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <circle cx="12" cy="9" r="3.5" />
              <path d="M8 2h8l-2.5 4h-3L8 2z" />
              <path d="M10 14v6l2-1 2 1v-6" />
            </svg>
          )}
          {v.svg === 'target' && (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="5" />
              <circle cx="12" cy="12" r="2" />
            </svg>
          )}
          {v.svg === 'info' && (
            <span className="inline-flex h-6 w-6 items-center justify-center">ℹ️</span>
          )}
        </div>
      </div>
    </div>
  )
}
