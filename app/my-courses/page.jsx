'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import StudentNavbar from '@/components/StudentNavbar'
import { useUserData } from '@/lib/context/UserDataContext'

export default function MyCoursesPage() {
  // Use UserDataContext
  const {
    myCoursesData,
    isLoadingMyCourses,
    loadMyCourses,
    updateEnrollment,
    isAuthenticated,
    isLoading,
  } = useUserData()

  // Local state for UI interactions
  const [confirm, setConfirm] = useState(null)
  const [message, setMessage] = useState('')
  const [loadingActions, setLoadingActions] = useState({})

  // Load my courses using context
  useEffect(() => {
    if (isAuthenticated) {
      loadMyCourses()
    }
  }, [isAuthenticated, loadMyCourses])

  return (
    <>
      <StudentNavbar />
      <div className="max-w-6xl mx-auto p-6 pt-12 space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">My Courses</h1>
        <p className="text-slate-600">Continue where you left off.</p>
      </header>

      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {(isLoading || isLoadingMyCourses) && (
          <div className="sm:col-span-2 lg:col-span-3">
            <div className="bg-white border rounded-2xl shadow-md p-8 flex items-center justify-center gap-3 text-gray-700">
              <div className="h-6 w-6 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
              <span className="text-base font-medium">Loading Courses...</span>
            </div>
          </div>
        )}
        {!isLoading && !isLoadingMyCourses && myCoursesData.map((e) => {
          const course = e.courseId
          const progress = e.progress || []
          const total = course?.lessonsCount ?? course?.lessons?.length ?? 0
          const done = progress.filter((p) => p.completed).length
          const pct = total ? Math.round((done / total) * 100) : 0
          
          const diff = String(course?.difficulty || '').toLowerCase()
          const badge = diff === 'beginner'
            ? { bg: 'bg-white/90', ring: 'ring-emerald-200', text: 'text-emerald-700' }
            : diff === 'intermediate'
            ? { bg: 'bg-white/90', ring: 'ring-amber-200', text: 'text-amber-700' }
            : { bg: 'bg-white/90', ring: 'ring-rose-200', text: 'text-rose-700' }

          return (
            <article key={e._id} className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.15)] ring-1 ring-black/5">
              {/* Image */}
              <div className="relative h-56 w-full">
                <img src={course?.imageUrl || '/img2.jpg'} alt="Course banner" className="h-full w-full object-cover" />
                {/* Badge */}
                <div className="absolute left-3 top-3">
                  <span className={`rounded-full ${badge.bg} px-3 py-1 text-xs font-semibold ${badge.text} shadow-sm ring-1 ${badge.ring} capitalize`}>
                    {course?.difficulty || 'beginner'}
                  </span>
                </div>
                {done >= total && total > 0 && (
                  <span className="absolute right-3 top-3 text-xs px-2 py-1 rounded-full bg-emerald-600 text-white">Completed</span>
                )}
              </div>

              {/* Content */}
              <div className="p-6">
                <h2 className="text-xl font-semibold text-slate-900 line-clamp-2">{course?.title}</h2>
                <p className="mt-1 text-sm text-slate-600">by {course?.instructor || 'Course Instructor'}</p>

                {/* Progress */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 font-medium">Progress</span>
                    <span className="text-slate-700 font-semibold">{pct}%</span>
                  </div>
                  <div className="mt-2 h-2.5 w-full rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-slate-800" style={{ width: `${pct}%` }} />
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
                    <span>{course?.lessonsCount ?? course?.lessons?.length ?? 0} Lessons</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Continue Learning */}
                    <Link href={`/courses/${course?._id}`} className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:from-indigo-500 hover:to-fuchsia-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 whitespace-nowrap cursor-pointer">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
                        <path d="M8 5v14l11-7L8 5z" />
                      </svg>
                      <span>{pct > 0 ? 'Continue' : 'Start'}</span>
                    </Link>

                    {/* Unenroll */}
                    <button onClick={() => setConfirm({ id: e._id, courseId: course?._id, title: course?.title })} className="rounded-md bg-gradient-to-r from-slate-300 to-slate-400 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow hover:from-slate-200 hover:to-slate-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-400 whitespace-nowrap cursor-pointer">
                      Unenroll
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )
        })}
        {!isLoading && !isLoadingMyCourses && myCoursesData.length === 0 && (
          <div className="sm:col-span-2 lg:col-span-3">
            <div className="text-center py-12">
              <div className="text-slate-500 text-lg mb-2">No enrollments yet</div>
              <p className="text-slate-400 text-sm">Start your learning journey by enrolling in courses</p>
            </div>
          </div>
        )}
      </section>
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
                        const res = await fetch(`/api/enrollments?courseId=${confirm.courseId}`, { method: 'DELETE' })
                        if (res.ok) {
                          updateEnrollment(confirm.courseId, 'unenroll')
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
      </div>
    </>
  )
}


