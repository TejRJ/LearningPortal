'use client'

import { useEffect, useMemo, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import StudentNavbar from '@/components/StudentNavbar'
import { CheckCircle, ChevronLeft, ChevronRight, PlayCircle } from 'lucide-react'
import { useUserData } from '@/lib/context/UserDataContext'

export default function CourseDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id
  
  // Use UserDataContext
  const {
    loadCourseDetail,
    loadEnrollmentCount,
    loadEnrollmentProgress,
    enrollmentCounts,
    enrollmentProgress,
    isLoadingEnrollmentCount,
    isLoadingEnrollmentProgress,
    isAuthenticated,
    isLoading,
  } = useUserData()
  
  const [course, setCourse] = useState(null)
  const [selectedLessonId, setSelectedLessonId] = useState(null)
  const [enrollment, setEnrollment] = useState(null)
  const [loadingActions, setLoadingActions] = useState({})
  const loadedCoursesRef = useRef(new Set())

  // Load all data when component mounts or when id changes
  useEffect(() => {
    async function loadAllData() {
      if (id && isAuthenticated && !loadedCoursesRef.current.has(id)) {
        loadedCoursesRef.current.add(id)
        
        // Load course detail
        const courseData = await loadCourseDetail(id)
        if (courseData) {
          setCourse(courseData)
          const first = (courseData.lessons || []).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0]
          setSelectedLessonId(first?._id || null)
        }

        // Load enrollment progress (check cache first)
        const cachedProgress = enrollmentProgress.get(id)
        if (cachedProgress) {
          setEnrollment(cachedProgress.data)
        } else {
          const progressData = await loadEnrollmentProgress(id)
          if (progressData) {
            setEnrollment(progressData)
          }
        }

        // Load enrollment count (check cache first)
        const cachedCount = enrollmentCounts.get(id)
        if (!cachedCount) {
          await loadEnrollmentCount(id)
        }
      } else if (id && isAuthenticated && loadedCoursesRef.current.has(id)) {
        // If we've already loaded this course, just set the data from cache
        const courseData = await loadCourseDetail(id)
        if (courseData) {
          setCourse(courseData)
          const first = (courseData.lessons || []).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0]
          setSelectedLessonId(first?._id || null)
        }

        const cachedProgress = enrollmentProgress.get(id)
        if (cachedProgress) {
          setEnrollment(cachedProgress.data)
        }
      }
    }
    loadAllData()
  }, [id, isAuthenticated, loadCourseDetail, loadEnrollmentProgress, loadEnrollmentCount, enrollmentProgress, enrollmentCounts])

  const lessons = (course?.lessons || []).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  const selectedLesson = useMemo(
    () => lessons.find((l) => l._id === selectedLessonId) || lessons[0],
    [lessons, selectedLessonId]
  )
  const completedMap = useMemo(() => {
    const map = {}
    for (const p of enrollment?.progress || []) map[String(p.lessonId)] = !!p.completed
    return map
  }, [enrollment])

  const totalLessons = course?.lessonsCount ?? course?.lessons?.length ?? 0
  const completedLessons = (enrollment?.progress || []).filter(p => p.completed).length
  const progressPct = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0

  return (
    <div className="min-h-screen bg-gray-50">
      <StudentNavbar />
      
      {!course ? (
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="bg-white border rounded-2xl shadow-md p-8 flex items-center justify-center gap-3 text-gray-700">
            <div className="h-6 w-6 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
            <span className="text-base font-medium">Loading Course...</span>
          </div>
        </div>
      ) : (
        <>
          {/* Course Overview Section */}
          <div className="bg-white">
            <div className="max-w-7xl mx-auto px-4 py-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                {/* Left Section - Course Details */}
                <div className="space-y-6">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <Link
                      href="/my-courses"
                      className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                      Back to Dashboard
                    </Link>
                    <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Enrolled
                    </div>
                  </div>

                  {/* Course Title */}
                  <h1 className="text-4xl font-bold text-gray-900">{course.title}</h1>
                  
                  {/* Course Description */}
                  <p className="text-lg text-gray-600">{course.description}</p>

                  {/* Course Statistics */}
                  <div className="flex items-center gap-6 text-gray-600">
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      <span>{totalLessons} lessons</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span>
                        {isLoadingEnrollmentCount ? (
                          <div className="flex items-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></div>
                            <span>Loading...</span>
                          </div>
                        ) : (
                          `${enrollmentCounts.get(id)?.count || 0} students`
                        )}
                      </span>
                    </div>
                    <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm capitalize">
                      {course.difficulty || 'beginner'}
                    </div>
                  </div>

                  {/* Progress Section */}
                  <div className="bg-gray-100 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Your Progress</h3>
                    <div className="flex items-center gap-4 mb-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div className="bg-gray-900 h-2 rounded-full" style={{width: `${progressPct}%`}}></div>
                      </div>
                      <span className="text-sm font-medium text-gray-900">{progressPct}%</span>
                    </div>
                    <p className="text-sm text-gray-600">{completedLessons} of {totalLessons} lessons completed</p>
                  </div>
                </div>

                {/* Right Section - Banner */}
                <div className="relative">
                  <div className="rounded-lg overflow-hidden">
                    <div className="aspect-video relative">
                      <Image
                        src={course.imageUrl || '/img2.jpg'}
                        alt="Course Banner"
                        fill
                        className="object-cover rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Course Content Section */}
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Left Sidebar - Course Content */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-lg shadow-sm flex flex-col max-h-[600px]">
                  <div className="p-6">
                    <h2 className="font-bold text-lg text-gray-900">Course Content</h2>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto" style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#cbd5e1 #f1f5f9'
                  }}>
                    <style jsx>{`
                      div::-webkit-scrollbar {
                        width: 8px;
                      }
                      div::-webkit-scrollbar-track {
                        background: #f1f5f9;
                        border-radius: 4px;
                      }
                      div::-webkit-scrollbar-thumb {
                        background: #cbd5e1;
                        border-radius: 4px;
                        border: 1px solid #f1f5f9;
                      }
                      div::-webkit-scrollbar-thumb:hover {
                        background: #94a3b8;
                      }
                      div::-webkit-scrollbar-thumb:active {
                        background: #64748b;
                      }
                    `}</style>
                    <div className="space-y-0">
                      {lessons.map((lesson, i) => (
                        <div 
                          key={lesson._id}
                          className={`p-4 cursor-pointer transition-colors ${
                            selectedLessonId === lesson._id ? 'bg-blue-50 border-l-4 border-blue-500' : 'hover:bg-gray-50'
                          }`}
                          onClick={() => setSelectedLessonId(lesson._id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                            <div 
                              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                completedMap[lesson._id] ? 'bg-green-500' : 'bg-gray-300'
                              }`}
                            >
                                {completedMap[lesson._id] ? (
                                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                ) : (
                                  <span className="text-xs font-medium text-gray-600">{i + 1}</span>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-gray-900" title={lesson.title}>
                                  {lesson.title.length > 15 
                                    ? lesson.title.substring(0, 30) + '...'
                                    : lesson.title
                                  }
                                </div>
                              </div>
                            </div>
                            {selectedLessonId === lesson._id && (
                              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Main Content Area */}
              <div className="lg:col-span-3">
                <div className="bg-white rounded-lg p-8 shadow-sm h-full">
                  {selectedLesson ? (
                    <>
                      {/* Lesson Header */}
                      <div className="flex items-start justify-between mb-8">
                        <div>
                          <h1 className="text-3xl font-bold text-gray-900 mb-2">{selectedLesson.title}</h1>
                          <p className="text-lg text-gray-600 mb-4">{selectedLesson.description || 'Learn the fundamentals of this lesson'}</p>
                          <div className="flex items-center gap-4 text-gray-500">
                            <span>Lesson {selectedLesson.order ?? lessons.findIndex(l => l._id === selectedLesson._id) + 1}</span>
                          </div>
                        </div>
                        <button
                          onClick={async () => {
                            setLoadingActions(prev => ({ ...prev, [`complete-${selectedLesson._id}`]: true }))
                            try {
                              const res = await fetch('/api/enrollments/progress', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  courseId: id,
                                  lessonId: selectedLesson._id,
                                  completed: !completedMap[selectedLesson._id],
                                }),
                              })
                              if (res.ok) setEnrollment(await res.json())
                            } finally {
                              setLoadingActions(prev => ({ ...prev, [`complete-${selectedLesson._id}`]: false }))
                            }
                          }}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            completedMap[selectedLesson._id]
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                          }`}
                          disabled={loadingActions[`complete-${selectedLesson._id}`]}
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          {loadingActions[`complete-${selectedLesson._id}`] 
                            ? (completedMap[selectedLesson._id] ? 'Unmarking...' : 'Marking...') 
                            : (completedMap[selectedLesson._id] ? 'Completed' : 'Mark as Complete')
                          }
                        </button>
                      </div>

                      {/* Video Content Section */}
                      <div className="bg-gray-900 rounded-lg aspect-video flex items-center justify-center mb-8">
                        {selectedLesson?.videoUrl ? (
                          <video
                            src={selectedLesson.videoUrl}
                            className="h-full w-full object-cover rounded-lg"
                            controls
                          />
                        ) : (
                          <div className="text-center">
                            <div className="w-20 h-20 border-2 border-white rounded-full flex items-center justify-center mb-4 mx-auto">
                              <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z"/>
                              </svg>
                            </div>
                            <div className="text-white text-lg font-medium">No video available for this lesson</div>
                            <div className="text-gray-400 text-sm">Video content is not available</div>
                          </div>
                        )}
                      </div>

                      {/* Lesson Materials Section */}
                      <div className="mb-8">
                        <h3 className="font-bold text-lg text-gray-900 mb-4">Lesson Materials</h3>
                        <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                          {selectedLesson.content || 'Lesson content will be displayed here.'}
                        </p>
                      </div>

                      {/* Navigation Buttons */}
                      <div className="flex items-center justify-between">
                        <button 
                          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          disabled={lessons.findIndex(l => l._id === selectedLesson._id) === 0}
                          onClick={() => {
                            const idx = lessons.findIndex(l => l._id === selectedLesson._id)
                            if (idx > 0) setSelectedLessonId(lessons[idx - 1]._id)
                          }}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                          </svg>
                          Previous Lesson
                        </button>
                        
                        <button 
                          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          disabled={lessons.findIndex(l => l._id === selectedLesson._id) >= lessons.length - 1}
                          onClick={() => {
                            const idx = lessons.findIndex(l => l._id === selectedLesson._id)
                            if (idx < lessons.length - 1) setSelectedLessonId(lessons[idx + 1]._id)
                          }}
                        >
                          Next Lesson
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-gray-500">No lessons available.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
