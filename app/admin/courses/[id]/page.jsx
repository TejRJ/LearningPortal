'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Trash2, Edit, PlusCircle, ArrowLeft, Upload, X, Play, Calendar, User, CheckCircle, Clock } from 'lucide-react'
import AdminNavbar from '@/components/AdminNavbar'
import { useUserData } from '@/lib/context/UserDataContext'

export default function AdminCourseDetailPage() {
  const { data: session, status } = useSession()
  const isAdmin = session?.user?.role === 'admin'
  const params = useParams()
  const courseId = params?.id

  // Use UserDataContext
  const {
    loadCourseDetail,
    loadEnrollmentCount,
    enrollmentCounts,
    isLoadingEnrollmentCount,
    isAuthenticated,
  } = useUserData()

  // Local state for course-specific enrollments
  const [enrollments, setEnrollments] = useState([])
  const [isLoadingEnrollments, setIsLoadingEnrollments] = useState(true)

  const [course, setCourse] = useState(null)
  const [form, setForm] = useState({ title: '', content: '', videoUrl: '' })
  const [uploading, setUploading] = useState(false)
  const [uploadingEdit, setUploadingEdit] = useState(false)
  const [error, setError] = useState('')
  const [editLesson, setEditLesson] = useState(null)
  const [confirmLessonId, setConfirmLessonId] = useState(null)
  const [confirmVideoDelete, setConfirmVideoDelete] = useState(null)

  // Helper function to calculate completed lessons count
  const getCompletedLessonsCount = (enrollment) => {
    if (!Array.isArray(enrollment.progress)) return 0
    return enrollment.progress.filter(p => p.completed).length
  }

  // Helper function to calculate progress percentage
  const getProgressPercentage = (enrollment) => {
    const completed = getCompletedLessonsCount(enrollment)
    const total = course.lessons?.length || 1
    return Math.round((completed / total) * 100)
  }

  const loadEnrollments = async () => {
    if (!courseId) return
    setIsLoadingEnrollments(true)
    try {
      const res = await fetch(`/api/enrollments?courseId=${courseId}`)
      if (res.ok) {
        const data = await res.json()
        setEnrollments(data.items || [])
      }
    } catch (error) {
      console.error('Failed to load enrollments:', error)
    } finally {
      setIsLoadingEnrollments(false)
    }
  }

  useEffect(() => {
    async function load() {
      if (courseId && isAuthenticated) {
        const courseData = await loadCourseDetail(courseId)
        if (courseData) {
          setCourse(courseData)
        }
        await loadEnrollmentCount(courseId)
        await loadEnrollments()
      }
    }
    load()
  }, [courseId, isAuthenticated, loadCourseDetail, loadEnrollmentCount])

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const payload = { courseId, title: form.title, content: form.content, order: (course.lessons?.length || 0) + 1, videoUrl: form.videoUrl }
    const res = await fetch('/api/lessons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    if (res.ok) {
      setForm({ title: '', content: '', videoUrl: '' })
      const courseData = await loadCourseDetail(courseId)
      if (courseData) {
        setCourse(courseData)
      }
    } else {
      const data = await res.json().catch(() => ({}))
      setError(data.error || 'Failed to add lesson')
    }
  }

  const onDeleteLesson = async (id) => {
    const res = await fetch(`/api/lessons?id=${id}`, { method: 'DELETE' })
    if (res.ok) {
      setConfirmLessonId(null)
      const courseData = await loadCourseDetail(courseId)
      if (courseData) {
        setCourse(courseData)
      }
      await loadEnrollments()
    }
  }

  const onSaveEdit = async () => {
    if (!editLesson) return
    const payload = { id: editLesson._id, title: editLesson.title, content: editLesson.content, order: Number(editLesson.order), videoUrl: editLesson.videoUrl }
    const res = await fetch('/api/lessons', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    if (res.ok) {
      setEditLesson(null)
      const courseData = await loadCourseDetail(courseId)
      if (courseData) {
        setCourse(courseData)
      }
      await loadEnrollments()
    }
  }

  if (status === 'loading' || !course) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
      </div>
    )
  }

  if (!isAdmin) return <div className="p-6 text-center text-red-600 font-semibold">Unauthorized</div>

  return (
    <>
      <AdminNavbar />
      <div className="max-w-7xl mx-auto space-y-6 p-6 pt-12">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Link 
              href="/admin/courses" 
              className="mb-4 -ml-2 inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Courses
            </Link>
            <h1 className="text-3xl font-bold text-slate-900">{course.title}</h1>
            <p className="text-slate-600 mt-2">Manage lessons for this course</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Main Content - Lesson Form and List */}
          <div className="lg:col-span-2 space-y-6">
            {/* Add/Edit Lesson Form */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-6 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {editLesson ? 'Edit Lesson' : 'Add New Lesson'}
                  </h2>
                  {editLesson && (
                    <button 
                      onClick={() => setEditLesson(null)}
                      className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
              <form onSubmit={onSubmit} className="p-6 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-slate-700">Lesson Title *</label>
                    <span className="text-xs text-slate-500">{form.title.length}/50</span>
                  </div>
                  <input
                    name="title"
                    value={form.title}
                    onChange={onChange}
                    placeholder="e.g., Introduction to Components"
                    maxLength={50}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Upload Video</label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const fd = new FormData()
                        fd.append('file', file)
                        setUploading(true)
                        const res = await fetch('/api/upload', { method: 'POST', body: fd })
                        const data = await res.json().catch(() => null)
                        if (res.ok && data?.url) {
                          setForm((prev) => ({ ...prev, videoUrl: data.url }))
                        } else {
                          setError(data?.error || 'Upload failed')
                        }
                        setUploading(false)
                      }}
                      className="hidden"
                      id="video-upload"
                    />
                    <button
                      type="button"
                      onClick={() => document.getElementById('video-upload').click()}
                      disabled={uploading}
                      className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Upload className="w-4 h-4" />
                      {uploading ? 'Uploading...' : 'Choose File'}
                    </button>
                    {form.videoUrl && (
                      <div className="flex items-center gap-2">
                        <Play className="w-4 h-4 text-blue-600" />
                        <span className="text-sm text-slate-600">Video attached</span>
                        <button
                          type="button"
                          onClick={() => setConfirmVideoDelete('form')}
                          className="px-2 py-1 text-xs rounded bg-red-50 text-red-700 hover:bg-red-100 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Lesson Content *</label>
                  <textarea
                    name="content"
                    value={form.content}
                    onChange={onChange}
                    placeholder="Describe what students will learn in this lesson"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    rows={4}
                    required
                  />
                </div>

                {error && <p className="text-red-600 text-sm">{error}</p>}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={uploading}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Add Lesson
                  </button>
                </div>
              </form>
            </div>

            {/* Lessons List */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200">
              <div className="p-6 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Course Lessons</h2>
                  <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-sm">
                    {course.lessons?.length || 0} lesson{(course.lessons?.length || 0) !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              <div className="p-6">
                {(!course.lessons || course.lessons.length === 0) ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Play className="w-8 h-8 text-slate-400" />
                    </div>
                    <h3 className="font-bold text-slate-900 mb-2">No lessons yet</h3>
                    <p className="text-slate-600">Add your first lesson using the form above.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(course.lessons || []).map((l, i) => (
                      <div
                        key={l._id || i}
                        className={`border rounded-lg p-4 ${editLesson?._id === l._id ? 'ring-2 ring-blue-500' : 'border-slate-200'}`}
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                            <span className="font-bold text-blue-600">{i + 1}</span>
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            {/* Lesson Title */}
                            <h4 className="font-bold text-slate-900">{l.title || `Lesson ${i + 1}`}</h4>
                            
                            {/* Video Display */}
                            <div 
                              className={`mt-3 p-3 rounded-lg cursor-pointer transition-colors ${
                                l.videoUrl 
                                  ? 'bg-blue-50 hover:bg-blue-100 border border-blue-200' 
                                  : 'bg-slate-50 border border-slate-200'
                              }`}
                              onClick={() => l.videoUrl && setEditLesson({ ...l, _playVideo: true })}
                            >
                              {l.videoUrl ? (
                                <div className="flex items-center gap-2 text-sm">
                                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                    <Play className="w-4 h-4 text-blue-600" />
                                  </div>
                                  <div>
                                    <p className="font-medium text-blue-900">Click to play video</p>
                                    <p className="text-xs text-blue-600">Video available</p>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 text-sm text-slate-400">
                                  <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center flex-shrink-0">
                                    <Play className="w-4 h-4 text-slate-400" />
                                  </div>
                                  <p className="font-medium">No video available</p>
                                </div>
                              )}
                            </div>
                            
                            {/* Lesson Content */}
                            <div className="mt-3">
                              <p className="text-xs font-medium text-slate-500 mb-1">Content:</p>
                              <p className="text-sm text-slate-600 whitespace-pre-wrap break-words overflow-wrap-anywhere">{l.content}</p>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2 flex-shrink-0">
                            <button 
                              onClick={() => setEditLesson({ ...l })} 
                              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-sm border border-slate-300 rounded hover:bg-slate-50 transition-colors"
                            >
                              <Edit className="w-4 h-4" />
                              <span className="hidden sm:inline">Edit</span>
                            </button>
                            <button 
                              onClick={() => setConfirmLessonId(l._id)} 
                              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span className="hidden sm:inline">Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Enrolled Students */}
          <div className="lg:col-span-1 order-first lg:order-last">
            <div className="lg:sticky lg:top-24">
              <div className="bg-white rounded-lg shadow-sm border border-slate-200">
                <div className="p-6 border-b border-slate-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-slate-900">Enrolled Students</h2>
                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-sm">
                      {isLoadingEnrollmentCount ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></div>
                      ) : (
                        enrollmentCounts.get(courseId)?.count || 0
                      )}
                    </span>
                  </div>
                </div>
                <div className="p-6">
                  {isLoadingEnrollments ? (
                    <div className="text-center py-8">
                      <div className="h-8 w-8 rounded-full border-4 border-blue-600 border-t-transparent animate-spin mx-auto mb-4" />
                      <p className="text-sm text-slate-600">Loading enrollments...</p>
                    </div>
                  ) : enrollments.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <User className="w-6 h-6 text-slate-400" />
                      </div>
                      <p className="text-sm text-slate-600">No students enrolled yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                      {enrollments.map((enrollment, index) => (
                        <div key={enrollment._id} className="border border-slate-200 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                              <User className="w-5 h-5 text-white" />
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-slate-900 text-sm">
                                {enrollment.userId?.name || `Student ${enrollment.userId?._id || 'Unknown'}`}
                              </h4>
                              <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                                <Calendar className="w-3 h-3" />
                                <span>Enrolled: {new Date(enrollment.createdAt).toLocaleDateString()}</span>
                              </div>
                              
                              <div className="mt-2">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-xs text-slate-600">Progress</span>
                                  <span className="text-xs font-medium text-slate-900">
                                    {getProgressPercentage(enrollment)}%
                                  </span>
                                </div>
                                <div className="w-full bg-slate-200 rounded-full h-1.5">
                                  <div 
                                    className="bg-gradient-to-r from-blue-500 to-purple-600 h-1.5 rounded-full transition-all"
                                    style={{ width: `${getProgressPercentage(enrollment)}%` }}
                                  />
                                </div>
                              </div>

                              <div className="mt-2 text-xs text-slate-500">
                                <CheckCircle className="w-3 h-3 inline mr-1" />
                                {getCompletedLessonsCount(enrollment)} of {course.lessons?.length || 0} lessons
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {editLesson && !editLesson._playVideo && (
          <div className="fixed inset-0 z-50" onClick={() => setEditLesson(null)}>
            <div className="absolute inset-0 backdrop-blur-sm bg-black/30" />
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-semibold text-slate-900">Edit Lesson</h3>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-slate-700">Lesson Title</label>
                    <span className="text-xs text-slate-500">{editLesson.title?.length || 0}/50</span>
                  </div>
                  <input 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                    value={editLesson.title} 
                    onChange={(e) => setEditLesson({ ...editLesson, title: e.target.value })} 
                    maxLength={50}
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Video</label>
                  <div className="flex items-center gap-2">
                    {editLesson.videoUrl ? (
                      <div className="flex items-center gap-2">
                        <Play className="w-4 h-4 text-blue-600" />
                        <span className="text-sm text-slate-600">Video attached</span>
                        <button
                          onClick={() => setConfirmVideoDelete('edit')}
                          className="px-2 py-1 text-xs rounded bg-red-50 text-red-700 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <label className={`inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg cursor-pointer transition-colors ${
                        uploadingEdit ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-50'
                      }`}>
                        <Upload className="w-4 h-4" />
                        {uploadingEdit ? 'Uploading...' : 'Upload Video'}
                        <input
                          type="file"
                          accept="video/*"
                          disabled={uploadingEdit}
                          onChange={async (e) => {
                            const f = e.target.files?.[0]
                            if (!f) return
                            const fd = new FormData()
                            fd.append('file', f)
                            setUploadingEdit(true)
                            const res = await fetch('/api/upload', { method: 'POST', body: fd })
                            if (res.ok) {
                              const data = await res.json()
                              setEditLesson({ ...editLesson, videoUrl: data.url })
                            }
                            setUploadingEdit(false)
                          }}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Lesson Content</label>
                  <textarea 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none" 
                    rows={4} 
                    value={editLesson.content} 
                    onChange={(e) => setEditLesson({ ...editLesson, content: e.target.value })} 
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <button 
                    onClick={() => setEditLesson(null)} 
                    className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={onSaveEdit}
                    disabled={uploadingEdit}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploadingEdit ? 'Uploading...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Video popup */}
        {editLesson && editLesson._playVideo && (
          <div className="fixed inset-0 z-50" onClick={() => setEditLesson(null)}>
            <div className="absolute inset-0 bg-black/70" />
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="bg-black rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden">
                <video src={editLesson.videoUrl} controls autoPlay className="w-full h-[60vh] bg-black" />
              </div>
            </div>
          </div>
        )}

        {confirmLessonId && (
          <div className="fixed inset-0 z-50" onClick={() => setConfirmLessonId(null)}>
            <div className="absolute inset-0 backdrop-blur-sm bg-black/30" />
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete lesson?</h3>
                <p className="text-sm text-slate-600 mb-6">This will remove the lesson from this course. This action cannot be undone.</p>
                <div className="flex justify-end gap-2">
                  <button 
                    onClick={() => setConfirmLessonId(null)} 
                    className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => onDeleteLesson(confirmLessonId)} 
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Video Delete Confirmation Modal */}
        {confirmVideoDelete && (
          <div className="fixed inset-0 z-50" onClick={() => setConfirmVideoDelete(null)}>
            <div className="absolute inset-0 backdrop-blur-sm bg-black/30" />
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete video?</h3>
                <p className="text-sm text-slate-600 mb-6">This will remove the video from the lesson. This action cannot be undone.</p>
                <div className="flex justify-end gap-2">
                  <button 
                    onClick={() => setConfirmVideoDelete(null)} 
                    className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      if (confirmVideoDelete === 'edit') {
                        setEditLesson({ ...editLesson, videoUrl: '' })
                      } else if (confirmVideoDelete === 'form') {
                        setForm(prev => ({ ...prev, videoUrl: '' }))
                      }
                      setConfirmVideoDelete(null)
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
