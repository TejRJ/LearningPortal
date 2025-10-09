'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Trash2, Edit, PlusCircle } from 'lucide-react'
import AdminNavbar from '@/components/AdminNavbar'
import { useUserData } from '@/lib/context/UserDataContext'

export default function AdminCoursesPage() {
  const { data: session, status } = useSession()
  const isAdmin = session?.user?.role === 'admin'
  const router = useRouter()

  // Use UserDataContext
  const {
    adminCourses,
    isLoadingAdminCourses,
    loadAdminCourses,
    isAuthenticated,
  } = useUserData()

  const [form, setForm] = useState({ title: '', description: '', difficulty: 'beginner', imageUrl: '' })
  const [error, setError] = useState('')
  const [confirmId, setConfirmId] = useState(null)
  const [editCourse, setEditCourse] = useState(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingEditImage, setUploadingEditImage] = useState(false)
  const [courseStats, setCourseStats] = useState({})
  const [viewDescription, setViewDescription] = useState(null)

  const loadCourseStats = async () => {
    if (!adminCourses.length) return
    
    // Load stats for each course
    const statsPromises = adminCourses.map(async (course) => {
      try {
        const enrollmentRes = await fetch(`/api/enrollments/count?courseId=${course._id}`)
        const enrollmentData = enrollmentRes.ok ? await enrollmentRes.json() : { count: 0 }
        
        // Use lessonsCount from the API aggregation (this is the correct field for multiple courses)
        let lessonsCount = course.lessonsCount || 0
        
        return {
          courseId: course._id,
          students: enrollmentData.count || 0,
          lessons: lessonsCount
        }
      } catch (error) {
        console.error('Error loading stats for course:', course._id, error)
        return {
          courseId: course._id,
          students: 0,
          lessons: 0
        }
      }
    })
    
    const stats = await Promise.all(statsPromises)
    const statsMap = {}
    stats.forEach(stat => {
      statsMap[stat.courseId] = { students: stat.students, lessons: stat.lessons }
    })
    setCourseStats(statsMap)
  }

  useEffect(() => {
    if (isAuthenticated) {
      loadAdminCourses()
    }
  }, [isAuthenticated, loadAdminCourses])

  useEffect(() => {
    if (adminCourses.length > 0) {
      loadCourseStats()
    }
  }, [adminCourses])

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const res = await fetch('/api/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    })
    if (res.ok) {
      const created = await res.json().catch(() => null)
      setForm({ title: '', description: '', difficulty: 'beginner', imageUrl: '' })
      if (created?._id) {
        router.push(`/admin/courses/${created._id}`)
      } else {
        loadAdminCourses()
      }
    } else {
      const data = await res.json().catch(() => ({}))
      setError(data.error || 'Failed to create course')
    }
  }

  const onDelete = async (id) => {
    const res = await fetch(`/api/courses?id=${id}`, { method: 'DELETE' })
    if (res.ok) {
      setConfirmId(null)
      loadAdminCourses()
    }
  }

  if (status === 'loading') {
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
      <div className="min-h-screen bg-gray-100 px-48 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Course Management</h1>
              <p className="text-sm text-gray-600">Create and manage your courses.</p>
        </div>
            <Link 
              href="/"
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1.5 rounded text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Dashboard
            </Link>
        </div>
        </div>


        {/* Create New Course Form */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Create New Course</h2>
          
          <form onSubmit={onSubmit} className="space-y-4">
            {/* Course Title */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Course Title *
              </label>
              <div className="relative">
          <input
                  type="text"
            name="title"
            value={form.title}
            onChange={onChange}
                  placeholder="e.g., Introduction to React"
                  maxLength={30}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
                <div className="absolute right-2 top-2 text-xs text-gray-400">
                  {form.title.length}/30
                </div>
              </div>
            </div>


            {/* Thumbnail Photo */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Thumbnail Photo
              </label>
              <button
                type="button"
                onClick={() => document.getElementById('image-upload').click()}
                disabled={uploadingImage}
                className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                {uploadingImage ? 'Uploading...' : (form.imageUrl ? 'Image attached' : 'Choose File')}
              </button>
          <input
                id="image-upload"
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                const fd = new FormData()
                fd.append('file', file)
                  setUploadingImage(true)
                  try {
                const res = await fetch('/api/upload', { method: 'POST', body: fd })
                if (res.ok) {
                  const data = await res.json()
                  setForm((prev) => ({ ...prev, imageUrl: data.url }))
                    }
                  } catch (error) {
                    console.error('Upload failed:', error)
                  } finally {
                    setUploadingImage(false)
                }
              }}
                className="hidden"
            />
            {form.imageUrl && (
                <div className="mt-2 flex items-center gap-2">
              <img src={form.imageUrl} alt="preview" className="h-12 w-20 object-cover rounded border" />
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, imageUrl: '' }))}
                    className="text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
            )}
          </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Description *
              </label>
          <textarea
            name="description"
            value={form.description}
            onChange={onChange}
                placeholder="Describe what students will learn in this course."
            rows={3}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            required
          />
            </div>

            {/* Difficulty Level */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Difficulty Level *
              </label>
          <select
            name="difficulty"
            value={form.difficulty}
            onChange={onChange}
                className="w-48 px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
            </div>

            {error && <p className="text-red-600 text-sm">{error}</p>}

            {/* Create Course Button */}
            <div className="flex justify-end">
          <button
            type="submit"
                disabled={uploadingImage}
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-4 py-2 text-sm rounded flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Create Course
          </button>
            </div>
        </form>
        </div>

        {/* My Courses Section */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-2xl font-bold text-blue-900">My Courses</h2>
            <span className="bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full text-xs">{adminCourses.length} {adminCourses.length === 1 ? 'course' : 'courses'}</span>
          </div>

          {/* Course Cards */}
          <div className="space-y-4">
          {isLoadingAdminCourses ? (
            <div className="text-center py-8">
              <div className="h-8 w-8 rounded-full border-4 border-blue-600 border-t-transparent animate-spin mx-auto mb-4" />
              <p className="text-gray-500">Loading courses...</p>
            </div>
          ) : adminCourses.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No courses yet. Start by creating one.</p>
            </div>
          ) : (
            adminCourses.map((c) => (
              <div key={c._id} className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="flex">
                  {/* Course Thumbnail */}
                  <div className="w-60 h-48 bg-gray-900 relative flex items-center justify-center">
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900">
                      <img src={c.imageUrl || '/img2.jpg'} alt="course banner" className="h-full w-full object-cover opacity-80" />
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className="bg-green-100 text-green-800 px-1.5 py-0.5 rounded text-xs font-medium capitalize">{c.difficulty}</span>
                    </div>
                    <div className="flex items-center justify-center h-full">
                      <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Course Information */}
                  <div className="flex-1 p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-blue-900 mb-1">{c.title}</h3>
                        <div className="text-sm text-gray-600 mb-3">
                          {c.description.length > 50 ? (
                            <>
                              {c.description.substring(0, 50)}...
                              <button 
                                onClick={() => setViewDescription(c)}
                                className="text-blue-600 hover:text-blue-800 ml-1 underline cursor-pointer"
                              >
                                View More
                              </button>
                            </>
                          ) : (
                            c.description
                          )}
                        </div>
                        
                        {/* Course Stats */}
                        <div className="flex items-center gap-4 text-gray-500">
                          <div className="flex items-center gap-1.5">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                            </svg>
                            <span className="text-xs">{courseStats[c._id]?.students || 0} students</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                            <span className="text-xs">{courseStats[c._id]?.lessons || c.lessonsCount || 0} lessons</span>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-col gap-1.5 ml-4">
                        <button onClick={() => setEditCourse({ ...c })} className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors cursor-pointer">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Edit
                        </button>
                        <Link href={`/admin/courses/${c._id}`} className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-blue-300 text-blue-600 rounded hover:bg-blue-50 transition-colors cursor-pointer">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Edit Lessons
                        </Link>
                        <button onClick={() => setConfirmId(c._id)} className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded hover:bg-red-50 transition-colors cursor-pointer">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Delete
                        </button>
              </div>
                </div>
                  </div>
                </div>
              </div>
            ))
          )}
          </div>
        </div>
        {confirmId && (
          <div className="fixed inset-0 z-50">
            <div className="absolute inset-0 backdrop-blur-sm bg-black/30" />
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
                <h3 className="text-lg font-semibold mb-2">Delete course?</h3>
                <p className="text-sm text-gray-600 mb-4">This will remove the course and its lessons. This action cannot be undone.</p>
                <div className="flex justify-end gap-2">
                  <button onClick={() => setConfirmId(null)} className="px-4 py-2 rounded bg-gray-100 cursor-pointer">Cancel</button>
                  <button onClick={() => onDelete(confirmId)} className="px-4 py-2 rounded bg-red-600 text-white cursor-pointer">Delete</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {editCourse && (
          <div className="fixed inset-0 z-50">
            <div className="absolute inset-0 backdrop-blur-sm bg-black/30" />
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4">
                <h3 className="text-lg font-semibold">Edit Course</h3>
                
                {/* Course Title */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Course Title *</label>
                  <div className="relative">
                    <input 
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                      value={editCourse.title} 
                      onChange={(e) => setEditCourse({ ...editCourse, title: e.target.value })} 
                      placeholder="Course Title"
                      maxLength={30}
                    />
                    <div className="absolute right-2 top-2 text-xs text-gray-400">
                      {editCourse.title?.length || 0}/30
                    </div>
                  </div>
                </div>


                {/* Thumbnail Photo */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Thumbnail Photo</label>
                  <button
                    type="button"
                    onClick={() => document.getElementById('edit-image-upload').click()}
                    disabled={uploadingEditImage}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    {uploadingEditImage ? 'Uploading...' : (editCourse.imageUrl ? 'Image attached' : 'Choose File')}
                  </button>
                  <input
                    id="edit-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const fd = new FormData()
                      fd.append('file', file)
                      setUploadingEditImage(true)
                      try {
                        const res = await fetch('/api/upload', { method: 'POST', body: fd })
                        if (res.ok) {
                          const data = await res.json()
                          setEditCourse(prev => ({ ...prev, imageUrl: data.url }))
                        }
                      } catch (error) {
                        console.error('Upload failed:', error)
                      } finally {
                        setUploadingEditImage(false)
                      }
                    }}
                    className="hidden"
                  />
                  {editCourse.imageUrl && (
                    <div className="mt-2 flex items-center gap-2">
                      <img src={editCourse.imageUrl} alt="preview" className="h-12 w-20 object-cover rounded border" />
                      <button
                        type="button"
                        onClick={() => setEditCourse(prev => ({ ...prev, imageUrl: '' }))}
                        className="text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Description *</label>
                  <textarea 
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none" 
                    rows={3} 
                    value={editCourse.description} 
                    onChange={(e) => setEditCourse({ ...editCourse, description: e.target.value })} 
                    placeholder="Course Description"
                  />
                </div>

                {/* Difficulty */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Difficulty Level *</label>
                  <select 
                    className="w-48 px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                    value={editCourse.difficulty} 
                    onChange={(e) => setEditCourse({ ...editCourse, difficulty: e.target.value })}
                  >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                </div>

                <div className="flex justify-end gap-2">
                  <button onClick={() => setEditCourse(null)} className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer">Cancel</button>
                  <button
                    onClick={async () => {
                      const payload = { id: editCourse._id, title: editCourse.title, description: editCourse.description, difficulty: editCourse.difficulty, imageUrl: editCourse.imageUrl }
                      const res = await fetch('/api/courses', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
                      if (res.ok) {
                        setEditCourse(null)
                        loadAdminCourses()
                      }
                    }}
                    disabled={uploadingEditImage}
                    className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {uploadingEditImage ? 'Uploading...' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* View Description Popup */}
        {viewDescription && (
          <div className="fixed inset-0 z-50">
            <div className="absolute inset-0 backdrop-blur-sm bg-black/30" onClick={() => setViewDescription(null)} />
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[80vh] flex flex-col">
                <div className="p-6 pb-4">
                  <h3 className="text-lg font-semibold mb-2">{viewDescription.title}</h3>
                </div>
                <div className="px-6 flex-1 overflow-y-auto">
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{viewDescription.description}</p>
                </div>
                <div className="p-6 pt-4 border-t border-gray-100">
                  <div className="flex justify-end">
                    <button 
                      onClick={() => setViewDescription(null)}
                      className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
