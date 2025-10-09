import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db/connection'
import Course from '@/lib/models/Course'
import Lesson from '@/lib/models/Lesson'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/authOptions'

export const runtime = 'nodejs'

export async function GET(request) {
  await connectToDatabase()
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })
  const lesson = await Lesson.findById(id).lean()
  if (!lesson) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(lesson)
}

export async function POST(request) {
  const session = await getServerSession(authOptions)
  if (!session || session.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    await connectToDatabase()
    const body = await request.json()
    const { courseId, title, content, order, videoUrl } = body || {}
    if (!courseId || !title || !content || typeof order !== 'number') {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }
    const course = await Course.findById(courseId)
    if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    // Try to create with requested order; if duplicate, auto-place at the next available order
    let lesson
    try {
      lesson = await Lesson.create({ courseId, title, content, order, videoUrl })
    } catch (err) {
      // Handle duplicate key on (courseId, order)
      if (err?.code === 11000) {
        const last = await Lesson.find({ courseId }).sort({ order: -1 }).limit(1)
        const nextOrder = (last?.[0]?.order ?? 0) + 1
        lesson = await Lesson.create({ courseId, title, content, order: nextOrder, videoUrl })
      } else {
        throw err
      }
    }
    if (!course.lessons.includes(lesson._id)) {
      course.lessons.push(lesson._id)
      await course.save()
    }
    return NextResponse.json(lesson, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}

export async function PATCH(request) {
  const session = await getServerSession(authOptions)
  if (!session || session.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  await connectToDatabase()
  const body = await request.json()
  const { id, title, content, order, videoUrl } = body || {}
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })
  const update = {}
  if (title !== undefined) update.title = title
  if (content !== undefined) update.content = content
  if (typeof order === 'number') update.order = order
  if (videoUrl !== undefined) update.videoUrl = videoUrl
  let updated
  try {
    updated = await Lesson.findByIdAndUpdate(id, update, { new: true })
  } catch (err) {
    if (err?.code === 11000 && typeof update.order === 'number') {
      // Resolve order conflict by moving to next available slot
      const existing = await Lesson.findById(id)
      const last = await Lesson.find({ courseId: existing.courseId }).sort({ order: -1 }).limit(1)
      const nextOrder = (last?.[0]?.order ?? 0) + 1
      updated = await Lesson.findByIdAndUpdate(id, { ...update, order: nextOrder }, { new: true })
    } else {
      throw err
    }
  }
  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(updated)
}

export async function DELETE(request) {
  const session = await getServerSession(authOptions)
  if (!session || session.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  await connectToDatabase()
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })
  // Find lesson to update parent course reference, then delete
  const lesson = await Lesson.findById(id)
  if (!lesson) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  try {
    await Course.findByIdAndUpdate(lesson.courseId, { $pull: { lessons: lesson._id } })
  } catch (_) {}
  const deleted = await lesson.deleteOne()
  if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ ok: true })
}


