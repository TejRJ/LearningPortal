"use client"

import { useEffect, useMemo, useState } from 'react'
import { signOut } from 'next-auth/react'
import AdminNavbar from '@/components/AdminNavbar'
import Link from 'next/link'
import { ResponsiveContainer, BarChart as BarChartBase, Bar, XAxis, YAxis, Tooltip, PieChart as PieChartBase, Pie, Cell } from 'recharts'
import { useUserData } from '@/lib/context/UserDataContext'

export default function Admin() {
  // Use UserDataContext for courses and enrollments
  const {
    courses,
    enrollments,
    isLoadingCourses,
    isLoadingEnrollments,
    isLoadingMore,
    hasMoreCourses,
    loadInitialCourses,
    loadCourses,
    loadEnrollments,
    isAuthenticated,
    // Admin-specific data
    adminCourses,
    adminEnrollments,
    adminPerCourseData,
    isLoadingAdminCourses,
    isLoadingAdminEnrollments,
    isLoadingAdminPerCourse,
    loadAdminCourses,
    loadAdminEnrollments,
    loadAdminPerCourseData,
  } = useUserData()

  // Local state for admin-specific functionality
  const [open, setOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  const [selectedCourseIds, setSelectedCourseIds] = useState([])
  const [applyCompare, setApplyCompare] = useState(false)
  const [comparedCourseIds, setComparedCourseIds] = useState([])

  // Load initial courses using context - show stored courses first, then load more if needed
  useEffect(() => {
    if (isAuthenticated) {
      loadInitialCourses('', 'All Categories', 'All Levels')
    }
  }, [isAuthenticated, loadInitialCourses])

  // Load enrollments using context
  useEffect(() => {
    if (isAuthenticated) {
      loadEnrollments()
    }
  }, [isAuthenticated, loadEnrollments])

  // Load admin data using context
  useEffect(() => {
    if (isAuthenticated) {
      loadAdminCourses()
      loadAdminEnrollments()
      loadAdminPerCourseData()
    }
  }, [isAuthenticated, loadAdminCourses, loadAdminEnrollments, loadAdminPerCourseData])

  const totalStudents = useMemo(() => {
    const setIds = new Set()
    for (const e of adminEnrollments) if (e.userId?._id || e.userId) setIds.add(String(e.userId._id || e.userId))
    return setIds.size
  }, [adminEnrollments])

  const thisMonthEnrollments = useMemo(() => {
    const now = new Date()
    const y = now.getFullYear()
    const m = now.getMonth()
    return adminEnrollments.filter((e) => {
      const d = new Date(e.createdAt)
      return d.getFullYear() === y && d.getMonth() === m
    }).length
  }, [adminEnrollments])

  const filteredPerCourse = useMemo(() => {
    if (applyCompare && Array.isArray(comparedCourseIds) && comparedCourseIds.length > 0) {
      // Build a map of courseId -> count from existing aggregation
      const countById = new Map()
      for (const pc of adminPerCourseData || []) {
        const cid = String(pc.courseId?._id || pc.courseId)
        countById.set(cid, pc.count || 0)
      }
      // For each selected course id, include an entry even if count is 0
      return comparedCourseIds.map((cid) => {
        const course = (adminCourses || []).find((c) => String(c._id) === String(cid))
        return {
          courseId: cid,
          title: course?.title || 'Course',
          count: countById.get(String(cid)) || 0
        }
      })
    }
    // When not comparing, do not show chart data
    return []
  }, [applyCompare, comparedCourseIds, adminPerCourseData, adminCourses])

  const doSignOut = async () => {
    await signOut({ callbackUrl: '/login' })
  }

  const loadMoreCourses = async () => {
    if (isLoadingMore || !hasMoreCourses || courses.length === 0) return
    await loadCourses('', 'All Categories', 'All Levels', Math.ceil(courses.length / 3) + 1, true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-white">
      <style jsx>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: #cbd5e1 #f1f5f9;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
      <AdminNavbar />

      {/* Teacher Dashboard */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-8 sm:pb-10 space-y-6 sm:space-y-8">
        {/* Header + Create Button */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900">Teacher Dashboard</h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">Manage your courses and track student progress</p>
            </div>
            <Link href="/admin/courses#create-course" className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-500 to-blue-600 text-white px-4 py-2 text-sm sm:text-base shadow hover:from-indigo-600 hover:to-blue-700 transition-colors w-full sm:w-auto justify-center">
              + Create New Course
            </Link>
          </div>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          <StatCard
            title="Total Courses"
            value={isLoadingAdminCourses ? '...' : adminCourses.length}
            accent="border-l-4 border-blue-500"
            isLoading={isLoadingAdminCourses}
          />
          <StatCard
            title="Total Students"
            value={isLoadingAdminEnrollments ? '...' : totalStudents}
            accent="border-l-4 border-emerald-500"
            isLoading={isLoadingAdminEnrollments}
          />
          <StatCard
            title="This Month"
            value={isLoadingAdminEnrollments ? '...' : `+${thisMonthEnrollments}`}
            sublabel="New enrollments"
            accent="border-l-4 border-orange-500"
            isLoading={isLoadingAdminEnrollments}
          />
        </section>

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.15)] ring-1 ring-black/5 p-4 sm:p-6 lg:col-span-2">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
              <h3 className="text-lg sm:text-xl font-semibold text-slate-900">Enrollments per Course</h3>
              <div className="relative">
                <button
                  onClick={() => setCompareOpen((v) => !v)}
                  className="text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm transition-colors cursor-pointer w-full sm:w-auto"
                >
                  {applyCompare && comparedCourseIds.length > 0 ? `Comparing (${comparedCourseIds.length})` : 'Filter Courses'}
                </button>
                  {compareOpen && (
                    <div className="absolute right-0 sm:right-0 left-0 sm:left-auto mt-2 w-full sm:w-72 bg-white border border-slate-200 rounded-xl shadow-lg z-10 flex flex-col max-h-55 sm:max-h-70">
                      <div className="overflow-y-auto p-4 custom-scrollbar" style={{ maxHeight: '180px' }}>
                        <div className="space-y-3">
                          {adminCourses.length === 0 ? (
                            <p className="text-sm text-slate-500 text-center py-4">No courses available</p>
                          ) : (
                            adminCourses.map((c) => {
                              const id = String(c._id)
                              const checked = selectedCourseIds.includes(id)
                              return (
                                <label key={id} className="flex items-center gap-3 text-sm cursor-pointer hover:bg-slate-50 p-2 rounded-lg transition-colors min-w-0">
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 flex-shrink-0"
                                    checked={checked}
                                    onChange={(e) => {
                                      const next = new Set(selectedCourseIds)
                                      if (e.target.checked) next.add(id)
                                      else next.delete(id)
                                      setSelectedCourseIds(Array.from(next))
                                    }}
                                  />
                                  <span className="text-slate-700 flex-1 truncate" title={c.title}>{c.title}</span>
                                </label>
                              )
                            })
                          )}
                        </div>
                      </div>
                      <div className="flex-shrink-0 flex flex-row items-center justify-between gap-2 sm:gap-3 p-4 pt-3 border-t border-slate-100 bg-white rounded-b-xl">
                        <button
                          onClick={() => { setComparedCourseIds(selectedCourseIds.slice()); setApplyCompare(true); setCompareOpen(false) }}
                          className="text-sm px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
                          disabled={selectedCourseIds.length === 0}
                        >
                          Compare
                        </button>
                        <button
                          onClick={() => { setSelectedCourseIds([]); setComparedCourseIds([]); setApplyCompare(false); setCompareOpen(false) }}
                          className="text-sm px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer w-full sm:w-auto"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}
              </div>
            </div>
            {isLoadingAdminPerCourse ? (
              <div className="h-48 sm:h-64 w-full animate-pulse rounded-xl bg-slate-100" />
            ) : applyCompare && comparedCourseIds.length > 0 ? (
              <BarChart data={filteredPerCourse} />
            ) : (
              <div className="h-48 sm:h-64 flex items-center justify-center text-sm text-slate-500 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                <div className="text-center px-4">
                  <svg className="w-10 h-10 sm:w-12 sm:h-12 text-slate-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <p className="font-medium text-slate-600 text-sm sm:text-base">No data to display</p>
                  <p className="text-xs text-slate-500 mt-1">Select courses via "Filter Courses" and click Compare to view the chart.</p>
                </div>
              </div>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.15)] ring-1 ring-black/5 p-4 sm:p-6">
            <h3 className="text-lg sm:text-xl font-semibold text-slate-900 mb-4 sm:mb-6">User Breakdown</h3>
            {isLoadingAdminEnrollments ? (
              <div className="h-48 sm:h-64 w-full animate-pulse rounded-xl bg-slate-100" />
            ) : (
            <UserPie enrollments={adminEnrollments} />
            )}
          </div>
        </section>

        {/* My Courses */}
        <section className="mt-6 sm:mt-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-2">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-semibold">My Courses</h2>
            <span className="text-xs sm:text-sm rounded-full px-3 py-1 bg-gray-100 text-gray-700 w-fit">{courses.length} {courses.length === 1 ? 'course' : 'courses'}</span>
          </div>
          {isLoadingCourses ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.15)] ring-1 ring-black/5 animate-pulse">
                  <div className="h-48 sm:h-56 w-full bg-slate-200"></div>
                  <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                    <div className="h-5 sm:h-6 bg-slate-200 rounded"></div>
                    <div className="h-3 sm:h-4 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-3 sm:h-4 bg-slate-200 rounded w-1/2"></div>
                    <div className="flex justify-between items-center">
                      <div className="h-3 sm:h-4 bg-slate-200 rounded w-1/3"></div>
                      <div className="h-6 sm:h-8 bg-slate-200 rounded w-12 sm:w-16"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-8 sm:py-12">
              <p className="text-gray-500 text-sm sm:text-base">No courses yet. Start by creating one.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {courses.map((c) => {
                const studentsForCourse = adminEnrollments.filter((e) => String(e.courseId?._id || e.courseId) === String(c._id)).length
                const lessonsCount = typeof c.lessonsCount === 'number' ? c.lessonsCount : (Array.isArray(c.lessons) ? c.lessons.length : 0)
                
                const diff = String(c.difficulty || '').toLowerCase()
                const badge = diff === 'beginner'
                  ? { bg: 'bg-white/90', ring: 'ring-emerald-200', text: 'text-emerald-700' }
                  : diff === 'intermediate'
                  ? { bg: 'bg-white/90', ring: 'ring-amber-200', text: 'text-amber-700' }
                  : { bg: 'bg-white/90', ring: 'ring-rose-200', text: 'text-rose-700' }

                return (
                  <article key={c._id} className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.15)] ring-1 ring-black/5">
                    {/* Image */}
                    <div className="relative h-48 sm:h-56 w-full">
                      <img src={c.imageUrl || '/img2.jpg'} alt="Course banner" className="h-full w-full object-cover" />
                      {/* Badge */}
                      <div className="absolute left-3 top-3">
                        <span className={`rounded-full ${badge.bg} px-2 sm:px-3 py-1 text-xs font-semibold ${badge.text} shadow-sm ring-1 ${badge.ring} capitalize`}>
                          {c.difficulty || 'beginner'}
                      </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-4 sm:p-6">
                      <h3 className="text-lg sm:text-xl font-semibold text-slate-900 line-clamp-2">{c.title}</h3>
                      <p className="mt-1 text-xs sm:text-sm text-slate-600">by {c.instructor || 'Course Instructor'}</p>

                      {/* Stats */}
                      <div className="mt-4 sm:mt-5">
                        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-700">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-600">
                            <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            <path d="M8 21v-2a2 2 0 012-2h4a2 2 0 012 2v2" />
                          </svg>
                          <span className="font-semibold">{studentsForCourse}</span>
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="mt-3 sm:mt-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-xs text-slate-600 whitespace-nowrap">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 sm:h-3.5 sm:w-3.5">
                            <path d="M12 5v14" />
                            <path d="M12 5c-1.2-1-2.8-1.5-4.5-1.5C5 3.5 3 5 3 7.5V19c.9-1.2 2.5-2 4.5-2H12" />
                            <path d="M12 5c1.2-1 2.8-1.5 4.5-1.5C19 3.5 21 5 21 7.5V19c-.9-1.2-2.5-2-4.5-2H12" />
                          </svg>
                          <span>{lessonsCount} {lessonsCount === 1 ? 'lesson' : 'lessons'}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link 
                            href={`/admin/courses/${c._id}`} 
                            className="inline-flex items-center gap-1 sm:gap-1.5 rounded-md bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold text-white shadow hover:from-indigo-500 hover:to-fuchsia-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 whitespace-nowrap cursor-pointer"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3 sm:h-3.5 sm:w-3.5">
                              <path d="M8 5v14l11-7L8 5z" />
                            </svg>
                            <span>View</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
          
          {/* Load More Button */}
          {!isLoadingCourses && hasMoreCourses && courses.length > 0 && (
            <div className="mt-6 sm:mt-8 flex justify-center">
              <button
                onClick={loadMoreCourses}
                disabled={isLoadingMore}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg font-medium shadow hover:from-indigo-500 hover:to-blue-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoadingMore ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    Loading...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Load More Courses
                  </>
                )}
              </button>
            </div>
          )}
          
          {/* All courses loaded message */}
          {!isLoadingCourses && !hasMoreCourses && courses.length > 0 && (
            <div className="mt-6 sm:mt-8 text-center">
              <p className="text-sm text-gray-500">All courses loaded</p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

function StatCard({ title, value, sublabel, accent }) {
  const getVariant = () => {
    const a = String(accent || '')
    if (/blue/.test(a)) return { iconBg: 'bg-blue-100', iconText: 'text-blue-600', svg: 'book' }
    if (/(emerald|green)/.test(a)) return { iconBg: 'bg-emerald-100', iconText: 'text-emerald-600', svg: 'people' }
    if (/(orange|amber)/.test(a)) return { iconBg: 'bg-orange-100', iconText: 'text-orange-600', svg: 'arrow' }
    return { iconBg: 'bg-gray-100', iconText: 'text-gray-700', svg: 'info' }
  }
  const v = getVariant()

  return (
    <div className={`group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md ${accent || ''}`}>
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="text-sm font-semibold text-slate-600">{title}</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900">{value}</div>
          {sublabel && <div className="text-xs text-slate-500 mt-1">{sublabel}</div>}
        </div>
        <div className={`rounded-xl ${v.iconBg} p-3 ${v.iconText}`}>
          {v.svg === 'book' && (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M12 5v14" />
              <path d="M12 5c-1.2-1-2.8-1.5-4.5-1.5C5 3.5 3 5 3 7.5V19c.9-1.2 2.5-2 4.5-2H12" />
              <path d="M12 5c1.2-1 2.8-1.5 4.5-1.5C19 3.5 21 5 21 7.5V19c-.9-1.2-2.5-2-4.5-2H12" />
            </svg>
          )}
          {v.svg === 'people' && (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
              <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              <path d="M8 21v-2a2 2 0 012-2h4a2 2 0 012 2v2" />
            </svg>
          )}
          {v.svg === 'arrow' && (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M7 17L17 7" />
              <path d="M7 7h10v10" />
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

// charts are imported directly since this is a client component

function BarChart({ data }) {
  if (!data?.length) return <div className="text-sm text-slate-500">No data</div>
  const chartData = data.map((d) => ({ 
    name: d.title?.slice(0, 12) || 'Course', 
    fullName: d.title || 'Course',
    count: d.count 
  }))
  const tooltipStyle = { 
    backgroundColor: 'white', 
    border: '1px solid #e2e8f0', 
    borderRadius: 12, 
    padding: '12px 16px', 
    boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)',
    fontSize: '14px',
    fontWeight: '500'
  }
  
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div style={tooltipStyle}>
          <p style={{ color: '#1e293b', fontWeight: '600', marginBottom: '4px' }}>
            {data.fullName}
          </p>
          <p style={{ color: '#475569' }}>
            Enrollments: <span style={{ fontWeight: '600' }}>{data.count}</span>
          </p>
        </div>
      )
    }
    return null
  }
  
  return (
    <div className="h-48 sm:h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChartBase data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
          <defs>
            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.8" />
            </linearGradient>
          </defs>
          <XAxis 
            dataKey="name" 
            tick={{ fontSize: 10, fill: '#475569', fontWeight: '500' }} 
            tickLine={false} 
            axisLine={{ stroke: '#e2e8f0', strokeWidth: 1 }}
            interval={0}
            angle={-45}
            textAnchor="end"
            height={60}
          />
          <YAxis 
            allowDecimals={false} 
            tick={{ fontSize: 10, fill: '#475569', fontWeight: '500' }} 
            tickLine={false} 
            axisLine={{ stroke: '#e2e8f0', strokeWidth: 1 }}
            width={30}
          />
          <Tooltip 
            cursor={{ fill: 'rgba(99,102,241,0.1)' }} 
            content={<CustomTooltip />}
          />
          <Bar dataKey="count" fill="url(#barGradient)" radius={[4,4,0,0]} />
        </BarChartBase>
      </ResponsiveContainer>
    </div>
  )
}

function UserPie({ enrollments }) {
  // Active user definition:
  // A user is Active if their last interaction (enrollment created/updated or any lesson completed)
  // occurred within the last 5 days. Otherwise, they are Inactive.
  const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000
  const now = Date.now()

  const userLastActivity = new Map()
  for (const e of enrollments || []) {
    const userKey = String(e.userId?._id || e.userId || '')
    if (!userKey) continue

    const createdAt = e.createdAt ? new Date(e.createdAt).getTime() : 0
    const updatedAt = e.updatedAt ? new Date(e.updatedAt).getTime() : 0
    let lastProgress = 0
    if (Array.isArray(e.progress)) {
      for (const p of e.progress) {
        if (p?.completed && p?.completedAt) {
          const t = new Date(p.completedAt).getTime()
          if (t > lastProgress) lastProgress = t
        }
      }
    }

    const lastActivityForEnrollment = Math.max(createdAt, updatedAt, lastProgress)
    const prev = userLastActivity.get(userKey) || 0
    if (lastActivityForEnrollment > prev) userLastActivity.set(userKey, lastActivityForEnrollment)
  }

  const totalUsers = userLastActivity.size
  let activeCount = 0
  for (const [, last] of userLastActivity) {
    if (last && now - last <= FIVE_DAYS_MS) activeCount += 1
  }
  const inactiveCount = Math.max(0, totalUsers - activeCount)

  const data = [
    { name: 'Active', value: activeCount, color: '#10b981' },
    { name: 'Inactive', value: inactiveCount, color: '#cbd5e1' }
  ]

  const tooltipStyle = { 
    backgroundColor: 'white', 
    border: '1px solid #e2e8f0', 
    borderRadius: 12, 
    padding: '12px 16px', 
    boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)',
    fontSize: '14px',
    fontWeight: '500'
  }

  return (
    <div className="h-48 sm:h-64 pb-6 sm:pb-4 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChartBase>
          <Pie 
            data={data} 
            dataKey="value" 
            nameKey="name" 
            innerRadius={25} 
            outerRadius={50} 
            paddingAngle={2}
            stroke="white"
            strokeWidth={1}
            cx="50%"
            cy="50%"
          >
            {data.map((entry, index) => (
              <Cell key={`c-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={tooltipStyle} 
            formatter={(value, name) => [value, name]} 
            labelStyle={{ color: '#1e293b', fontWeight: '600' }}
          />
        </PieChartBase>
      </ResponsiveContainer>
      <div className="mt-2 sm:mt-3 flex flex-row items-center justify-center gap-3 sm:gap-4 text-xs sm:text-sm">
        {data.map((d) => (
          <div key={d.name} className="inline-flex items-center gap-1.5 sm:gap-2 text-slate-700">
            <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full shadow-sm flex-shrink-0" style={{ backgroundColor: d.color }} />
            <span className="font-semibold text-slate-800 whitespace-nowrap">{d.name}</span>
            <span className="text-slate-500 font-medium">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}


