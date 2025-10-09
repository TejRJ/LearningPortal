'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import StudentNavbar from '@/components/StudentNavbar'

export default function LessonPage() {
  const params = useParams()
  const router = useRouter()
  const courseId = params?.id
  const lessonId = params?.lessonId
  const [lesson, setLesson] = useState(null)
  const [course, setCourse] = useState(null)
  const [enrollment, setEnrollment] = useState(null)

  useEffect(() => {
    async function load() {
      const [lessonRes, courseRes] = await Promise.all([
        fetch(`/api/lessons?id=${lessonId}`),
        fetch(`/api/courses?id=${courseId}`)
      ])
      if (lessonRes.ok) setLesson(await lessonRes.json())
      if (courseRes.ok) setCourse(await courseRes.json())
    }
    if (lessonId && courseId) load()
  }, [lessonId, courseId])

  useEffect(() => {
    async function loadProgress() {
      const res = await fetch(`/api/enrollments/progress?courseId=${courseId}`)
      if (res.ok) setEnrollment(await res.json())
    }
    if (courseId) loadProgress()
  }, [courseId])

  const isEnrolled = !!enrollment && enrollment._id
  const completedMap = useMemo(() => {
    const map = {}
    for (const p of enrollment?.progress || []) map[String(p.lessonId)] = !!p.completed
    return map
  }, [enrollment])

  const lessons = (course?.lessons || []).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  const idx = lessons.findIndex(l => l._id === lessonId)
  const prev = idx > 0 ? lessons[idx - 1] : null
  const next = idx >= 0 && idx < lessons.length - 1 ? lessons[idx + 1] : null

  return (
    <>
      <StudentNavbar />
      <div className="max-w-5xl mx-auto p-6 pt-24 space-y-6">
        {(!lesson || !course) && (
          <div className="p-6">Loading...</div>
        )}
        {lesson && course && (
          <button onClick={() => router.back()} className="inline-flex items-center gap-2 px-3 py-2 rounded bg-gray-100 hover:bg-gray-200 text-sm">← Back</button>
        )}
      {lesson && course && (
      <header>
        <h1 className="text-2xl font-bold">{course.title}</h1>
        <p className="text-gray-600">Lesson {lesson.order}: {lesson.title}</p>
      </header>
      )}

      {lesson && course && (!isEnrolled ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <p className="text-yellow-800">You need to enroll in this course to access lessons.</p>
          <button
            onClick={async () => {
              const res = await fetch('/api/enrollments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ courseId }) })
              if (res.ok) {
                const prog = await fetch(`/api/enrollments/progress?courseId=${courseId}`)
                if (prog.ok) setEnrollment(await prog.json())
              }
            }}
            className="mt-3 px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
          >
            Enroll to Continue
          </button>
        </div>
      ) : (
        <article className="bg-white border rounded-lg p-6 prose max-w-none">
          <div>{lesson.content}</div>
        </article>
      ))}

      {lesson && course && (
      <div className="flex items-center justify-between">
        <button
          onClick={async () => {
            if (!isEnrolled) return
            const res = await fetch('/api/enrollments/progress', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ courseId, lessonId, completed: !completedMap[lessonId] })
            })
            if (res.ok) setEnrollment(await res.json())
          }}
          className={`px-4 py-2 rounded ${completedMap[lessonId] ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-900 text-white hover:bg-black'}`}
        >
          {completedMap[lessonId] ? 'Mark as Incomplete' : 'Mark Complete'}
        </button>
        <div className="flex gap-2">
          <button
            disabled={!prev}
            onClick={() => prev && router.push(`/courses/${courseId}/lessons/${prev._id}`)}
            className={`px-4 py-2 rounded ${prev ? 'bg-gray-100 hover:bg-gray-200' : 'bg-gray-50 text-gray-400 cursor-not-allowed'}`}
          >
            ← Previous
          </button>
          <button
            disabled={!next}
            onClick={() => next && router.push(`/courses/${courseId}/lessons/${next._id}`)}
            className={`px-4 py-2 rounded ${next ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-50 text-gray-400 cursor-not-allowed'}`}
          >
            Next →
          </button>
        </div>
      </div>
      )}
      </div>
    </>
  )
}


